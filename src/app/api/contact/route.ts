import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, apiSuccess } from "@/lib/api-utils";
import { autoModerate } from "@/lib/moderation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, phone, message } = body as {
      name?: string;
      email?: string;
      phone?: string;
      message?: string;
    };

    if (!name || !email || !message) {
      return apiError("Name, email, and message are required", 400);
    }

    if (message.length > 5000) {
      return apiError("Message is too long", 400);
    }

    // Moderate the message
    const moderation = await autoModerate(message);

    // Log as activity
    await db.activityLog.create({
      data: {
        action: "CONTACT_FORM",
        entity: "CONTACT",
        metadata: JSON.stringify({ name, email, phone, message, flagged: moderation.status === "PENDING" }),
      },
    });

    return apiSuccess({
      success: true,
      message: "Thank you for reaching out! We'll get back to you within 24 hours.",
    });
  } catch (error) {
    console.error("[Contact API]", error);
    return apiError("Failed to submit contact form", 500);
  }
}
