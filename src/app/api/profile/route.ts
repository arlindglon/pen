import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return apiError("Unauthorized", 401);
    }

    const user = await db.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        phone: true,
        address: true,
        bio: true,
        district: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            posts: { where: { status: "PUBLISHED" } },
            comments: true,
            likes: true,
          },
        },
      },
    });

    if (!user) {
      return apiError("User not found", 404);
    }

    return apiSuccess({ user });
  } catch (error) {
    console.error("[Profile GET]", error);
    return apiError("Failed to fetch profile", 500);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError("Unauthorized", 401);
    }

    const body = await req.json();
    const { name, phone, address, bio, district, image } = body as {
      name?: string;
      phone?: string;
      address?: string;
      bio?: string;
      district?: string;
      image?: string;
    };

    const updated = await db.user.update({
      where: { id: session.id },
      data: {
        ...(name !== undefined && { name }),
        ...(phone !== undefined && { phone }),
        ...(address !== undefined && { address }),
        ...(bio !== undefined && { bio }),
        ...(district !== undefined && { district }),
        ...(image !== undefined && { image }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        phone: true,
        address: true,
        bio: true,
        district: true,
        role: true,
      },
    });

    return apiSuccess({ user: updated, message: "Profile updated successfully" });
  } catch (error) {
    console.error("[Profile PUT]", error);
    return apiError("Failed to update profile", 500);
  }
}
