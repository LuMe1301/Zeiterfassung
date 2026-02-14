import sharp from 'sharp';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const svgPath = join(__dirname, '../public/icon.svg');
const publicPath = join(__dirname, '../public');

const sizes = [
  { size: 192, name: 'pwa-192x192.png' },
  { size: 512, name: 'pwa-512x512.png' },
  { size: 180, name: 'apple-touch-icon.png' },
  { size: 32, name: 'favicon-32x32.png' },
  { size: 16, name: 'favicon-16x16.png' }
];

async function generateIcons() {
  try {
    const svgBuffer = readFileSync(svgPath);

    console.log('Generiere PWA Icons...\n');

    for (const { size, name } of sizes) {
      await sharp(svgBuffer)
        .resize(size, size)
        .png()
        .toFile(join(publicPath, name));

      console.log(`✓ ${name} (${size}x${size}px) erstellt`);
    }

    console.log('\n✓ Alle Icons wurden erfolgreich generiert!');
  } catch (error) {
    console.error('Fehler beim Generieren der Icons:', error);
    process.exit(1);
  }
}

generateIcons();
