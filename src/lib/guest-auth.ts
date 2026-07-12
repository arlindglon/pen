import { db } from "@/lib/db";

export interface GuestAuthor {
  id: string;
  name: string;
  role: string;
}

export async function createGuestUser(name?: string): Promise<GuestAuthor> {
  const safeName = (name && name.trim().slice(0, 40)) || "Guest";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    try {
      const user = await db.user.create({
        data: {
          email: `guest_${suffix}@guest.local`,
          name: safeName,
          passwordHash: "guest-no-login",
          role: "GUEST",
          isBot: false,
        },
        select: { id: true, name: true, role: true },
      });
      return { id: user.id, name: user.name ?? "Guest", role: user.role };
    } catch (err) {
      if (attempt === 2) throw err;
    }
  }
  throw new Error("Failed to create guest user");
}

export async function resolveGuestAuthor(
  guestToken?: string | null
): Promise<GuestAuthor | null> {
  if (!guestToken) return null;
  const user = await db.user.findUnique({
    where: { id: guestToken },
    select: { id: true, name: true, role: true, isBanned: true, isBot: true },
  });
  if (!user) return null;
  if (user.role !== "GUEST") return null;
  if (user.isBanned) return null;
  if (user.isBot) return null;
  return { id: user.id, name: user.name ?? "Guest", role: user.role };
}

export async function resolveCommunityAuthor(
  session: { id: string; name?: string; role: string } | null,
  guestToken?: string | null
): Promise<{
  source: "session" | "guest" | null;
  author: GuestAuthor | null;
}> {
  if (session) {
    return {
      source: "session",
      author: { id: session.id, name: session.name ?? "User", role: session.role },
    };
  }
  const guest = await resolveGuestAuthor(guestToken);
  if (guest) return { source: "guest", author: guest };
  return { source: null, author: null };
}
