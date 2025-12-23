import sharp from 'sharp';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const imgsDir = join(__dirname, '..', 'com.claude.usage-monitor.sdPlugin', 'imgs');

const icons = [
  { svg: 'plugin-icon.svg', png: 'plugin-icon.png', size: 256 },
  { svg: 'plugin-icon@2x.svg', png: 'plugin-icon@2x.png', size: 512 },
  { svg: 'action-icon.svg', png: 'action-icon.png', size: 72 },
  { svg: 'action-icon@2x.svg', png: 'action-icon@2x.png', size: 144 },
];

async function convertIcons() {
  console.log('Converting SVG icons to PNG...');

  for (const icon of icons) {
    const svgPath = join(imgsDir, icon.svg);
    const pngPath = join(imgsDir, icon.png);

    try {
      const svgBuffer = readFileSync(svgPath);

      await sharp(svgBuffer)
        .resize(icon.size, icon.size)
        .png()
        .toFile(pngPath);

      console.log(`✓ Created ${icon.png} (${icon.size}x${icon.size})`);
    } catch (error) {
      console.error(`✗ Failed to convert ${icon.svg}:`, error.message);
    }
  }

  console.log('Done!');
}

convertIcons();
