import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const [notifications, notifSetting, delaySetting] = await Promise.all([
      db.salaryNotification.findMany({
        where: { isActive: true },
        take: 50,
      }),
      db.siteSetting.findUnique({ where: { key: "salary_notification_enabled" } }),
      db.siteSetting.findUnique({ where: { key: "salary_notification_delay" } }),
    ]);

    const enabled = notifSetting?.value !== "false";
    const delay = parseInt(delaySetting?.value || "8") * 1000;

    if (!enabled) {
      return NextResponse.json({ notifications: [], delay });
    }

    return NextResponse.json({
      notifications: notifications.map((n) => ({
        id: n.id,
        name: n.name,
        address: n.address,
        salary: n.salary,
      })),
      delay,
    });
  } catch (error) {
    console.error("[Salary Notifications API]", error);
    return NextResponse.json([]);
  }
}
