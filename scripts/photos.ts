/**
 * Фото людей из папки по фамилии в имени файла: gaybullayev.jpg → Т. Ғайбуллаев.
 * Квадрат режется по голове (как в приложении), файл уходит в Vercel Blob,
 * адрес пишется в зашифрованные правки: у всех фото появится само, без деплоя.
 *
 *   node --env-file=.env.local scripts/photos.ts ../portraits                     план
 *   node --env-file=.env.local scripts/photos.ts ../portraits --preview=out.png   круги для проверки
 *   node --env-file=.env.local scripts/photos.ts ../portraits --go                загрузить
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import sharp from 'sharp';
import { put } from '@vercel/blob';
import { OVERRIDES_URL } from '../src/config.ts';
import { headSquare } from '../src/lib/photo.ts';
import { openJson, sealJson } from '../src/lib/vault.ts';
import type { Overrides, Person } from '../src/lib/types.ts';

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--')) ?? '../portraits';
const go = args.includes('--go');
const preview = args.find((a) => a.startsWith('--preview='))?.slice('--preview='.length);

/** gaybullayev ≈ gaybullaev, salixov ≈ salihov, uzoqov ≈ uzokov. */
const norm = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '')
    .replace(/([aeiou])y(?=[aeiou])/g, '$1').replace(/q/g, 'k').replace(/x/g, 'h');

const people = (JSON.parse(readFileSync('data-src/program.json', 'utf8')) as { people: Person[] }).people;

function match(stem: string): Person[] {
  const s = norm(stem);
  const exact = people.filter((p) => norm(p.id) === s);
  return exact.length ? exact : people.filter((p) => norm(p.id.split('-')[0]) === s);
}

async function crop(path: string, size: number): Promise<Buffer> {
  const buf = await sharp(path).rotate().toBuffer();
  const { width: W = 0, height: H = 0 } = await sharp(buf).metadata();
  const sw = 200;
  const sh = Math.max(1, Math.round((H / W) * sw));
  const gray = await sharp(buf).resize(sw, sh, { fit: 'fill' }).removeAlpha().greyscale().raw().toBuffer();
  const { left, top, side } = headSquare(gray, sw, sh, W, H);
  return sharp(buf).extract({ left, top, width: side, height: side }).resize(size, size).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
}

const raw = new Uint8Array(Buffer.from(readFileSync('data-src/vault-key.txt', 'utf8').trim(), 'base64'));

async function overrides(): Promise<Overrides> {
  const res = await fetch(`${OVERRIDES_URL}?t=${Date.now()}`, { cache: 'no-store' });
  if (res.status === 404) return { rev: 0, at: 0, patch: {}, added: [] };
  if (!res.ok) throw new Error(`overrides.json: ${res.status}`);
  return openJson<Overrides>(raw, await res.json());
}

const files = readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
const found: { file: string; p: Person }[] = [];
for (const file of files) {
  const m = match(parse(file).name);
  if (m.length === 1) {
    found.push({ file, p: m[0] });
    console.log(`  ${file} → ${m[0].name}`);
  } else if (m.length > 1) {
    console.log(`? ${file}: несколько человек (${m.map((p) => p.id).join(', ')}), переименуйте файл`);
  } else {
    console.log(`? ${file}: такого человека в программе нет`);
  }
}

const before = (await overrides()).photos ?? {};
const missing = people.filter((p) => !before[p.id] && !found.some((f) => f.p.id === p.id));
console.log(`\nБез фото (${missing.length}): ${missing.map((p) => p.name).join(', ') || '—'}`);

if (preview) {
  const mask = Buffer.from('<svg width="200" height="200"><circle cx="100" cy="100" r="100"/></svg>');
  const tiles = await Promise.all(
    found.map(async ({ file }) => sharp(await crop(join(dir, file), 200)).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer()),
  );
  const cols = Math.min(5, tiles.length || 1);
  await sharp({ create: { width: cols * 210, height: Math.ceil(tiles.length / cols) * 210 || 210, channels: 4, background: '#f4f2ed' } })
    .composite(tiles.map((input, i) => ({ input, left: (i % cols) * 210, top: Math.floor(i / cols) * 210 })))
    .png()
    .toFile(preview);
  console.log(`Круги: ${preview}`);
}

if (go && found.length) {
  const urls: Record<string, string> = {};
  for (const { file, p } of found) {
    const blob = await put(`people/${p.id}.jpg`, await crop(join(dir, file), 480), {
      access: 'public', addRandomSuffix: true, contentType: 'image/jpeg', cacheControlMaxAge: 31_536_000,
    });
    urls[p.id] = blob.url;
    console.log(`↑ ${p.name}`);
  }
  const cur = await overrides();
  const next: Overrides = { ...cur, photos: { ...(cur.photos ?? {}), ...urls }, rev: cur.rev + 1, at: Date.now() };
  await put('overrides.json', JSON.stringify(await sealJson(raw, next)), {
    access: 'public', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60, contentType: 'application/json',
  });
  console.log(`Готово: ${Object.keys(urls).length} фото, правки rev ${next.rev}`);
}
