import streamDeck from "@elgato/streamdeck";
import { UsageData } from "../types/settings";

interface UsagePeriod {
  utilization: number;
  resets_at: string | null;
}

interface ClaudeUsageResponse {
  five_hour?: UsagePeriod;
  seven_day?: UsagePeriod;
  seven_day_oauth_apps?: UsagePeriod | null;
  seven_day_opus?: UsagePeriod | null;
  seven_day_sonnet?: UsagePeriod | null;
  iguana_necktie?: unknown;
  extra_usage?: unknown;
}

interface RateLimitData {
  usage?: number;
  limit?: number;
  percentage_used?: number;
  messages_remaining?: number;
  message_limit?: number;
  reset_at?: string;
  reset_in_seconds?: number;
  resets_at?: number;
  daily_usage?: number;
  daily_limit?: number;
  [key: string]: unknown;
}

interface Organization {
  uuid?: string;
  id?: string;
  name?: string;
}

/**
 * Scrapes usage data from claude.ai
 */
export class ClaudeScraper {
  /**
   * Fetch usage data from Claude.ai
   */
  async fetchUsageData(sessionCookie: string, _orgId?: string): Promise<UsageData> {
    streamDeck.logger.info("Starting to fetch Claude usage data...");

    try {
      // Try to get organization info and usage from the API
      const bootstrapData = await this.fetchBootstrapData(sessionCookie);

      if (bootstrapData) {
        streamDeck.logger.info(`Successfully fetched: ${bootstrapData.percentageUsed}% used`);
        return bootstrapData;
      }

      streamDeck.logger.warn("Bootstrap data failed, trying settings page...");

      // Fallback: try to scrape the settings page
      return await this.scrapeSettingsPage(sessionCookie);
    } catch (error) {
      streamDeck.logger.error(`Failed to fetch Claude usage data: ${error}`);
      throw new Error(`Failed to fetch Claude usage data: ${error}`);
    }
  }

  /**
   * Fetch data from Claude's API
   */
  private async fetchBootstrapData(sessionCookie: string): Promise<UsageData | null> {
    try {
      streamDeck.logger.info("Fetching organizations...");

      const response = await fetch("https://claude.ai/api/organizations", {
        headers: this.buildHeaders(sessionCookie),
      });

      streamDeck.logger.info(`Organizations response status: ${response.status}`);

      if (!response.ok) {
        const text = await response.text();
        streamDeck.logger.error(`Organizations failed: ${response.status} - ${text.substring(0, 200)}`);
        return null;
      }

      const orgs = await response.json();
      streamDeck.logger.info(`Found ${Array.isArray(orgs) ? orgs.length : 0} organization(s)`);

      if (Array.isArray(orgs) && orgs.length > 0) {
        const org = orgs[0] as Organization;
        const orgId = org.uuid || org.id;
        streamDeck.logger.info(`Using org: ${org.name || orgId}`);

        if (orgId) {
          // Try to get rate limit info
          const rateLimitData = await this.fetchRateLimitData(sessionCookie, orgId);
          if (rateLimitData) {
            return rateLimitData;
          }

          // Try usage endpoint as alternative
          const usageData = await this.fetchUsageEndpoint(sessionCookie, orgId);
          if (usageData) {
            return usageData;
          }
        }
      }

      return null;
    } catch (error) {
      streamDeck.logger.error(`Bootstrap error: ${error}`);
      return null;
    }
  }

  /**
   * Fetch rate limit data from organization endpoint
   */
  private async fetchRateLimitData(
    sessionCookie: string,
    orgId: string
  ): Promise<UsageData | null> {
    try {
      const url = `https://claude.ai/api/organizations/${orgId}/rate_limit`;
      streamDeck.logger.info(`Fetching rate limit from: ${url}`);

      const response = await fetch(url, {
        headers: this.buildHeaders(sessionCookie),
      });

      streamDeck.logger.info(`Rate limit response status: ${response.status}`);

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as RateLimitData;
      streamDeck.logger.info(`Rate limit data: ${JSON.stringify(data)}`);
      return this.parseRateLimitResponse(data);
    } catch (error) {
      streamDeck.logger.error(`Rate limit error: ${error}`);
      return null;
    }
  }

  /**
   * Try alternative usage endpoint
   */
  private async fetchUsageEndpoint(
    sessionCookie: string,
    orgId: string
  ): Promise<UsageData | null> {
    try {
      const url = `https://claude.ai/api/organizations/${orgId}/usage`;
      streamDeck.logger.info(`Fetching usage from: ${url}`);

      const response = await fetch(url, {
        headers: this.buildHeaders(sessionCookie),
      });

      streamDeck.logger.info(`Usage response status: ${response.status}`);

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as ClaudeUsageResponse;
      streamDeck.logger.info(`Usage data: ${JSON.stringify(data)}`);
      return this.parseClaudeUsageResponse(data);
    } catch (error) {
      streamDeck.logger.error(`Usage endpoint error: ${error}`);
      return null;
    }
  }

  /**
   * Parse Claude's usage API response format
   * Format: { five_hour: { utilization: 59, resets_at: "..." }, seven_day: { ... } }
   */
  private parseClaudeUsageResponse(data: ClaudeUsageResponse): UsageData | null {
    try {
      // Use five_hour as the primary usage metric (this is what's shown on claude.ai)
      const fiveHour = data.five_hour;

      if (!fiveHour) {
        streamDeck.logger.warn("No five_hour data found in response");
        return null;
      }

      const percentageUsed = fiveHour.utilization;
      let minutesUntilReset = 0;

      if (fiveHour.resets_at) {
        const resetDate = new Date(fiveHour.resets_at);
        minutesUntilReset = Math.max(
          0,
          Math.round((resetDate.getTime() - Date.now()) / 60000)
        );
      }

      streamDeck.logger.info(`Parsed: ${percentageUsed}% used, resets in ${minutesUntilReset} minutes`);

      return {
        percentageUsed,
        minutesUntilReset,
        resetTimeFormatted: this.formatResetTime(minutesUntilReset),
        fetchedAt: Date.now(),
        isCached: false,
      };
    } catch (error) {
      streamDeck.logger.error(`Parse Claude usage error: ${error}`);
      return null;
    }
  }

  /**
   * Parse rate limit API response
   */
  private parseRateLimitResponse(data: RateLimitData): UsageData | null {
    try {
      let percentageUsed = 0;
      let minutesUntilReset = 0;

      // Log all keys to understand the structure
      streamDeck.logger.info(`Response keys: ${Object.keys(data).join(", ")}`);

      // Format 1: { usage: X, limit: Y }
      if (typeof data.usage === "number" && typeof data.limit === "number") {
        percentageUsed = Math.round((data.usage / data.limit) * 100);
        streamDeck.logger.info(`Parsed format 1: ${data.usage}/${data.limit} = ${percentageUsed}%`);
      }

      // Format 2: { daily_usage: X, daily_limit: Y }
      if (typeof data.daily_usage === "number" && typeof data.daily_limit === "number") {
        percentageUsed = Math.round((data.daily_usage / data.daily_limit) * 100);
        streamDeck.logger.info(`Parsed format 2: ${data.daily_usage}/${data.daily_limit} = ${percentageUsed}%`);
      }

      // Format 3: { percentage_used: X }
      if (typeof data.percentage_used === "number") {
        percentageUsed = Math.round(data.percentage_used);
        streamDeck.logger.info(`Parsed format 3: ${percentageUsed}%`);
      }

      // Format 4: { messages_remaining: X, message_limit: Y }
      if (
        typeof data.messages_remaining === "number" &&
        typeof data.message_limit === "number"
      ) {
        const used = data.message_limit - data.messages_remaining;
        percentageUsed = Math.round((used / data.message_limit) * 100);
        streamDeck.logger.info(`Parsed format 4: ${used}/${data.message_limit} = ${percentageUsed}%`);
      }

      // Parse reset time
      if (typeof data.reset_at === "string") {
        const resetDate = new Date(data.reset_at);
        minutesUntilReset = Math.max(
          0,
          Math.round((resetDate.getTime() - Date.now()) / 60000)
        );
      } else if (typeof data.reset_in_seconds === "number") {
        minutesUntilReset = Math.round(data.reset_in_seconds / 60);
      } else if (typeof data.resets_at === "number") {
        minutesUntilReset = Math.max(
          0,
          Math.round((data.resets_at * 1000 - Date.now()) / 60000)
        );
      }

      return {
        percentageUsed,
        minutesUntilReset,
        resetTimeFormatted: this.formatResetTime(minutesUntilReset),
        fetchedAt: Date.now(),
        isCached: false,
      };
    } catch (error) {
      streamDeck.logger.error(`Parse error: ${error}`);
      return null;
    }
  }

  /**
   * Scrape the settings page HTML as fallback
   */
  private async scrapeSettingsPage(sessionCookie: string): Promise<UsageData> {
    streamDeck.logger.info("Fetching settings page...");

    const response = await fetch("https://claude.ai/settings", {
      headers: this.buildHeaders(sessionCookie),
    });

    streamDeck.logger.info(`Settings page status: ${response.status}`);

    if (!response.ok) {
      throw new Error(`Settings page returned ${response.status}`);
    }

    const html = await response.text();
    streamDeck.logger.info(`Got HTML: ${html.length} chars`);

    return this.parseUsageHtml(html);
  }

  /**
   * Parse usage from HTML content
   */
  private parseUsageHtml(html: string): UsageData {
    // Look for percentage pattern like "19% utilisés" or "19% used"
    const percentMatch = html.match(/(\d+)\s*%\s*(utilisé|used|utilis)/i);

    // Look for reset time pattern
    const timeMatch = html.match(
      /(?:dans|in|Réinitialisation dans)\s*(?:(\d+)\s*h)?\s*(\d+)\s*min/i
    );

    // Try to find JSON data embedded in the page
    const jsonMatch = html.match(/__NEXT_DATA__[^>]*>([^<]+)</);
    if (jsonMatch) {
      try {
        const nextData = JSON.parse(jsonMatch[1]);
        streamDeck.logger.info("Found __NEXT_DATA__");
        const props = nextData?.props?.pageProps;
        if (props?.usage || props?.rateLimit) {
          const usage = props.usage || props.rateLimit;
          return {
            percentageUsed: usage.percentage || usage.percentageUsed || 0,
            minutesUntilReset: usage.minutesUntilReset || 0,
            resetTimeFormatted: this.formatResetTime(usage.minutesUntilReset || 0),
            fetchedAt: Date.now(),
            isCached: false,
          };
        }
      } catch {
        streamDeck.logger.warn("Failed to parse __NEXT_DATA__");
      }
    }

    const percentageUsed = percentMatch ? parseInt(percentMatch[1], 10) : 0;
    streamDeck.logger.info(`Regex found: ${percentageUsed}%`);

    let minutesUntilReset = 0;
    if (timeMatch) {
      const hours = timeMatch[1] ? parseInt(timeMatch[1], 10) : 0;
      const minutes = parseInt(timeMatch[2], 10);
      minutesUntilReset = hours * 60 + minutes;
      streamDeck.logger.info(`Time found: ${hours}h ${minutes}m`);
    }

    return {
      percentageUsed,
      minutesUntilReset,
      resetTimeFormatted: this.formatResetTime(minutesUntilReset),
      fetchedAt: Date.now(),
      isCached: false,
    };
  }

  /**
   * Build HTTP headers with authentication
   */
  private buildHeaders(sessionCookie: string): Record<string, string> {
    return {
      Cookie: sessionCookie,
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept: "application/json, text/html, */*",
      "Accept-Language": "en-US,en;q=0.9,fr;q=0.8",
      Referer: "https://claude.ai/",
      Origin: "https://claude.ai",
    };
  }

  /**
   * Format reset time for display
   */
  private formatResetTime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  }
}
