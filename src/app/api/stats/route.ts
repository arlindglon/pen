import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const settings = await db.siteSetting.findMany();
    const settingsMap: Record<string, string> = {};
    for (const s of settings) {
      settingsMap[s.key] = s.value;
    }

    const realWorkerCount = await db.user.count({ where: { isBot: false } });
    const realPostCount = await db.post.count({ where: { status: "PUBLISHED" } });
    const totalSalaryPaid = await db.salaryEntry.aggregate({ _sum: { salary: true } });
    const districtsCovered = await db.salaryEntry.findMany({
      where: { isActive: true },
      select: { district: true },
      distinct: ["district"],
    });

    // Latest salary entry — surfaced on the home hero strip
    const latestSalary = await db.salaryEntry.findFirst({
      where: { isActive: true },
      orderBy: { date: "desc" },
      select: { name: true, salary: true, district: true },
    });

    return NextResponse.json({
      totalWorkers: parseInt(settingsMap.total_workers || "0") + realWorkerCount,
      totalParcels: parseInt(settingsMap.total_parcels || "0"),
      // total_districts: if admin set a value (e.g. 64), show it directly;
      // otherwise fall back to the real distinct-district count.
      totalDistricts: (() => {
        const td = parseInt(settingsMap.total_districts || "0");
        return td > 0 ? td : districtsCovered.length;
      })(),
      communityMembers: parseInt(settingsMap.community_members || "0") + realWorkerCount,
      totalPaid: parseInt(settingsMap.total_paid || "0") + (totalSalaryPaid._sum.salary || 0),
      realPostCount,
      realWorkerCount,
      companyName: settingsMap.company_name || "ParcelWork BD",
      establishedYear: settingsMap.established_year || "2022",
      // Home page section sizes (admin-configurable via site settings)
      homeVideoCount: parseInt(settingsMap.home_video_count || "3"),
      homeSalaryCount: parseInt(settingsMap.home_salary_count || "6"),
      homeCommunityCount: parseInt(settingsMap.home_community_count || "4"),
      // Registration fee (default 510) — used on home + how-it-works
      registrationFee: parseInt(settingsMap.registration_fee || "510"),
      // Latest salary entry — used by the hero strip on the home page
      latestSalaryName: latestSalary?.name ?? null,
      latestSalaryAmount: latestSalary?.salary ?? null,
      latestSalaryDistrict: latestSalary?.district ?? null,
    });
  } catch (error) {
    console.error("[Stats API]", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
