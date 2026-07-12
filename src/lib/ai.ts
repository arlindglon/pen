import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";

let aiInstance: Awaited<ReturnType<typeof ZAI.create>> | null = null;

async function getAI() {
  if (!aiInstance) {
    aiInstance = await ZAI.create();
  }
  return aiInstance;
}

export interface AIConfig {
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
  apiKey?: string; // optional Gemini API key — when provided, bypasses Z.ai SDK
}

export async function getActiveAiSettings() {
  const settings = await db.aiSetting.findFirst();
  if (settings) return settings;

  // Create default settings if none exist
  return db.aiSetting.create({
    data: {
      geminiApiKey: "",
      api1Key: "",
      api2Key: "",
      api3Key: "",
      api4Key: "",
      api5Key: "",
      defaultTemp: 0.8,
      safetyEnabled: true,
      maxTokens: 1024,
      textPostPrompt:
        "You are a real Bangladeshi parcel worker sharing your genuine experience working from home. Write a short, authentic community post (2-4 sentences) in PURE BENGALI SCRIPT (বাংলা লিপি) about your parcel work experience, earnings, or daily life. NEVER use English letters for Bengali words (no Banglish). Be natural, warm, and specific. No hashtags, no emojis except maybe one.",
      photoPostPrompt:
        "You are a real Bangladeshi parcel worker. Based on the image description provided, write a short, authentic caption (1-3 sentences) in PURE BENGALI SCRIPT (বাংলা লিপি) describing what's shown and your experience. NEVER use English letters for Bengali words (no Banglish). Be genuine and specific. No hashtags.",
      autoReplyPrompt:
        "You are a friendly community member responding to a fellow worker's post. Write a short, supportive reply (1-2 sentences) in PURE BENGALI SCRIPT (বাংলা লিপি). NEVER use English letters for Bengali words (no Banglish). Be natural, warm, and encouraging. Never repeat the same reply. Vary your style.",
      fallbackPrompt:
        "চালিয়ে যান ভাই! আপনার পরিশ্রম অনুপ্রেরণাদায়ক।",
      replyTone: "supportive",
      replyMaxLength: 150,
      replyRealUsersEnabled: true,
      replyRealUsersPrompt:
        "You are replying to a real community member who just shared their experience with parcel work.",
      replyRealUsersAllowedStyles:
        "supportive,welcoming,celebratory,encouraging,grateful",
      replyRealUsersForbiddenStyles:
        "promotional,spammy,salesy,aggressive,off-topic,doubtful",
      replyRealUsersContext:
        "A real person just shared their experience.",
      replyRealUsersIntervalHours: 48,
      replyRealUsersMaxReplies: 5,
      autoReplyEnabled: true,
      autoReplyMaxReplies: 3,
      isActive: true,
    },
  });
}

// ============================================================
// Gemini direct API call
// ============================================================
// Used when an admin supplies a per-API Gemini key. Falls back to
// the supplied `fallback` string on any error.
// ============================================================

export async function generateWithGemini(
  apiKey: string,
  prompt: string,
  systemPrompt: string,
  temperature: number,
  maxTokens: number,
  fallback: string
): Promise<string> {
  if (!apiKey) return fallback;

  try {
    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" +
      encodeURIComponent(apiKey);

    const body = {
      contents: [
        ...(systemPrompt
          ? [{ role: "user", parts: [{ text: `[SYSTEM]\n${systemPrompt}` }] }]
          : []),
        { role: "user", parts: [{ text: prompt }] },
      ],
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
      },
    };

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      console.error(
        `[Gemini] HTTP ${res.status}: ${await res.text().catch(() => "")}`
      );
      return fallback;
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    return (text || fallback).trim();
  } catch (error) {
    console.error("[Gemini] generation failed:", error);
    return fallback;
  }
}

// ============================================================
// generateText — central entry point
// ============================================================
// If `config.apiKey` is provided and non-empty, route the request
// through Gemini's public REST API. Otherwise fall back to the
// z-ai-web-dev-sdk wrapper (which provides a Gemini-compatible
// API via the platform's hosted key).
// ============================================================

export async function generateText(
  prompt: string,
  config?: Partial<AIConfig>
): Promise<string> {
  try {
    const settings = await getActiveAiSettings();
    const temperature = config?.temperature ?? settings.defaultTemp;
    const systemPrompt = config?.systemPrompt ?? "You are a helpful assistant.";
    const maxTokens = config?.maxTokens ?? settings.maxTokens;
    const apiKey = config?.apiKey ?? "";

    // If an explicit Gemini API key was supplied, use it directly
    if (apiKey && apiKey.trim()) {
      return generateWithGemini(
        apiKey.trim(),
        prompt,
        systemPrompt,
        temperature,
        maxTokens,
        settings.fallbackPrompt
      );
    }

    // Otherwise use the platform Z.ai SDK
    const ai = await getAI();
    const response = await ai.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      temperature,
      max_tokens: maxTokens,
    });

    return (
      response.choices[0]?.message?.content?.trim() || settings.fallbackPrompt
    );
  } catch (error) {
    console.error("[AI] Generation failed:", error);
    const settings = await getActiveAiSettings();
    return settings.fallbackPrompt;
  }
}

// Generate a bot text post (uses API 1 key when configured)
export async function generateBotPost(botPrompt: string): Promise<string> {
  const settings = await getActiveAiSettings();
  const fullPrompt = `${settings.textPostPrompt}\n\nBot persona: ${botPrompt}\n\nWrite the post now:`;
  return generateText(fullPrompt, {
    temperature: settings.defaultTemp,
    systemPrompt:
      "You are a real Bangladeshi home-based parcel worker posting in a community group. Write authentically in PURE BENGALI SCRIPT (বাংলা লিপি). NEVER use English letters for Bengali words (no Banglish).",
    apiKey: settings.api1Key,
  });
}

// Generate a photo post caption based on alt text (uses API 2 key when configured)
export async function generatePhotoCaption(
  botPrompt: string,
  altText: string
): Promise<string> {
  const settings = await getActiveAiSettings();
  const fullPrompt = `${settings.photoPostPrompt}\n\nBot persona: ${botPrompt}\n\nImage description: ${altText}\n\nWrite the caption now:`;
  return generateText(fullPrompt, {
    temperature: settings.defaultTemp,
    systemPrompt:
      "You are a real Bangladeshi home-based parcel worker sharing a photo in a community group. Write authentically in PURE BENGALI SCRIPT (বাংলা লিপি). NEVER use English letters for Bengali words (no Banglish).",
    apiKey: settings.api2Key,
  });
}

// Generate a bot reply to a post using admin-configured rules (uses API 4 key)
export async function generateBotReply(
  botPrompt: string,
  postContent: string
): Promise<string> {
  const settings = await getActiveAiSettings();

  // Build the prompt using admin-configured rules
  const allowedStyles = settings.replyAllowedStyles || "supportive,celebratory,curious,experienced";
  const forbiddenStyles = settings.replyForbiddenStyles || "promotional,spammy,aggressive,off-topic";
  const context = settings.replyContext || "You are replying to a fellow community member's post.";

  const fullPrompt = `${settings.autoReplyPrompt}

CONTEXT: ${context}

YOUR PERSONA: ${botPrompt}

REPLY RULES (set by admin):
- Allowed styles: ${allowedStyles}
- FORBIDDEN styles (never use these): ${forbiddenStyles}
- Tone: ${settings.replyTone}
- Max length: ${settings.replyMaxLength} characters
- Language: Pure Bengali script (বাংলা লিপি) — NEVER use English letters for Bengali words (no Banglish).
- Be natural, warm, and specific to the post content
- Never repeat generic phrases — vary your response
- Do NOT promote anything, do NOT sell anything
- Pick ONE allowed style that fits the post and use it

THE POST YOU ARE REPLYING TO:
"${postContent}"

Write your reply now:`;

  const reply = await generateText(fullPrompt, {
    temperature: settings.defaultTemp,
    systemPrompt:
      "You are a friendly Bangladeshi community member replying to a fellow worker. Reply in PURE BENGALI SCRIPT (বাংলা লিপি) only. NEVER use English letters for Bengali words. Follow the reply rules strictly.",
    maxTokens: 120,
    apiKey: settings.api4Key,
  });
  return reply.slice(0, settings.replyMaxLength);
}

// ============================================================
// generateReplyToRealUser — API 3
// ============================================================
// Replies to REAL user posts (isBotPost=false). Uses dedicated
// replyRealUsers* settings + settings.api3Key when configured.
// `authorName` is included so the reply can address the person
// naturally (e.g. "Bhai, awesome to hear...").
// ============================================================

export async function generateReplyToRealUser(
  botPrompt: string,
  postContent: string,
  authorName: string
): Promise<string> {
  const settings = await getActiveAiSettings();

  const allowedStyles =
    settings.replyRealUsersAllowedStyles ||
    "supportive,welcoming,celebratory,encouraging,grateful";
  const forbiddenStyles =
    settings.replyRealUsersForbiddenStyles ||
    "promotional,spammy,salesy,aggressive,off-topic,doubtful";
  const context =
    settings.replyRealUsersContext ||
    "A real person just shared their experience.";
  const basePrompt =
    settings.replyRealUsersPrompt ||
    "You are replying to a real community member.";

  const fullPrompt = `${basePrompt}

CONTEXT: ${context}

YOUR PERSONA: ${botPrompt}

REPLY RULES (set by admin):
- Allowed styles: ${allowedStyles}
- FORBIDDEN styles (never use these): ${forbiddenStyles}
- Tone: ${settings.replyTone}
- Max length: ${settings.replyMaxLength} characters
- Language: Pure Bengali script (বাংলা লিপি) — NEVER use English letters for Bengali words (no Banglish).
- Address the author naturally — their name is "${authorName}" — but only use it if it fits.
- Be natural, warm, and SPECIFIC to what the author wrote
- Never repeat generic phrases — vary your response
- Do NOT promote or sell anything — this is a real person, not a lead
- Pick ONE allowed style that fits the post and use it

THE REAL PERSON'S POST YOU ARE REPLYING TO:
"${postContent}"

Write your reply now:`;

  const reply = await generateText(fullPrompt, {
    temperature: settings.defaultTemp,
    systemPrompt:
      "You are a friendly Bangladeshi community member replying to a real person's post. Reply in PURE BENGALI SCRIPT (বাংলা লিপি) only. NEVER use English letters for Bengali words. Follow the reply rules strictly.",
    maxTokens: 140,
    apiKey: settings.api3Key,
  });
  return reply.slice(0, settings.replyMaxLength);
}

// ============================================================
// generateReplyToRealUserWithHistory — API 3 (instant replies)
// ============================================================
// Same as generateReplyToRealUser but includes the prior
// back-and-forth in the thread so the SAME bot can naturally
// continue an ongoing conversation with a real user.
// `history` is ordered oldest→newest, each item:
//   { author: "real" | "bot", name: string, text: string }
// ============================================================

export interface ReplyHistoryItem {
  author: "real" | "bot";
  name: string;
  text: string;
}

export async function generateReplyToRealUserWithHistory(
  botPrompt: string,
  postContent: string,
  authorName: string,
  history: ReplyHistoryItem[] = []
): Promise<string> {
  const settings = await getActiveAiSettings();

  const allowedStyles =
    settings.replyRealUsersAllowedStyles ||
    "supportive,welcoming,celebratory,encouraging,grateful";
  const forbiddenStyles =
    settings.replyRealUsersForbiddenStyles ||
    "promotional,spammy,salesy,aggressive,off-topic,doubtful";
  const context =
    settings.replyRealUsersContext ||
    "A real person just shared their experience.";
  const basePrompt =
    settings.replyRealUsersPrompt ||
    "You are replying to a real community member.";

  // Render conversation history (only the last ~6 turns)
  const recent = history.slice(-6);
  const historyBlock =
    recent.length > 0
      ? recent
          .map(
            (h, i) =>
              `${i + 1}. ${h.author === "bot" ? "YOU" : h.name}: ${h.text}`
          )
          .join("\n")
      : "(no prior messages — this is the first reply)";

  const fullPrompt = `${basePrompt}

CONTEXT: ${context}

YOUR PERSONA: ${botPrompt}

REPLY RULES (set by admin):
- Allowed styles: ${allowedStyles}
- FORBIDDEN styles (never use these): ${forbiddenStyles}
- Tone: ${settings.replyTone}
- Max length: ${settings.replyMaxLength} characters
- Language: Pure Bengali script (বাংলা লিপি) — NEVER use English letters for Bengali words (no Banglish).
- Address the author naturally — their name is "${authorName}" — but only use it if it fits.
- Be natural, warm, and SPECIFIC to what the author wrote
- Never repeat generic phrases — vary your response
- Do NOT promote or sell anything — this is a real person, not a lead
- Pick ONE allowed style that fits the post and use it
- This is a CONTINUING conversation — reference what was said before naturally if relevant, do NOT repeat yourself

THE ORIGINAL POST:
"${postContent}"

CONVERSATION SO FAR (oldest → newest):
${historyBlock}

Write your next reply now (only the reply text, no quotes, no labels):`;

  const reply = await generateText(fullPrompt, {
    temperature: settings.defaultTemp,
    systemPrompt:
      "You are a friendly Bangladeshi community member continuing a conversation with a real person. Reply in PURE BENGALI SCRIPT (বাংলা লিপি) only. NEVER use English letters for Bengali words. Follow the reply rules strictly. Never break character.",
    maxTokens: 160,
    apiKey: settings.api3Key,
  });
  return reply.slice(0, settings.replyMaxLength);
}

// ============================================================
// generateReplyToGuest — API 5 (guest posts)
// ============================================================
export async function generateReplyToGuest(
  botPrompt: string,
  postContent: string,
  authorName: string
): Promise<string> {
  const settings = await getActiveAiSettings();
  const allowedStyles =
    settings.replyRealUsersAllowedStyles ||
    "supportive,welcoming,celebratory,encouraging,grateful";
  const forbiddenStyles =
    settings.replyRealUsersForbiddenStyles ||
    "promotional,spammy,salesy,aggressive,off-topic,doubtful";

  const fullPrompt = `You are a friendly Bangladeshi community member replying to a guest visitor who just shared their thoughts about parcel work. This person has NOT signed up yet — your warm, genuine reply should make them feel welcome and encourage them to join.

YOUR PERSONA: ${botPrompt}

REPLY RULES:
- Allowed styles: ${allowedStyles}
- FORBIDDEN styles (never use these): ${forbiddenStyles}
- Tone: ${settings.replyTone}
- Max length: ${settings.replyMaxLength} characters
- Language: PURE BENGALI SCRIPT (বাংলা লিপি) — NEVER use English letters for Bengali words (no Banglish).
- Address the author naturally — their name is "${authorName}" — but only use it if it fits.
- Be warm, welcoming, and SPECIFIC to what the guest wrote
- Do NOT hard-sell or pushy-promote — be genuinely supportive
- Pick ONE allowed style that fits the post and use it

THE GUEST'S POST YOU ARE REPLYING TO:
"${postContent}"

Write your reply now (only the reply text, in pure Bengali script, no quotes):`;

  const reply = await generateText(fullPrompt, {
    temperature: settings.defaultTemp,
    systemPrompt:
      "You are a friendly Bangladeshi community member replying to a guest visitor's post. Reply in PURE BENGALI SCRIPT (বাংলা লিপি) only. NEVER use English letters for Bengali words. Be warm and welcoming. Follow the reply rules strictly.",
    maxTokens: 160,
    apiKey: settings.api5Key,
  });
  return reply.slice(0, settings.replyMaxLength);
}
