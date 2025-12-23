import streamDeck from "@elgato/streamdeck";

/**
 * Fetches cookies from Chrome browser
 */
export class CookieFetcher {
  /**
   * Get cookies from Chrome for claude.ai
   * Note: Chrome must be closed for this to work on Windows
   */
  async fetchFromChrome(): Promise<string | null> {
    try {
      streamDeck.logger.info("Attempting to fetch cookies from Chrome...");

      // Dynamic import to avoid bundling issues
      const chrome = await import("chrome-cookies-secure");

      const cookies = await new Promise<string>((resolve, reject) => {
        chrome.default.getCookies(
          "https://claude.ai/",
          "header",
          (err: Error | null, cookies: string) => {
            if (err) reject(err);
            else resolve(cookies);
          },
          "Chrome"
        );
      });

      if (!cookies || cookies.length === 0) {
        streamDeck.logger.warn("No cookies found for claude.ai in Chrome");
        return null;
      }

      streamDeck.logger.info("Successfully fetched cookies from Chrome");
      return cookies;
    } catch (error) {
      streamDeck.logger.error(`Failed to fetch cookies from Chrome: ${error}`);
      return null;
    }
  }
}
