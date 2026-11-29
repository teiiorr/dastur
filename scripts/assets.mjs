/**
 * Готовит картинки из исходников в папке выше (../background, ../*.png):
 * фоны (тёмные и светлые), логотипы без пустых полей, иконки приложения, зерно.
 * Запуск: npm run assets
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const SRC = '..';
const IMG = 'src/assets/img';
const ICONS = 'public/icons';
mkdirSync(IMG, { recursive: true });
mkdirSync(ICONS, { recursive: true });

const DARK_BG = [13, 10, 10];
const LIGHT_BG = [245, 239, 228];
const LIGHT_WAVE = [201, 192, 174];

async function backgrounds(file, name) {
  const { data, info } = await sharp(`${SRC}/background/${file}`)
    .resize({ width: 2560 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  const dark = Buffer.alloc(n * 3);
  const light = Buffer.alloc(n * 3);
  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    for (let c = 0; c < 3; c++) dark[i * 3 + c] = Math.round(DARK_BG[c] + (data[i * 3 + c] * (255 - DARK_BG[c])) / 255);
  }
  const sorted = Float32Array.from(lum).sort();
  const lmax = Math.max(1, sorted[Math.floor(n * 0.995)]);
  for (let i = 0; i < n; i++) {
    const t = Math.min(1, lum[i] / lmax);
    for (let c = 0; c < 3; c++) light[i * 3 + c] = Math.round(LIGHT_BG[c] + (LIGHT_WAVE[c] - LIGHT_BG[c]) * t);
  }
  const raw = { raw: { width: info.width, height: info.height, channels: 3 } };
  for (const [buf, suffix] of [[dark, ''], [light, '-light']]) {
    for (const w of [1280, 2560]) {
      await sharp(buf, raw).resize({ width: w }).webp({ quality: 74, smartSubsample: true }).toFile(`${IMG}/${name}${suffix}-${w}.webp`);
    }
  }
}

async function trimmed(file, width, out) {
  const buf = await sharp(`${SRC}/${file}`).trim({ threshold: 1 }).toBuffer();
  await sharp(buf).resize({ width, withoutEnlargement: true }).png({ compressionLevel: 9, palette: true }).toFile(`${IMG}/${out}`);
  return buf;
}

async function tigerOnly(logoBuf) {
  const { data, info } = await sharp(logoBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let end = info.height;
  for (let y = 0; y < info.height; y++) {
    let any = false;
    for (let x = 0; x < info.width && !any; x++) any = data[(y * info.width + x) * 4 + 3] > 20;
    if (!any && y > info.height * 0.2) { end = y; break; }
  }
  return sharp(logoBuf).extract({ left: 0, top: 0, width: info.width, height: end }).trim({ threshold: 1 }).toBuffer();
}

async function icon(tiger, size, scale, out) {
  const inner = Math.round(size * scale);
  const t = await sharp(tiger).resize({ width: inner, height: inner, fit: 'inside' }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: { r: 13, g: 10, b: 10, alpha: 1 } } })
    .composite([{ input: t, gravity: 'centre' }])
    .png()
    .toFile(out);
}

async function grain() {
  const size = 128;
  const px = Buffer.alloc(size * size);
  for (let i = 0; i < px.length; i++) px[i] = Math.floor(Math.random() * 256);
  await sharp(px, { raw: { width: size, height: size, channels: 1 } }).png().toFile(`${IMG}/grain.png`);
}

await backgrounds('fon.jpg', 'bg1');
await backgrounds('fon 2.jpg', 'bg2');
const uzbekfilm = await trimmed('LOGO ÖZBEKFILM copy.png', 720, 'logo-uzbekfilm.png');
await trimmed('LOGO 1.png', 720, 'logo-bkrm-h-blue.png');
await trimmed('LOGO 2.png', 720, 'logo-bkrm-h-white.png');
await trimmed('logo 3.png', 480, 'logo-bkrm-v-blue.png');
await trimmed('logo 4.png', 480, 'logo-bkrm-v-white.png');
const tiger = await tigerOnly(uzbekfilm);
await sharp(tiger).resize({ width: 256 }).png({ palette: true }).toFile(`${IMG}/tiger.png`);
await icon(tiger, 512, 0.72, `${ICONS}/icon-512.png`);
await icon(tiger, 192, 0.72, `${ICONS}/icon-192.png`);
await icon(tiger, 512, 0.56, `${ICONS}/maskable-512.png`);
await icon(tiger, 180, 0.7, `${ICONS}/apple-touch-icon.png`);
await icon(tiger, 32, 0.86, `${ICONS}/favicon-32.png`);
await grain();
console.log('готово');
