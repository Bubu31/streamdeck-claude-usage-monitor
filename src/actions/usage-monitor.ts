import streamDeck, {
  type KeyDownEvent,
  type KeyUpEvent,
  SingletonAction,
  type WillAppearEvent,
  type WillDisappearEvent,
  type DidReceiveSettingsEvent,
} from "@elgato/streamdeck";
import { ClaudeScraper } from "../services/claude-scraper";
import { IconGenerator } from "../services/icon-generator";
import { CookieFetcher } from "../services/cookie-fetcher";
import {
  UsageMonitorSettings,
  GlobalSettings,
  UsageData,
  DEFAULT_SETTINGS,
} from "../types/settings";
import { formatTimeRemaining } from "../utils/time-formatter";

export class UsageMonitorAction extends SingletonAction<UsageMonitorSettings> {
  // UUID must match the action UUID in manifest.json
  override readonly manifestId = "com.claude.usage-monitor.display";
  private scraper: ClaudeScraper;
  private iconGenerator: IconGenerator;
  private cookieFetcher: CookieFetcher;
  private refreshIntervals: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private keyDownTimes: Map<string, number> = new Map();
  private lastUsageData: UsageData | null = null;

  // Long press threshold in milliseconds (1.5 seconds)
  private readonly LONG_PRESS_THRESHOLD = 1500;

  constructor() {
    super();
    this.scraper = new ClaudeScraper();
    this.iconGenerator = new IconGenerator();
    this.cookieFetcher = new CookieFetcher();
  }

  /**
   * Called when action appears on Stream Deck
   */
  override async onWillAppear(
    ev: WillAppearEvent<UsageMonitorSettings>
  ): Promise<void> {
    const settings = { ...DEFAULT_SETTINGS, ...ev.payload.settings };
    const context = ev.action.id;

    streamDeck.logger.info(`Action appeared: ${context}`);

    // Show loading state
    await ev.action.setImage(this.iconGenerator.generateLoadingIcon());
    await ev.action.setTitle("");

    // Initial data fetch
    await this.refreshData(ev, settings);

    // Start refresh interval
    this.startRefreshInterval(context, ev, settings);
  }

  /**
   * Called when action is removed from Stream Deck
   */
  override onWillDisappear(
    ev: WillDisappearEvent<UsageMonitorSettings>
  ): void {
    const context = ev.action.id;
    streamDeck.logger.info(`Action disappeared: ${context}`);
    this.stopRefreshInterval(context);
  }

  /**
   * Called when user presses the key - record timestamp
   */
  override async onKeyDown(
    ev: KeyDownEvent<UsageMonitorSettings>
  ): Promise<void> {
    const context = ev.action.id;
    this.keyDownTimes.set(context, Date.now());
    streamDeck.logger.info("Key down - recording timestamp");
  }

  /**
   * Called when user releases the key - check for long press
   */
  override async onKeyUp(
    ev: KeyUpEvent<UsageMonitorSettings>
  ): Promise<void> {
    const context = ev.action.id;
    const settings = { ...DEFAULT_SETTINGS, ...ev.payload.settings };
    const keyDownTime = this.keyDownTimes.get(context) || Date.now();
    const pressDuration = Date.now() - keyDownTime;

    this.keyDownTimes.delete(context);

    if (pressDuration >= this.LONG_PRESS_THRESHOLD) {
      // Long press - auto-fetch cookies
      streamDeck.logger.info(`Long press detected (${pressDuration}ms) - fetching cookies from Chrome`);
      await this.handleLongPress(ev);
    } else {
      // Short press - force refresh
      streamDeck.logger.info(`Short press (${pressDuration}ms) - forcing refresh`);
      await ev.action.setImage(this.iconGenerator.generateLoadingIcon());
      await ev.action.setTitle("");
      await this.refreshData(ev, settings, true);
    }
  }

  /**
   * Handle long press - fetch cookies from Chrome and update settings
   */
  private async handleLongPress(
    ev: KeyUpEvent<UsageMonitorSettings>
  ): Promise<void> {
    try {
      // Show fetching state
      await ev.action.setImage(this.iconGenerator.generateLoadingIcon());
      await ev.action.setTitle("Cookie...");

      const cookies = await this.cookieFetcher.fetchFromChrome();

      if (cookies) {
        // Update global settings with new cookies
        const globalSettings = await streamDeck.settings.getGlobalSettings<GlobalSettings>();
        await streamDeck.settings.setGlobalSettings({
          ...globalSettings,
          sessionCookie: cookies,
        });

        streamDeck.logger.info("Cookies updated successfully from Chrome");

        // Show success briefly then refresh data
        await ev.action.setTitle("OK!");
        await new Promise(resolve => setTimeout(resolve, 500));

        // Refresh with new cookies
        const settings = { ...DEFAULT_SETTINGS, ...ev.payload.settings };
        await this.refreshData(ev, settings, true);
      } else {
        streamDeck.logger.warn("No cookies found - Chrome might be open");
        await ev.action.setImage(this.iconGenerator.generateErrorIcon("Close\nChrome"));
        await ev.action.setTitle("");

        // Restore display after 3 seconds
        setTimeout(async () => {
          const settings = { ...DEFAULT_SETTINGS, ...ev.payload.settings };
          await this.updateDisplay(ev, settings);
        }, 3000);
      }
    } catch (error) {
      streamDeck.logger.error(`Failed to fetch cookies: ${error}`);
      await ev.action.setImage(this.iconGenerator.generateErrorIcon("Error"));
      await ev.action.setTitle("");

      // Restore display after 3 seconds
      setTimeout(async () => {
        const settings = { ...DEFAULT_SETTINGS, ...ev.payload.settings };
        await this.updateDisplay(ev, settings);
      }, 3000);
    }
  }

  /**
   * Called when settings change in Property Inspector
   */
  override async onDidReceiveSettings(
    ev: DidReceiveSettingsEvent<UsageMonitorSettings>
  ): Promise<void> {
    const settings = { ...DEFAULT_SETTINGS, ...ev.payload.settings };
    const context = ev.action.id;

    streamDeck.logger.info(`Settings updated for: ${context}`);

    // Restart interval with new timing
    this.stopRefreshInterval(context);
    this.startRefreshInterval(context, ev, settings);

    // Refresh display with new settings
    await this.updateDisplay(ev, settings);
  }

  /**
   * Fetch data and update display
   */
  private async refreshData(
    ev:
      | WillAppearEvent<UsageMonitorSettings>
      | KeyDownEvent<UsageMonitorSettings>
      | KeyUpEvent<UsageMonitorSettings>
      | DidReceiveSettingsEvent<UsageMonitorSettings>,
    settings: UsageMonitorSettings,
    _forceRefresh: boolean = false
  ): Promise<void> {
    try {
      // Get global settings for auth
      const globalSettings =
        await streamDeck.settings.getGlobalSettings<GlobalSettings>();

      if (!globalSettings.sessionCookie) {
        streamDeck.logger.warn("No session cookie configured");
        await ev.action.setImage(this.iconGenerator.generateSetupIcon());
        await ev.action.setTitle("Setup");
        return;
      }

      streamDeck.logger.info("Fetching usage data from Claude.ai");

      // Fetch usage data
      const usageData = await this.scraper.fetchUsageData(
        globalSettings.sessionCookie,
        globalSettings.orgId
      );

      this.lastUsageData = usageData;

      streamDeck.logger.info(
        `Usage data fetched: ${usageData.percentageUsed}% used`
      );

      // Update display
      await this.updateDisplay(ev, settings, usageData);

      // Cache the data in global settings
      await streamDeck.settings.setGlobalSettings({
        ...globalSettings,
        lastUsageData: usageData,
        lastFetchTime: Date.now(),
      });
    } catch (error) {
      streamDeck.logger.error(`Failed to fetch usage data: ${error}`);

      // Show cached data if available
      const globalSettings =
        await streamDeck.settings.getGlobalSettings<GlobalSettings>();
      if (globalSettings.lastUsageData) {
        const cachedData = { ...globalSettings.lastUsageData, isCached: true };
        await this.updateDisplay(ev, settings, cachedData);
      } else {
        await ev.action.setImage(this.iconGenerator.generateErrorIcon("Error"));
        await ev.action.setTitle("Retry");
      }
    }
  }

  /**
   * Update the button display
   */
  private async updateDisplay(
    ev:
      | WillAppearEvent<UsageMonitorSettings>
      | KeyDownEvent<UsageMonitorSettings>
      | KeyUpEvent<UsageMonitorSettings>
      | DidReceiveSettingsEvent<UsageMonitorSettings>,
    settings: UsageMonitorSettings,
    usageData?: UsageData
  ): Promise<void> {
    const data = usageData || this.lastUsageData;

    if (!data) {
      await ev.action.setTitle("No Data");
      return;
    }

    // Format time remaining
    let timeText = formatTimeRemaining(data.minutesUntilReset);
    if (data.isCached) {
      timeText = `*${timeText}`; // Indicate cached data
    }

    // Generate icon with percentage and time included
    const icon = this.iconGenerator.generateFullIcon(
      data.percentageUsed,
      timeText,
      settings.progressColor,
      settings.backgroundColor
    );
    await ev.action.setImage(icon);

    // Clear the title since everything is in the icon
    await ev.action.setTitle("");
  }

  /**
   * Start the refresh interval using recursive setTimeout
   */
  private startRefreshInterval(
    context: string,
    ev:
      | WillAppearEvent<UsageMonitorSettings>
      | DidReceiveSettingsEvent<UsageMonitorSettings>,
    settings: UsageMonitorSettings
  ): void {
    const intervalMs = settings.refreshInterval * 1000;

    const scheduleNext = () => {
      const timeout = setTimeout(async () => {
        try {
          await this.refreshData(
            ev as WillAppearEvent<UsageMonitorSettings>,
            settings
          );
        } catch (error) {
          streamDeck.logger.error(`Refresh error: ${error}`);
        }
        // Schedule next refresh
        if (this.refreshIntervals.has(context)) {
          scheduleNext();
        }
      }, intervalMs);

      this.refreshIntervals.set(context, timeout);
    };

    scheduleNext();
    streamDeck.logger.info(
      `Started refresh interval: ${settings.refreshInterval}s`
    );
  }

  /**
   * Stop the refresh interval
   */
  private stopRefreshInterval(context: string): void {
    const timeout = this.refreshIntervals.get(context);
    if (timeout) {
      clearTimeout(timeout);
      this.refreshIntervals.delete(context);
      streamDeck.logger.info(`Stopped refresh interval for: ${context}`);
    }
  }
}
