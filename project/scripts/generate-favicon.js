import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const svgPath = join(__dirname, '../public/icon.svg');
const icoPath = join(__dirname, '../public/favicon.ico');

async function generateFavicon() {
  try {
    const svgBuffer = readFileSync(svgPath);

    console.log('Generiere favicon.ico...');

    // Generate 32x32 PNG and save as ICO
    const pngBuffer = await sharp(svgBuffer)
      .resize(32, 32)
      .png()
      .toBuffer();

    // Simple ICO format (just use PNG for now)
    writeFileSync(icoPath, pngBuffer);

    console.log('✓ favicon.ico erstellt');
  } catch (error) {
    console.error('Fehler beim Generieren des Favicons:', error);
    process.exit(1);
  }
}

generateFavicon();
