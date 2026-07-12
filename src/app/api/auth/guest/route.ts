import { NextRequest, NextResponse } from "next/server";
import { createGuestUser, resolveGuestAuthor } from "@/lib/guest-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { guestToken, name } = body as { guestToken?: string; name?: string };
    const existing = await resolveGuestAuthor(guestToken ?? null);
    if (existing) {
      return NextResponse.json({
        id: existing.id, name: existing.name, role: existing.role, guestToken: existing.id,
      });
    }
    const guest = await createGuestUser(name);
    return NextResponse.json(
      { id: guest.id, name: guest.name, role: guest.role, guestToken: guest.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("[Guest Auth API]", error);
    return NextResponse.json({ error: "Failed to create guest session" }, { status: 500 });
  }
}
