/**
 * Generates dynamic SVG icons for Stream Deck buttons
 * Size: 144x144 (@2x for crisp rendering)
 */
export class IconGenerator {
  private readonly SIZE = 144;
  private readonly PADDING = 12;
  private readonly BAR_THICKNESS = 6;
  private readonly RADIUS = 16;

  /**
   * Generate a rectangular progress icon with bar around the edges
   */
  generateProgressIcon(
    percentage: number,
    _progressColor: string = "#00D4AA",
    _backgroundColor: string = "#0d1117"
  ): string {
    const clampedPercent = Math.max(0, Math.min(100, percentage));
    const color = this.getColorByUsage(clampedPercent);

    // Calculate the perimeter progress
    const innerSize = this.SIZE - (this.PADDING * 2);
    const perimeter = innerSize * 4;
    const progressLength = (clampedPercent / 100) * perimeter;

    // Build the rectangular path (clockwise from top-left)
    const x = this.PADDING;
    const y = this.PADDING;
    const w = innerSize;
    const h = innerSize;

    const svg = `
      <svg width="${this.SIZE}" height="${this.SIZE}" xmlns="http://www.w3.org/2000/svg">
        <!-- Background -->
        <rect width="100%" height="100%" fill="#0d1117"/>

        <!-- Background track (dark rectangle) -->
        <rect
          x="${x}" y="${y}"
          width="${w}" height="${h}"
          fill="none"
          stroke="#21262d"
          stroke-width="${this.BAR_THICKNESS}"
          rx="${this.RADIUS}"
        />

        <!-- Progress bar -->
        <rect
          x="${x}" y="${y}"
          width="${w}" height="${h}"
          fill="none"
          stroke="${color}"
          stroke-width="${this.BAR_THICKNESS}"
          stroke-dasharray="${progressLength} ${perimeter}"
          stroke-linecap="round"
          rx="${this.RADIUS}"
        />

        <!-- Percentage text -->
        <text
          x="${this.SIZE / 2}"
          y="${this.SIZE / 2 - 5}"
          text-anchor="middle"
          dominant-baseline="middle"
          fill="white"
          font-family="Arial, sans-serif"
          font-size="38"
          font-weight="bold"
        >${clampedPercent}%</text>
      </svg>
    `;

    return `data:image/svg+xml,${encodeURIComponent(svg.trim())}`;
  }

  /**
   * Generate icon with percentage and time
   */
  generateFullIcon(
    percentage: number,
    timeRemaining: string,
    _progressColor: string = "#00D4AA",
    _backgroundColor: string = "#0d1117"
  ): string {
    const clampedPercent = Math.max(0, Math.min(100, percentage));
    const color = this.getColorByUsage(clampedPercent);

    const innerSize = this.SIZE - (this.PADDING * 2);
    const perimeter = innerSize * 4;
    const progressLength = (clampedPercent / 100) * perimeter;

    const x = this.PADDING;
    const y = this.PADDING;
    const w = innerSize;
    const h = innerSize;

    const svg = `
      <svg width="${this.SIZE}" height="${this.SIZE}" xmlns="http://www.w3.org/2000/svg">
        <!-- Background -->
        <rect width="100%" height="100%" fill="#0d1117"/>

        <!-- Background track -->
        <rect
          x="${x}" y="${y}"
          width="${w}" height="${h}"
          fill="none"
          stroke="#21262d"
          stroke-width="${this.BAR_THICKNESS}"
          rx="${this.RADIUS}"
        />

        <!-- Progress bar -->
        <rect
          x="${x}" y="${y}"
          width="${w}" height="${h}"
          fill="none"
          stroke="${color}"
          stroke-width="${this.BAR_THICKNESS}"
          stroke-dasharray="${progressLength} ${perimeter}"
          stroke-linecap="round"
          rx="${this.RADIUS}"
        />

        <!-- Percentage text -->
        <text
          x="${this.SIZE / 2}"
          y="${this.SIZE / 2 - 12}"
          text-anchor="middle"
          dominant-baseline="middle"
          fill="white"
          font-family="Arial, sans-serif"
          font-size="36"
          font-weight="bold"
        >${clampedPercent}%</text>

        <!-- Time remaining -->
        <text
          x="${this.SIZE / 2}"
          y="${this.SIZE / 2 + 25}"
          text-anchor="middle"
          dominant-baseline="middle"
          fill="#8b949e"
          font-family="Arial, sans-serif"
          font-size="22"
        >${timeRemaining}</text>
      </svg>
    `;

    return `data:image/svg+xml,${encodeURIComponent(svg.trim())}`;
  }

  /**
   * Generate an error icon
   */
  generateErrorIcon(message: string): string {
    const svg = `
      <svg width="${this.SIZE}" height="${this.SIZE}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#0d1117"/>
        <rect
          x="${this.PADDING}" y="${this.PADDING}"
          width="${this.SIZE - this.PADDING * 2}" height="${this.SIZE - this.PADDING * 2}"
          fill="none" stroke="#f85149" stroke-width="${this.BAR_THICKNESS}" rx="${this.RADIUS}"
        />
        <text x="${this.SIZE / 2}" y="${this.SIZE / 2 - 10}" text-anchor="middle" fill="#f85149" font-family="Arial" font-size="36" font-weight="bold">!</text>
        <text x="${this.SIZE / 2}" y="${this.SIZE / 2 + 25}" text-anchor="middle" fill="#f85149" font-family="Arial" font-size="16">${this.escapeXml(message)}</text>
      </svg>
    `;
    return `data:image/svg+xml,${encodeURIComponent(svg.trim())}`;
  }

  /**
   * Generate a loading icon
   */
  generateLoadingIcon(): string {
    const svg = `
      <svg width="${this.SIZE}" height="${this.SIZE}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#0d1117"/>
        <rect
          x="${this.PADDING}" y="${this.PADDING}"
          width="${this.SIZE - this.PADDING * 2}" height="${this.SIZE - this.PADDING * 2}"
          fill="none" stroke="#21262d" stroke-width="${this.BAR_THICKNESS}" rx="${this.RADIUS}"
        />
        <text x="${this.SIZE / 2}" y="${this.SIZE / 2}" text-anchor="middle" dominant-baseline="middle" fill="#8b949e" font-family="Arial" font-size="20">...</text>
      </svg>
    `;
    return `data:image/svg+xml,${encodeURIComponent(svg.trim())}`;
  }

  /**
   * Generate a "setup required" icon
   */
  generateSetupIcon(): string {
    const svg = `
      <svg width="${this.SIZE}" height="${this.SIZE}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#0d1117"/>
        <rect
          x="${this.PADDING}" y="${this.PADDING}"
          width="${this.SIZE - this.PADDING * 2}" height="${this.SIZE - this.PADDING * 2}"
          fill="none" stroke="#21262d" stroke-width="${this.BAR_THICKNESS}" rx="${this.RADIUS}"
        />
        <text x="${this.SIZE / 2}" y="${this.SIZE / 2 - 10}" text-anchor="middle" fill="#8b949e" font-family="Arial" font-size="36">?</text>
        <text x="${this.SIZE / 2}" y="${this.SIZE / 2 + 25}" text-anchor="middle" fill="#8b949e" font-family="Arial" font-size="16">Setup</text>
      </svg>
    `;
    return `data:image/svg+xml,${encodeURIComponent(svg.trim())}`;
  }

  /**
   * Get color based on usage level
   */
  private getColorByUsage(percentage: number): string {
    if (percentage < 50) {
      return "#3fb950"; // Green
    } else if (percentage < 75) {
      return "#d29922"; // Yellow
    } else if (percentage < 90) {
      return "#db6d28"; // Orange
    } else {
      return "#f85149"; // Red
    }
  }

  /**
   * Escape XML special characters
   */
  private escapeXml(text: string): string {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }
}
