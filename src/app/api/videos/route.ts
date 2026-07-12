import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "9"), 20);

    const where = {
      isActive: true,
      ...(search ? { title: { contains: search } } : {}),
      ...(category && category !== "all" ? { category } : {}),
    };

    const [videos, total] = await Promise.all([
      db.youtubeVideo.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.youtubeVideo.count({ where }),
    ]);

    const categories = await db.youtubeVideo.findMany({
      where: { isActive: true },
      select: { category: true },
      distinct: ["category"],
    });

    return NextResponse.json({
      videos,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      categories: categories.map((c) => c.category).filter(Boolean),
    });
  } catch (error) {
    console.error("[Videos API]", error);
    return NextResponse.json({ error: "Failed to fetch videos" }, { status: 500 });
  }
}
