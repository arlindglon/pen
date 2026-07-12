import { db } from "../src/lib/db";
import bcrypt from "bcryptjs";

async function main() {
  console.log("🌱 Seeding database...");

  // Clear existing data
  await db.cronLog.deleteMany();
  await db.bloggerImage.deleteMany()
  await db.bloggerSource.deleteMany()
  await db.botPrompt.deleteMany()
  await db.botUser.deleteMany()
  await db.salaryNotification.deleteMany()
  await db.salaryEntry.deleteMany()
  await db.moderationLog.deleteMany()
  await db.badWord.deleteMany()
  await db.report.deleteMany()
  await db.like.deleteMany()
  await db.comment.deleteMany()
  await db.postImage.deleteMany()
  await db.post.deleteMany()
  await db.notification.deleteMany()
  await db.activityLog.deleteMany()
  await db.auditLog.deleteMany()
  await db.youtubeVideo.deleteMany()
  await db.siteSetting.deleteMany()
  await db.aiSetting.deleteMany()
  await db.user.deleteMany()

  // ---- Admin User ----
  const adminPassword = await bcrypt.hash("admin123", 10);
  const admin = await db.user.create({
    data: {
      email: "admin@parcelwork.com",
      name: "Admin",
      passwordHash: adminPassword,
      role: "ADMIN",
      phone: "+8801700000000",
      address: "Dhaka",
      district: "Dhaka",
      bio: "Platform Administrator",
    },
  });
  console.log("  ✓ Admin created: admin@parcelwork.com / admin123");

  // ---- Regular Users ----
  const userPassword = await bcrypt.hash("user123", 10);
  const regularUsers = [
    { name: "Rahim Uddin", email: "rahim@example.com", district: "Khulna", address: "Sonadanga, Khulna" },
    { name: "Karim Hossain", email: "karim@example.com", district: "Rangpur", address: "Haragach, Rangpur" },
    { name: "Fatima Begum", email: "fatima@example.com", district: "Dhaka", address: "Mirpur, Dhaka" },
    { name: "Sumaiya Akter", email: "sumaiya@example.com", district: "Chittagong", address: "Agrabad, Chittagong" },
    { name: "Jahid Hasan", email: "jahid@example.com", district: "Sylhet", address: "Zindabazar, Sylhet" },
    { name: "Nusrat Jahan", email: "nusrat@example.com", district: "Rajshahi", address: "Boalia, Rajshahi" },
  ];

  const createdUsers = [];
  for (const u of regularUsers) {
    const user = await db.user.create({
      data: {
        ...u,
        passwordHash: userPassword,
        role: "USER",
        bio: `Parcel worker from ${u.district}`,
      },
    });
    createdUsers.push(user);
  }
  console.log(`  ✓ ${createdUsers.length} regular users created (password: user123)`);

  // ---- Bot Users ----
  const botUsers = [
    { name: "Mahmuda Khatun", district: "Khulna", address: "Daulatpur, Khulna", salary: 6500, bio: "গত ৬ মাস ধরে কাজ করছি। মাসে ৬-৭ হাজার টাকা আয় করি।", geminiPrompt: "You are Mahmuda, a 32-year-old mother of two from Khulna who works from home doing parcel work. You started 6 months ago and earn 6000-7000 BDT per month. You are grateful and encouraging." },
    { name: "Sabbir Ahmed", district: "Rangpur", address: "Pirganj, Rangpur", salary: 8200, bio: "প্রথমে সন্দেহ ছিল, এখন ভরসা আছে।", geminiPrompt: "You are Sabbir, a 28-year-old from Rangpur who was skeptical at first but now earns 8000+ BDT monthly. You share honest experiences and motivate newcomers." },
    { name: "Roksana Parvin", district: "Dhaka", address: "Uttara, Dhaka", salary: 7200, bio: "স্বামীর আয়ের সাথে সাথে নিজের আয়ও হচ্ছে।", geminiPrompt: "You are Roksana, a housewife from Uttara, Dhaka who supplements family income with parcel work. You earn around 7000 BDT. You are warm and family-oriented." },
    { name: "Imran Khan", district: "Chittagong", address: "Patenga, Chittagong", salary: 9500, bio: "এখন আর চাকরি খুঁজতে হয় না।", geminiPrompt: "You are Imran, a 35-year-old from Chittagong who quit his low-paying job to do parcel work full-time. You earn 9000+ BDT. You are confident and practical." },
    { name: "Shilpi Rani", district: "Barisal", address: "Bangla Bazar, Barisal", salary: 5500, bio: "বাড়িতে বসেই সব হচ্ছে, আলাদা করে বের হতে হয় না।", geminiPrompt: "You are Shilpi, a 26-year-old from Barisal who works part-time from home. You earn 5000-6000 BDT. You are cheerful and detail-oriented." },
    { name: "Abdul Matin", district: "Mymensingh", address: "Charpara, Mymensingh", salary: 7800, bio: "ছেলেমেয়েদের পড়াশোনার খরচ একা চালাতে পারছি।", geminiPrompt: "You are Abdul Matin, a 42-year-old father from Mymensingh who supports his children's education with parcel work income. You earn 7000-8000 BDT. You are proud and hardworking." },
  ];

  const createdBots = [];
  for (const bot of botUsers) {
    const botUser = await db.botUser.create({
      data: {
        ...bot,
        image: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(bot.name)}`,
        isActive: true,
      },
    });
    createdBots.push(botUser);
    // Create corresponding bot User account
    await db.user.create({
      data: {
        email: `bot.${bot.name.toLowerCase().replace(/\s+/g, ".")}@parcelwork.bot`,
        name: bot.name,
        passwordHash: userPassword,
        role: "BOT",
        isBot: true,
        image: botUser.image,
        district: bot.district,
        address: bot.address,
        bio: bot.bio,
      },
    });
  }
  console.log(`  ✓ ${createdBots.length} bot users created`);

  // ---- Posts ----
  const postTemplates = [
    { content: "আজ ৩৫টা পার্সেল কমপ্লিট করলাম! মাসের শেষে বেতন পাবো বলে মন ভালো আছে। সবাই দোয়া করবেন।", hasImage: true },
    { content: "নতুনরা যারা জয়েন করেছেন, ভয় পাবেন না। প্রথম মাসেই আমি ৪৫০০ টাকা ইনকাম করেছিলাম। এখন প্রায় ৮ হাজার। ধৈর্য ধরলেই হবে।", hasImage: false },
    { content: "সকাল ৯টা থেকে কাজ শুরু। বাচ্চাকে স্কুলে দিয়ে এসে যতটুকু পারি কাজ করি। সন্ধ্যায় আবার কিছু। বাড়িতে বসেই সব হচ্ছে আলহামদুলিল্লাহ।", hasImage: false },
    { content: "আজকের পেমেন্ট পেলাম! ৭২০০ টাকা। স্ক্রিনশট দিচ্ছি সবার জন্য। যারা এখনও শুরু করেননি, তারা শুরু করে দিন।", hasImage: true },
    { content: "Khulna থেকে সবাইকে সালাম। গত ৩ মাসে আমার আয় দ্বিগুণ হয়েছে। এই প্ল্যাটফর্ম সত্যিই কাজ করে।", hasImage: false },
    { content: "আজ নতুন পার্সেল এসেছে। ৫০টা। সন্ধ্যার মধ্যে শেষ করতে হবে। চলবে তো সবাই?", hasImage: true },
    { content: "প্রথমে ভেবেছিলাম স্ক্যাম হবে। কিন্তু প্রথম পেমেন্ট পাওয়ার পর বুঝলাম এটা রিয়েল। ৬ মাস ধরে কাজ করছি।", hasImage: false },
    { content: "ছেলে আজ প্রথম ইংলিশ মিডিয়ামে ভর্তি হলো। এই আয়ের টাকায়। কষ্ট সার্থক মনে হচ্ছে।", hasImage: false },
    { content: "Daily target 30 parcels done! Alhamdulillah. Consistency is the key. সবাই লেগে থাকুন।", hasImage: false },
    { content: "আজ বৃষ্টিতে পার্সেল ডেলিভারি দিতে গিয়ে ভিজে গেলাম। কিন্তু কাজ তো করতেই হবে। সবাই কেমন আছেন?", hasImage: true },
  ];

  const allBotUserAccounts = await db.user.findMany({ where: { role: "BOT" } });
  const allPosterAccounts = [...createdUsers, ...allBotUserAccounts];
  let postCount = 0;

  for (let i = 0; i < 25; i++) {
    const template = postTemplates[i % postTemplates.length];
    const author = allPosterAccounts[i % allPosterAccounts.length];
    const isBot = author.role === "BOT";
    const botUser = isBot ? createdBots.find((b) => b.name === author.name) : null;
    const daysAgo = Math.floor(Math.random() * 14);

    const post = await db.post.create({
      data: {
        authorId: author.id,
        content: template.content,
        status: "PUBLISHED",
        isBotPost: isBot,
        botUserId: botUser?.id,
        likeCount: Math.floor(Math.random() * 50) + 5,
        commentCount: Math.floor(Math.random() * 8),
        createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000 - Math.floor(Math.random() * 24) * 60 * 60 * 1000),
      },
    });

    if (template.hasImage) {
      const numImages = Math.random() > 0.7 ? 2 : 1;
      for (let j = 0; j < numImages; j++) {
        await db.postImage.create({
          data: {
            postId: post.id,
            imageUrl: `https://picsum.photos/seed/${post.id}-${j}/800/600`,
            altText: `Work proof photo ${j + 1}`,
            position: j,
          },
        });
      }
    }

    postCount++;

    // Add comments to some posts
    const numComments = Math.floor(Math.random() * 4);
    for (let c = 0; c < numComments; c++) {
      const commenter = allPosterAccounts[Math.floor(Math.random() * allPosterAccounts.length)];
      const commentBotUser = commenter.role === "BOT" ? createdBots.find((b) => b.name === commenter.name) : null;
      const replies = [
        "মাশাআল্লাহ! অনুপ্রেরণা পেলাম।",
        "ভাই আপনি কি নতুন জয়েন করেছেন? কেমন লাগছে?",
        "আমিও কাজ করি, ভালোই চলছে।",
        "বেতন কবে পাবেন?",
        "দোয়া রইল আপনার জন্য।",
        "Great work! Keep it up.",
        "আমারও একই অবস্থা ছিল।",
        "শেয়ার করার জন্য ধন্যবাদ।",
      ];
      await db.comment.create({
        data: {
          postId: post.id,
          authorId: commenter.id,
          content: replies[c % replies.length],
          isBot: commenter.role === "BOT",
          botUserId: commentBotUser?.id,
          likeCount: Math.floor(Math.random() * 10),
          createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000 + c * 60 * 60 * 1000),
        },
      });
    }
  }
  console.log(`  ✓ ${postCount} posts created with images and comments`);

  // ---- Salary Entries ----
  const salaryEntries = [
    { name: "Mahmuda Khatun", address: "Daulatpur", district: "Khulna", salary: 6500 },
    { name: "Sabbir Ahmed", address: "Pirganj", district: "Rangpur", salary: 8200 },
    { name: "Roksana Parvin", address: "Uttara", district: "Dhaka", salary: 7200 },
    { name: "Imran Khan", address: "Patenga", district: "Chittagong", salary: 9500 },
    { name: "Shilpi Rani", address: "Bangla Bazar", district: "Barisal", salary: 5500 },
    { name: "Abdul Matin", address: "Charpara", district: "Mymensingh", salary: 7800 },
    { name: "Jahangir Alam", address: "Sadar", district: "Bogra", salary: 6900 },
    { name: "Selina Akter", address: "Kalaroa", district: "Satkhira", salary: 6300 },
    { name: "Mizanur Rahman", address: "Sadar", district: "Comilla", salary: 8800 },
    { name: "Anwara Begum", address: "Daudkandi", district: "Comilla", salary: 5800 },
    { name: "Rubel Hossain", address: "Paba", district: "Rajshahi", salary: 7400 },
    { name: "Halima Khatun", address: "Sadar", district: "Jashore", salary: 6700 },
  ];

  for (const entry of salaryEntries) {
    await db.salaryEntry.create({
      data: {
        ...entry,
        date: new Date(Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000),
        isActive: true,
      },
    });
  }
  console.log(`  ✓ ${salaryEntries.length} salary entries created`);

  // ---- Salary Notifications ----
  const notifNames = [
    ...salaryEntries,
    { name: "Kamrul Islam", address: "Sylhet", district: "Sylhet", salary: 6100 },
    { name: "Maliha Akter", address: "Dinajpur", district: "Dinajpur", salary: 5900 },
    { name: "Tanvir Ahmed", address: "Tangail", district: "Tangail", salary: 7300 },
  ];
  for (const n of notifNames) {
    await db.salaryNotification.create({
      data: {
        name: n.name,
        address: `${n.address}, ${n.district}`,
        salary: n.salary,
        isActive: true,
      },
    });
  }
  console.log(`  ✓ ${notifNames.length} salary notifications created`);

  // ---- YouTube Videos ----
  const videos = [
    { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", title: "How to Start Parcel Work from Home - Full Guide", category: "Tutorial" },
    { url: "https://www.youtube.com/watch?v=9bZkp7q19f0", title: "Real Worker Interview - Mahmuda from Khulna", category: "Interview" },
    { url: "https://www.youtube.com/watch?v=kJQP7kiw5Fk", title: "Monthly Salary Proof - November 2024", category: "Payment Proof" },
    { url: "https://www.youtube.com/watch?v=3JZ_D3ELwOQ", title: "Step by Step Parcel Processing Tutorial", category: "Tutorial" },
    { url: "https://www.youtube.com/watch?v=hT_nvWreIhg", title: "Success Story - From Zero to 9000 BDT/month", category: "Success Story" },
    { url: "https://www.youtube.com/watch?v=60ItHLz5WEA", title: "Community Meetup - Dhaka 2024", category: "Community" },
    { url: "https://www.youtube.com/watch?v=CevxZvSJLk8", title: "How to Track Your Parcels Efficiently", category: "Tutorial" },
    { url: "https://www.youtube.com/watch?v=QtXby3twMmI", title: "Q&A Session - New Workers Common Questions", category: "Q&A" },
    { url: "https://www.youtube.com/watch?v=09R8_2nJtjg", title: "Behind the Scenes - Our Warehouse Operations", category: "Behind the Scenes" },
  ];

  for (const v of videos) {
    const videoIdMatch = v.url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    const videoId = videoIdMatch ? videoIdMatch[1] : "";
    await db.youtubeVideo.create({
      data: {
        url: v.url,
        videoId,
        title: v.title,
        thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        category: v.category,
        views: Math.floor(Math.random() * 50000) + 1000,
        isActive: true,
      },
    });
  }
  console.log(`  ✓ ${videos.length} YouTube videos created`);

  // ---- Bad Words ----
  const badWords = [
    { word: "scam", language: "EN" },
    { word: "fraud", language: "EN" },
    { word: "fake", language: "EN" },
    { word: "cheat", language: "EN" },
    { word: "চুরি", language: "BN" },
    { word: "প্রতারণা", language: "BN" },
    { word: "জালিয়াতি", language: "BN" },
    { word: "ধোঁকা", language: "BN" },
  ];
  for (const bw of badWords) {
    await db.badWord.create({ data: bw });
  }
  console.log(`  ✓ ${badWords.length} bad words added`);

  // ---- AI Settings ----
  await db.aiSetting.create({
    data: {
      geminiApiKey: "",
      defaultTemp: 0.8,
      safetyEnabled: true,
      maxTokens: 1024,
      textPostPrompt:
        "You are a real Bangladeshi parcel worker sharing genuine experience. Write a short authentic community post (2-4 sentences) in Banglish about parcel work, earnings, or daily life. Be natural and specific.",
      photoPostPrompt:
        "You are a real Bangladeshi parcel worker. Based on the image description, write a short authentic caption (1-3 sentences) in Banglish. Be genuine.",
      autoReplyPrompt:
        "You are a friendly community member responding to a fellow worker's post. Write a short supportive reply (1-2 sentences) in Banglish. Be natural and encouraging.",
      fallbackPrompt: "Keep up the great work!",
      replyTone: "supportive",
      replyMaxLength: 150,
      isActive: true,
    },
  });
  console.log("  ✓ AI settings created");

  // ---- Site Settings ----
  const settings = [
    { key: "total_workers", value: "3247", type: "NUMBER" },
    { key: "total_parcels", value: "184500", type: "NUMBER" },
    { key: "total_districts", value: "64", type: "NUMBER" },
    { key: "community_members", value: "8920", type: "NUMBER" },
    { key: "total_paid", value: "4250000", type: "NUMBER" },
    { key: "company_name", value: "ParcelWork BD", type: "STRING" },
    { key: "established_year", value: "2022", type: "STRING" },
    { key: "salary_notification_enabled", value: "true", type: "BOOLEAN" },
    { key: "salary_notification_delay", value: "8", type: "NUMBER" },
  ];
  for (const s of settings) {
    await db.siteSetting.create({ data: s });
  }
  console.log(`  ✓ ${settings.length} site settings created`);

  // ---- Blogger Sources (demo) ----
  for (const bot of createdBots.slice(0, 3)) {
    await db.bloggerSource.create({
      data: {
        botUserId: bot.id,
        url: `https://parcelworkbd.blogspot.com/2024/work/${bot.name.toLowerCase().replace(/\s+/g, "-")}.html`,
        title: `${bot.name}'s Work Journal`,
        isActive: true,
        imageCount: 0,
      },
    });
  }
  console.log("  ✓ Blogger sources created");

  // ---- Bot Prompts ----
  await db.botPrompt.create({
    data: {
      name: "Default Text Post",
      type: "TEXT_POST",
      prompt: "Write a short authentic community post about your parcel work experience today. Mention your district and how you feel about the work.",
      temperature: 0.8,
      isActive: true,
    },
  });
  await db.botPrompt.create({
    data: {
      name: "Default Auto Reply",
      type: "AUTO_REPLY",
      prompt: "Write a short supportive reply to a fellow worker's post. Be encouraging and natural.",
      temperature: 0.7,
      isActive: true,
    },
  });
  console.log("  ✓ Bot prompts created");

  console.log("\n✅ Seed completed successfully!");
  console.log("   Admin login: admin@parcelwork.com / admin123");
  console.log("   User login: rahim@example.com / user123");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
