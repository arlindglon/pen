import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "12"), 50);
    const district = searchParams.get("district");

    const where = {
      isActive: true,
      ...(district && district !== "all" ? { district } : {}),
    };

    const [entries, total] = await Promise.all([
      db.salaryEntry.findMany({
        where,
        orderBy: { date: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.salaryEntry.count({ where }),
    ]);

    const districts = await db.salaryEntry.findMany({
      where: { isActive: true },
      select: { district: true },
      distinct: ["district"],
    });

    const totalPaid = await db.salaryEntry.aggregate({
      where: { isActive: true },
      _sum: { salary: true },
    });

    return NextResponse.json({
      entries,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      districts: districts.map((d) => d.district).filter(Boolean),
      totalPaid: totalPaid._sum.salary || 0,
    });
  } catch (error) {
    console.error("[Salary API]", error);
    return NextResponse.json({ error: "Failed to fetch salary data" }, { status: 500 });
  }
}
