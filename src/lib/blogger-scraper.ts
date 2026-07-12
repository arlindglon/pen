/**
 * Blogger Post Image Scraper
 *
 * Fetches a Blogger post URL, extracts all images and their alt text.
 * Returns an array of { imageUrl, altText } objects.
 */

export interface ScrapedImage {
  imageUrl: string;
  altText: string;
}

// Fetch and parse HTML from a Blogger URL
export async function scrapeBloggerImages(url: string): Promise<{
  images: ScrapedImage[];
  title: string | null;
  error?: string;
}> {
  try {
    // Validate URL
    const parsedUrl = new URL(url);
    if (!parsedUrl.hostname.includes("blogspot.com") && !parsedUrl.hostname.includes("blogger.com")) {
      // Allow any URL but warn - we'll try to scrape anyway
    }

    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return { images: [], title: null, error: `Failed to fetch URL (HTTP ${response.status})` };
    }

    const html = await response.text();

    // Extract title
    let title: string | null = null;
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleMatch) {
      title = titleMatch[1].trim();
    }
    // Also try og:title
    const ogTitleMatch = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i);
    if (ogTitleMatch) {
      title = ogTitleMatch[1].trim();
    }

    // Extract all image URLs and alt text using regex
    // Blogger images typically have these patterns:
    // 1. <img src="..."> with optional alt="..."
    // 2. Blogger uses.bp.blogspot.com URLs
    const images: ScrapedImage[] = [];
    const seenUrls = new Set<string>();

    // Match img tags - capture src and alt attributes
    const imgRegex = /<img\s+([^>]*?)\/?>/gi;
    let match;

    while ((match = imgRegex.exec(html)) !== null) {
      const attrs = match[1];

      // Extract src
      let src: string | null = null;
      const srcMatch = attrs.match(/src=["']([^"']+)["']/i);
      if (srcMatch) {
        src = srcMatch[1];
      }
      // Also check data-src (lazy loaded)
      if (!src) {
        const dataSrcMatch = attrs.match(/data-src=["']([^"']+)["']/i);
        if (dataSrcMatch) {
          src = dataSrcMatch[1];
        }
      }

      if (!src) continue;

      // Skip tiny icons, emojis, tracking pixels
      if (src.includes("blogger.googleusercontent.com/img/b/R295Zol") && src.includes("=s72-c")) continue;
      if (src.includes("favicon")) continue;
      if (src.includes("emoji")) continue;
      if (src.startsWith("data:image/svg")) continue;

      // Skip very small images by URL pattern (Blogger size hints)
      // Blogger URLs like s72, s72-c, w72-h72 are thumbnails
      if (/[=\/]s(16|32|48|72)(-c)?[\/\n]/.test(src)) continue;
      if (/[=\/]w(16|32|48|72)-h(16|32|48|72)/.test(src)) continue;

      // Extract alt text
      let alt: string | null = null;
      const altMatch = attrs.match(/alt=["']([^"']*)["']/i);
      if (altMatch) {
        alt = altMatch[1].trim();
      }

      // Clean up Blogger image URLs - get higher resolution
      // Blogger URLs often end with =s1600 or similar; ensure we get a decent size
      let cleanUrl = src;
      if (cleanUrl.includes("blogspot.com") || cleanUrl.includes("googleusercontent.com")) {
        // Remove existing size suffix and add s800
        cleanUrl = cleanUrl.replace(/=s\d+(-c)?$/, "").replace(/=w\d+-h\d+(-c)?$/, "");
        if (!cleanUrl.includes("=")) {
          cleanUrl = cleanUrl + "=s800";
        }
      }

      // Normalize URL
      try {
        cleanUrl = new URL(cleanUrl, url).href;
      } catch {
        continue;
      }

      // Deduplicate
      if (seenUrls.has(cleanUrl)) continue;
      seenUrls.add(cleanUrl);

      // Only include if it looks like a real content image
      // Skip avatars and icons by checking for common patterns
      if (cleanUrl.includes("img/icon") || cleanUrl.includes("/avatar")) continue;

      images.push({
        imageUrl: cleanUrl,
        altText: alt || "",
      });
    }

    // If no images found via img tags, try meta og:image
    if (images.length === 0) {
      const ogImageMatch = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
      if (ogImageMatch) {
        images.push({
          imageUrl: ogImageMatch[1],
          altText: title || "Blog post image",
        });
      }
    }

    return { images, title };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { images: [], title: null, error: message };
  }
}
