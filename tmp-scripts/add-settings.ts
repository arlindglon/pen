// One-off seed script — adds the home-page section-size settings to
// the site_settings table if they don't already exist. Safe to re-run.
//
// Usage: bun run /home/z/my-project/tmp-scripts/add-settings.ts

import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const REQUIRED_SETTINGS: { key: string; value: string; type: string }[] = [
  { key: "home_video_count", value: "3", type: "NUMBER" },
  { key: "home_salary_count", value: "6", type: "NUMBER" },
  { key: "home_community_count", value: "4", type: "NUMBER" },
];

async function main() {
  console.log("→ Ensuring home-page section settings exist…");
  for (const setting of REQUIRED_SETTINGS) {
    const existing = await db.siteSetting.findUnique({
      where: { key: setting.key },
    });
    if (existing) {
      console.log(`  ✓ ${setting.key} already set (${existing.value})`);
      continue;
    }
    await db.siteSetting.create({
      data: {
        key: setting.key,
        value: setting.value,
        type: setting.type,
      },
    });
    console.log(`  + created ${setting.key} = ${setting.value}`);
  }
  console.log("✓ Done.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
