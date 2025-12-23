/**
 * Action-level settings for each button instance
 */
export interface UsageMonitorSettings {
  /** Refresh interval in seconds (default: 30 seconds) */
  refreshInterval: number;
  /** Display mode: 'percentage' | 'time' | 'both' */
  displayMode: 'percentage' | 'time' | 'both';
  /** Progress bar color (hex) */
  progressColor: string;
  /** Background color (hex) */
  backgroundColor: string;
}

/**
 * Global settings for authentication (stored securely)
 */
export interface GlobalSettings {
  /** Session cookie from claude.ai */
  sessionCookie: string;
  /** Organization ID if applicable */
  orgId?: string;
  /** Last known usage data (cache) */
  lastUsageData?: UsageData;
  /** Timestamp of last successful fetch */
  lastFetchTime?: number;
}

/**
 * Parsed usage data from Claude.ai
 */
export interface UsageData {
  /** Usage percentage (0-100) */
  percentageUsed: number;
  /** Minutes until reset */
  minutesUntilReset: number;
  /** Human-readable reset time */
  resetTimeFormatted: string;
  /** Fetch timestamp */
  fetchedAt: number;
  /** Is this cached data? */
  isCached: boolean;
}

/**
 * Default settings
 */
export const DEFAULT_SETTINGS: UsageMonitorSettings = {
  refreshInterval: 30,
  displayMode: 'both',
  progressColor: '#00D4AA',
  backgroundColor: '#1a1a2e'
};
