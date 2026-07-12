import { NextResponse } from "next/server";
import { db } from "@/lib/db";

const PUBLIC_KEYS = [
  "site_title",
  "site_logo_url",
  "top_marquee_text",
  "company_name",
  "established_year",
  "footer_tagline",
  "footer_description",
  "footer_copyright",
  "footer_trusted_by",
  "contact_email",
  "contact_phone",
  "contact_office_address",
  "contact_office_hours",
  "contact_quick_response",
  "registration_fee",
  "registration_number",
  "payment_method",
  "payment_number",
  "job_total_salary",
  "job_advance_payment",
  "job_delivery_charge",
  "job_withdraw_condition",
  "job_details_intro",
  "job_requirements",
  "job_important_notes",
  "job_delivery_payment_process",
] as const;

export async function GET() {
  try {
    const rows = await db.siteSetting.findMany({
      where: { key: { in: [...PUBLIC_KEYS] } },
      select: { key: true, value: true },
    });
    const out: Record<string, string> = {};
    for (const r of rows) out[r.key] = r.value;
    return NextResponse.json(out, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch (error) {
    console.error("[Public Settings API]", error);
    return NextResponse.json({}, { status: 500 });
  }
}
