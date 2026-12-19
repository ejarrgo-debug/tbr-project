/**
 * Generates favicons, the social avatar and the Open Graph image from the
 * official TBR logo files in public/brand. Run with: npm run brand
 */
import sharp from 'sharp';
import { colors as c } from '../src/lib/brand.ts';

const pub = (p: string) => new URL(`../public/${p}`, import.meta.url).pathname;
const crest = pub('brand/tbr-crest.png');
const logo = pub('brand/tbr-logo.png');
const full = pub('brand/tbr-logo-full.png');

async function onBlack(input: string, size: number, inner: number, out: string, radius = 0) {
  const mark = await sharp(input).resize({ width: inner, height: inner, fit: 'inside' }).toBuffer();
  const bg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><defs><radialGradient id="g" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#1b1b20"/><stop offset="1" stop-color="${c.obsidian}"/></radialGradient></defs><rect width="${size}" height="${size}" rx="${radius}" fill="url(#g)"/></svg>`,
  );
  await sharp(bg).composite([{ input: mark, gravity: 'centre' }]).png().toFile(out);
}

await onBlack(logo, 512, 440, pub('icon-512.png'), 96);
await onBlack(logo, 192, 166, pub('icon-192.png'), 36);
await onBlack(logo, 180, 156, pub('apple-touch-icon.png'), 0);
await onBlack(crest, 48, 44, pub('favicon-48.png'), 8);
await onBlack(crest, 32, 30, pub('favicon-32.png'), 6);
await onBlack(full, 1080, 900, pub('brand/tbr-avatar-1080.png'));

// Open Graph 1200x630
const ogLogo = await sharp(full).resize({ height: 470 }).toBuffer();
const ogBg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<defs>
 <radialGradient id="g" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#26262c"/><stop offset=".55" stop-color="#0b0b0d"/><stop offset="1" stop-color="${c.obsidian}"/></radialGradient>
 <linearGradient id="s" x1="0" x2="1"><stop offset="0" stop-color="${c.red}" stop-opacity="0"/><stop offset=".5" stop-color="${c.red}"/><stop offset="1" stop-color="${c.red}" stop-opacity="0"/></linearGradient>
</defs>
<rect width="1200" height="630" fill="url(#g)"/>
<rect x="0" y="600" width="1200" height="3" fill="url(#s)"/>
</svg>`);
await sharp(ogBg).composite([{ input: ogLogo, gravity: 'centre' }]).png().toFile(pub('og-default.png'));

console.log('Brand assets generated.');
