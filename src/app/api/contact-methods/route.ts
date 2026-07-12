import { db } from "@/lib/db";
import { apiError, apiSuccess } from "@/lib/api-utils";

// Default contact methods seeded if DB is empty
export const DEFAULT_CONTACT_METHODS = [
  {
    type: "WHATSAPP",
    label: "WhatsApp",
    value: "+8801700000000",
    href: "https://wa.me/8801700000000",
    icon: "MessageCircle",
    isActive: true,
    order: 1,
  },
  {
    type: "MESSENGER",
    label: "Messenger",
    value: "parcelworkbd",
    href: "https://m.me/parcelworkbd",
    icon: "MessageCircle",
    isActive: true,
    order: 2,
  },
  {
    type: "TELEGRAM",
    label: "Telegram",
    value: "@parcelworkbd",
    href: "https://t.me/parcelworkbd",
    icon: "Send",
    isActive: true,
    order: 3,
  },
  {
    type: "IMO",
    label: "IMO",
    value: "+8801700000000",
    href: "imo:+8801700000000",
    icon: "Phone",
    isActive: true,
    order: 4,
  },
];

/**
 * Returns active contact methods. Only seeds defaults if the DB
 * table is completely empty (first run). Once an admin deletes a
 * method, it stays deleted — we do NOT re-seed.
 */
export async function getActiveContactMethods() {
  const count = await db.contactMethod.count();
  if (count === 0) {
    // First run — seed defaults
    for (const m of DEFAULT_CONTACT_METHODS) {
      await db.contactMethod.create({ data: m });
    }
  }
  return db.contactMethod.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });
}

export async function GET() {
  try {
    const methods = await getActiveContactMethods();
    return apiSuccess({ methods });
  } catch (error) {
    console.error("[Contact Methods GET]", error);
    return apiError("Server error", 500);
  }
}
