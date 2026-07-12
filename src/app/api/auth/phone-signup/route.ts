import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError } from "@/lib/api-utils";

// ============================================================
// POST /api/auth/phone-signup  (PUBLIC)
// ============================================================
// Creates a user account from the How-It-Works application form.
// The phone number is the primary identifier — NO password is
// required. The user can subsequently log in with just their
// phone number via the "phone" NextAuth credentials provider.
//
// Body:
//   { name, phone, village, thana, district, photoUrl?, voterIdUrl? }
//
// Returns:
//   { success: true, user: { id, name, phone }, message }
// ============================================================

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      phone,
      village,
      thana,
      district,
      photoUrl,
      voterIdUrl,
      transactionId,
      paymentScreenshotUrl,
    } = body as {
      name?: string;
      phone?: string;
      village?: string;
      thana?: string;
      district?: string;
      photoUrl?: string;
      voterIdUrl?: string;
      transactionId?: string;
      paymentScreenshotUrl?: string;
    };

    // Validate required fields
    if (!name || !name.trim()) return apiError("নাম আবশ্যক", 400);
    if (!phone || !phone.trim()) return apiError("ফোন নম্বর আবশ্যক", 400);
    if (!district || !district.trim()) return apiError("জেলা আবশ্যক", 400);

    // Normalize phone: strip spaces/dashes
    const normalizedPhone = phone.replace(/[\s-]/g, "");

    // Basic phone format check (Bangladeshi: 01XXXXXXXXX or +8801XXXXXXXXX)
    if (!/^\+?880?1\d{9}$|^01\d{9}$/.test(normalizedPhone)) {
      return apiError("সঠিক ফোন নম্বর দিন (যেমন 01XXXXXXXXX)", 400);
    }

    // Check if phone already registered
    const existingByPhone = await db.user.findUnique({
      where: { phone: normalizedPhone },
    });
    if (existingByPhone) {
      return apiError(
        "এই ফোন নম্বর দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে। লগইন করুন।",
        409
      );
    }

    // Build a unique email from the phone (phone-based users don't have a
    // real email; we synthesize one so the User.email @unique constraint
    // is satisfied).
    const syntheticEmail = `phone_${normalizedPhone.replace(/\+/g, "")}@parcelwork.phone`;

    // Build the full address string
    const addressParts = [village, thana, district].filter(Boolean);
    const fullAddress = addressParts.join(", ");

    // Create the user. passwordHash is a non-empty placeholder (the phone
    // provider never checks it); email login is not possible for these
    // users since the placeholder won't match any real password.
    const user = await db.user.create({
      data: {
        name: name.trim(),
        email: syntheticEmail,
        passwordHash: `phone-only:${normalizedPhone}`,
        role: "USER",
        isApproved: false, // pending admin approval — cannot login until approved
        phone: normalizedPhone,
        address: fullAddress || null,
        district: district.trim() || null,
        // Don't store the base64 photo in `image` — it's 2+ MB and would
        // break NextAuth JWT. The photo is already in the ActivityLog
        // metadata (applicationRecord). Leave image null.
        image: null,
      },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
      },
    });

    // Store the voter ID photo URL in bio (we don't have a dedicated column;
    // bio is a free-text field). Tag it so the admin can find it.
    if (voterIdUrl) {
      await db.user.update({
        where: { id: user.id },
        data: {
          bio: `voterIdUrl:${voterIdUrl}`,
        },
      });
    }

    // Store the full application record as JSON in the ActivityLog
    // metadata so the admin "Applications" tab can render it.
    const applicationRecord = JSON.stringify({
      name: name.trim(),
      phone: normalizedPhone,
      village: village || "",
      thana: thana || "",
      district: district.trim(),
      photoUrl: photoUrl || "",
      voterIdUrl: voterIdUrl || "",
      transactionId: transactionId || "",
      paymentScreenshotUrl: paymentScreenshotUrl || "",
      address: fullAddress,
    });

    await db.activityLog.create({
      data: {
        userId: user.id,
        action: "PHONE_SIGNUP",
        entity: "USER",
        entityId: user.id,
        metadata: applicationRecord,
      },
    }).catch(() => {});

    return NextResponse.json(
      {
        success: true,
        user,
        message:
          "আবেদন সফল হয়েছে! আপনার অ্যাকাউন্ট তৈরি হয়ে গেছে। এখন আপনি আপনার ফোন নম্বর দিয়ে লগইন করতে পারবেন।",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[Phone Signup API]", error);
    return apiError("অ্যাকাউন্ট তৈরিতে সমস্যা হয়েছে", 500);
  }
}
