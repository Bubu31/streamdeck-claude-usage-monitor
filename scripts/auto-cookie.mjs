import chrome from 'chrome-cookies-secure';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

const PLUGIN_ID = 'com.claude.usage-monitor';
const APPDATA = process.env.APPDATA;
const SETTINGS_PATH = join(APPDATA, 'Elgato', 'StreamDeck', 'Plugins', `${PLUGIN_ID}.sdPlugin`);
const SETTINGS_FILE = join(SETTINGS_PATH, 'globalSettings.json');

async function main() {
  console.log('=== Auto-fetch Claude Cookie from Chrome ===\n');
  console.log('Note: Chrome must be CLOSED for this to work!\n');

  try {
    // Get cookies from Chrome for claude.ai
    const cookies = await new Promise((resolve, reject) => {
      chrome.getCookies('https://claude.ai/', 'header', (err, cookies) => {
        if (err) reject(err);
        else resolve(cookies);
      }, 'Chrome');
    });

    if (!cookies || cookies.length === 0) {
      console.log('No cookies found for claude.ai');
      console.log('Make sure you are logged in to claude.ai in Chrome.');
      process.exit(1);
    }

    console.log('✓ Cookies retrieved from Chrome!\n');

    // Read current settings
    let settings = {};
    if (existsSync(SETTINGS_FILE)) {
      try {
        settings = JSON.parse(readFileSync(SETTINGS_FILE, 'utf-8'));
      } catch { }
    }

    // Update settings
    settings.sessionCookie = cookies;

    // Ensure directory exists
    if (!existsSync(SETTINGS_PATH)) {
      mkdirSync(SETTINGS_PATH, { recursive: true });
    }

    // Write settings
    writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));

    console.log('✓ Cookie saved to Stream Deck settings!\n');
    console.log('Click the Stream Deck button to refresh the data.');

  } catch (error) {
    console.error('Error:', error.message);
    console.log('\nTroubleshooting:');
    console.log('1. Make sure Chrome is completely closed');
    console.log('2. Make sure you are logged in to claude.ai in Chrome');
    console.log('3. Try running as Administrator');
    process.exit(1);
  }
}

main();
