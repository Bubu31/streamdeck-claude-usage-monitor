import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { createInterface } from 'readline';

const PLUGIN_ID = 'com.claude.usage-monitor';
const APPDATA = process.env.APPDATA;
const SETTINGS_PATH = join(APPDATA, 'Elgato', 'StreamDeck', 'Plugins', `${PLUGIN_ID}.sdPlugin`);
const SETTINGS_FILE = join(SETTINGS_PATH, 'globalSettings.json');

async function prompt(question) {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function main() {
  console.log('=== Update Claude Cookie ===\n');

  // Read current settings if they exist
  let settings = {};
  if (existsSync(SETTINGS_FILE)) {
    try {
      settings = JSON.parse(readFileSync(SETTINGS_FILE, 'utf-8'));
      console.log('Current cookie:', settings.sessionCookie ? '(configured)' : '(not set)');
    } catch {
      console.log('No existing settings found.');
    }
  }

  console.log('\nPaste your new cookie below:');
  const cookie = await prompt('Cookie: ');

  if (!cookie.trim()) {
    console.log('\nNo cookie provided. Aborting.');
    process.exit(1);
  }

  // Update settings
  settings.sessionCookie = cookie.trim();

  // Ensure directory exists
  if (!existsSync(SETTINGS_PATH)) {
    mkdirSync(SETTINGS_PATH, { recursive: true });
  }

  // Write settings
  writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));

  console.log('\n✓ Cookie updated successfully!');
  console.log('\nClick the Stream Deck button to refresh the data.');
}

main().catch(console.error);
