# Claude Usage Monitor - Stream Deck Plugin

Monitor your Claude AI usage limits directly from your Stream Deck!

## Features

- Real-time display of usage percentage
- Time remaining until reset
- Color-coded progress (green → yellow → orange → red)
- Auto-refresh at configurable intervals
- Manual refresh on button press
- Cached data display when offline

## Installation

### Prerequisites

- Node.js 18 or later
- Stream Deck software 6.5 or later
- A Claude Pro subscription

### Build the plugin

```bash
# Install dependencies
npm install

# Build everything (icons + plugin)
npm run build:full

# Or build separately:
npm run icons  # Convert SVG icons to PNG
npm run build  # Compile TypeScript
```

### Install the plugin

1. Navigate to `com.claude.usage-monitor.sdPlugin` folder
2. Double-click `manifest.json` or rename the folder to `.streamDeckPlugin`
3. Stream Deck software will install the plugin automatically

**Or manually:**
1. Copy the `com.claude.usage-monitor.sdPlugin` folder to:
   - Windows: `%APPDATA%\Elgato\StreamDeck\Plugins\`
   - macOS: `~/Library/Application Support/com.elgato.StreamDeck/Plugins/`
2. Restart Stream Deck software

## Configuration

### Getting your session cookie

This is the most important step. You need to provide your Claude session cookie:

1. Open **https://claude.ai** in your browser (Chrome recommended)
2. Log in to your account
3. Press **F12** to open Developer Tools
4. Go to the **Application** tab
5. In the left sidebar, expand **Cookies** → click **https://claude.ai**
6. Find the cookie named **sessionKey**
7. Double-click the **Value** column and copy the entire value
8. In Stream Deck, paste it as: `sessionKey=YOUR_COPIED_VALUE`

![Cookie Instructions](docs/cookie-instructions.png)

### Plugin settings

- **Display Mode**: Choose what to show on the button
  - Time remaining (default)
  - Percentage only
  - Time only

- **Refresh Interval**: How often to fetch new data
  - 1, 2, 5 (default), 10, or 15 minutes

## Usage

- **Press the button**: Force refresh the data
- **Asterisk (*) before time**: Indicates cached data (network error)

### Color indicators

| Color | Usage Level |
|-------|-------------|
| Green | 0-49% |
| Yellow | 50-74% |
| Orange | 75-89% |
| Red | 90-100% |

## Troubleshooting

### Button shows "Setup"
Your session cookie is not configured. Open the button settings and paste your cookie.

### Button shows "Error"
1. Your cookie may have expired - get a new one from claude.ai
2. Check your internet connection
3. Claude.ai may be temporarily unavailable

### Button shows cached data (*)
The plugin couldn't fetch fresh data but is showing the last known values.

### Data doesn't match website
The plugin refreshes at intervals. Press the button to force a refresh.

## Development

```bash
# Watch mode for development
npm run watch

# The plugin will automatically reload when you save changes
```

### Project structure

```
claude-counter/
├── src/
│   ├── plugin.ts              # Entry point
│   ├── actions/
│   │   └── usage-monitor.ts   # Main action
│   ├── services/
│   │   ├── claude-scraper.ts  # Data fetching
│   │   └── icon-generator.ts  # SVG icons
│   ├── types/
│   │   └── settings.ts        # TypeScript types
│   └── utils/
│       └── time-formatter.ts  # Utilities
├── com.claude.usage-monitor.sdPlugin/
│   ├── manifest.json          # Plugin manifest
│   ├── bin/                   # Compiled code
│   ├── imgs/                  # Icons
│   └── ui/                    # Property Inspector
└── package.json
```

## Privacy

- Your session cookie is stored locally on your machine
- No data is sent to third parties
- The plugin only communicates with claude.ai

## License

MIT
