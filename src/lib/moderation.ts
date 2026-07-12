import { db } from "@/lib/db";

let badWordsCache: { words: string[]; patterns: string[]; expiry: number } = {
  words: [],
  patterns: [],
  expiry: 0,
};

const CACHE_TTL = 60_000; // 1 minute

async function loadBadWords() {
  if (Date.now() < badWordsCache.expiry) {
    return badWordsCache;
  }

  const activeWords = await db.badWord.findMany({
    where: { isActive: true },
  });

  const words: string[] = [];
  const patterns: string[] = [];

  for (const bw of activeWords) {
    if (bw.pattern) {
      patterns.push(bw.pattern);
    } else {
      words.push(bw.word.toLowerCase());
    }
  }

  badWordsCache = { words, patterns, expiry: Date.now() + CACHE_TTL };
  return badWordsCache;
}

export function invalidateBadWordsCache() {
  badWordsCache.expiry = 0;
}

export interface ModerationResult {
  isClean: boolean;
  matchedWords: string[];
  flaggedText?: string;
}

export async function moderateContent(text: string): Promise<ModerationResult> {
  if (!text) return { isClean: true, matchedWords: [] };

  const { words, patterns } = await loadBadWords();
  const lowerText = text.toLowerCase();
  const matched: string[] = [];

  // Check plain words
  for (const word of words) {
    // Use word boundary matching
    const regex = new RegExp(`\\b${escapeRegex(word)}\\b`, "gi");
    if (regex.test(lowerText)) {
      matched.push(word);
    }
  }

  // Check custom regex patterns
  for (const pattern of patterns) {
    try {
      const regex = new RegExp(pattern, "gi");
      if (regex.test(text)) {
        matched.push(pattern);
      }
    } catch {
      // Invalid regex, skip
    }
  }

  return {
    isClean: matched.length === 0,
    matchedWords: matched,
  };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Censor bad words in text
export async function censorText(text: string): Promise<string> {
  if (!text) return text;
  const { words, patterns } = await loadBadWords();
  let result = text;

  for (const word of words) {
    const regex = new RegExp(`\\b${escapeRegex(word)}\\b`, "gi");
    result = result.replace(regex, "*".repeat(word.length));
  }

  for (const pattern of patterns) {
    try {
      const regex = new RegExp(pattern, "gi");
      result = result.replace(regex, "***");
    } catch {
      // skip
    }
  }

  return result;
}

// Auto-moderate: decide whether to auto-publish or hold for review
export async function autoModerate(text: string): Promise<{
  status: "PUBLISHED" | "PENDING";
  reason?: string;
}> {
  const result = await moderateContent(text);
  if (!result.isClean) {
    return {
      status: "PENDING",
      reason: `Flagged words: ${result.matchedWords.join(", ")}`,
    };
  }
  return { status: "PUBLISHED" };
}
