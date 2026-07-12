import { db } from "@/lib/db";
import { apiError, apiSuccess } from "@/lib/api-utils";

// Default brain-wash style section content (used if DB is empty)
export const DEFAULT_HOME_SECTIONS = [
  {
    sectionKey: "salary",
    badgeText: "💰 নগদ প্রমাণ",
    title: "টাকা পেয়েছে যারা — তাদের প্রমাণ দেখুন",
    subtitle:
      "প্রতিটি কর্মীর নাম, ঠিকানা ও বেতন — সব আসল। নিজের চোখে দেখুন কারা কত টাকা পেয়েছে।",
    order: 1,
    isActive: true,
  },
  {
    sectionKey: "video",
    badgeText: "🎬 ভিডিও প্রমাণ",
    title: "নিজের চোখে দেখুন — কাজ সত্যিকারের",
    subtitle: "শুধু শোনো না — নিজে চোখে দেখো।",
    order: 2,
    isActive: true,
  },
  {
    sectionKey: "community",
    badgeText: "💬 কমিউনিটি পরিবার",
    title: "শত শত কর্মী প্রতিদিন শেয়ার করছে",
    subtitle: "আমাদের পরিবারে যোগ দিন, নিজেও অভিজ্ঞতা শেয়ার করুন।",
    order: 3,
    isActive: true,
  },
];

/**
 * Ensures all three home sections exist in the database.
 * Seeds defaults if missing. Returns the full ordered list.
 */
export async function getOrderedHomeSections() {
  // Upsert defaults so the home page always has content
  for (const s of DEFAULT_HOME_SECTIONS) {
    await db.homeSection.upsert({
      where: { sectionKey: s.sectionKey },
      update: {},
      create: s,
    });
  }
  return db.homeSection.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });
}

export async function GET() {
  try {
    const sections = await getOrderedHomeSections();
    return apiSuccess({ sections });
  } catch (error) {
    console.error("[Home Sections GET]", error);
    return apiError("Server error", 500);
  }
}
