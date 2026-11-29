/**
 * Фото людей из папки по фамилии в имени файла: gaybullayev.jpg → Т. Ғайбуллаев.
 * Квадрат режется по голове (как в приложении), файл уходит в Vercel Blob,
 * адрес пишется в зашифрованные правки: у всех фото появится само, без деплоя.
 *
 *   node --env-file=.env.local scripts/photos.ts ../portraits                     план
 *   node --env-file=.env.local scripts/photos.ts ../portraits --preview=out.png   круги для проверки
 *   node --env-file=.env.local scripts/photos.ts ../portraits --go                загрузить
 * У кого фото уже есть, тех пропускает; --replace — загрузить заново.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import sharp from 'sharp';
import { del, put } from '@vercel/blob';
import { OVERRIDES_URL } from '../src/config.ts';
import { faceSquare, headSquare } from '../src/lib/photo.ts';
import { openJson, sealJson } from '../src/lib/vault.ts';
import type { Overrides, Person } from '../src/lib/types.ts';

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--')) ?? '../portraits';
const go = args.includes('--go');
/** Без флага у кого фото уже есть — пропускаем. */
const replace = args.includes('--replace');
/** Во сколько раз квадрат больше рамки лица: меньше — крупнее лицо. */
const zoom = Number(args.find((a) => a.startsWith('--zoom='))?.slice('--zoom='.length) ?? 1.9);
const preview = args.find((a) => a.startsWith('--preview='))?.slice('--preview='.length);

/** gaybullayev ≈ gaybullaev, salixov ≈ salihov, akhmedov ≈ ahmedov, uzoqov ≈ uzokov. */
const norm = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '')
    .replace(/([aeiou])y(?=[aeiou])/g, '$1').replace(/q/g, 'k').replace(/x/g, 'h').replace(/kh/g, 'h');
/** Запасной вариант: о и а не различаем (узоқов ≈ uzakov). */
const loose = (s: string) => norm(s).replace(/o/g, 'a');

const people = (JSON.parse(readFileSync('data-src/program.json', 'utf8')) as { people: Person[] }).people;

/** i_akhmedov и akhmedov_i → И. Аҳмедов (ahmedov-i); точное совпадение важнее похожего. */
function match(stem: string): { m: Person[]; fuzzy: boolean } {
  const parts = stem.split(/[\s_.-]+/).filter(Boolean);
  const variants = [parts.join(''), [...parts].reverse().join('')];
  const tiers: [(p: Person) => string, (s: string) => string][] = [
    [(p) => p.id, norm],
    [(p) => p.id.split('-')[0], norm],
    [(p) => p.id, loose],
    [(p) => p.id.split('-')[0], loose],
  ];
  for (const [i, [key, f]] of tiers.entries()) {
    const m = people.filter((p) => variants.some((v) => f(key(p)) === f(v)));
    if (m.length) return { m, fuzzy: i >= 2 };
  }
  return { m: [], fuzzy: false };
}

type Face = { x: number; y: number; w: number; h: number; W: number; H: number };

/** Лица через Apple Vision (scripts/faces.swift, только macOS); самое крупное на снимке. */
function detectFaces(paths: string[]): Map<string, Face> {
  const found = new Map<string, Face>();
  if (!paths.length) return found;
  try {
    const out = execFileSync('swift', ['scripts/faces.swift', ...paths], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    for (const line of out.trim().split('\n')) {
      const r = JSON.parse(line) as { file: string; w: number; h: number; faces: number[][] };
      const [x, y, w, h] = r.faces.sort((a, b) => b[2] * b[3] - a[2] * a[3])[0] ?? [];
      if (w) found.set(r.file, { x, y, w, h, W: r.w, H: r.h });
    }
  } catch {
    console.log('Apple Vision недоступен — режу по верху головы.');
  }
  return found;
}

async function crop(path: string, size: number, face?: Face): Promise<Buffer> {
  const buf = await sharp(path).rotate().toBuffer();
  const { width: W = 0, height: H = 0 } = await sharp(buf).metadata();
  let box;
  if (face) {
    const k = W / face.W;
    box = faceSquare({ x: face.x * k, y: face.y * k, w: face.w * k, h: face.h * k }, W, H, zoom);
  } else {
    const sw = 200;
    const sh = Math.max(1, Math.round((H / W) * sw));
    const gray = await sharp(buf).resize(sw, sh, { fit: 'fill' }).removeAlpha().greyscale().raw().toBuffer();
    box = headSquare(gray, sw, sh, W, H);
  }
  const { left, top, side } = box;
  return sharp(buf).extract({ left, top, width: side, height: side }).resize(size, size)
    .flatten({ background: '#ffffff' }).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
}

const raw = new Uint8Array(Buffer.from(readFileSync('data-src/vault-key.txt', 'utf8').trim(), 'base64'));

async function overrides(): Promise<Overrides> {
  const res = await fetch(`${OVERRIDES_URL}?t=${Date.now()}`, { cache: 'no-store' });
  if (res.status === 404) return { rev: 0, at: 0, patch: {}, added: [] };
  if (!res.ok) throw new Error(`overrides.json: ${res.status}`);
  return openJson<Overrides>(raw, await res.json());
}

const before = (await overrides()).photos ?? {};
const files = readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort((a, b) => a.localeCompare(b));
const found: { file: string; p: Person }[] = [];
for (const file of files) {
  const { m, fuzzy } = match(parse(file).name);
  if (m.length === 1) {
    const has = !!before[m[0].id] && !replace;
    if (found.some((f) => f.p.id === m[0].id)) {
      console.log(`? ${file}: для ${m[0].name} уже есть другой файл, пропускаю`);
      continue;
    }
    if (!has) found.push({ file, p: m[0] });
    console.log(`${has ? '=' : '+'} ${file} → ${m[0].name}${fuzzy ? ' (похоже по написанию)' : ''}${has ? ', фото уже есть' : ''}`);
  } else if (m.length > 1) {
    console.log(`? ${file}: несколько человек (${m.map((p) => p.id).join(', ')}), переименуйте файл`);
  } else {
    console.log(`? ${file}: такого человека в программе нет`);
  }
}

const missing = people.filter((p) => !before[p.id] && !found.some((f) => f.p.id === p.id));
console.log(`\nБез фото (${missing.length}): ${missing.map((p) => p.name).join(', ') || '—'}`);

const faces = detectFaces(found.map(({ file }) => join(dir, file)));
const cropOf = (file: string, size: number) => crop(join(dir, file), size, faces.get(join(dir, file)));
for (const { file } of found) if (!faces.has(join(dir, file))) console.log(`! ${file}: лицо не найдено, режу по верху головы`);

if (preview) {
  const mask = Buffer.from('<svg width="200" height="200"><circle cx="100" cy="100" r="100"/></svg>');
  const tiles = await Promise.all(
    found.map(async ({ file }) => sharp(await cropOf(file, 200)).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer()),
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
    const blob = await put(`people/${p.id}.jpg`, await cropOf(file, 480), {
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
  // Старые варианты заменённых фото больше нигде не указаны — убираем из хранилища.
  const old = Object.keys(urls).map((id) => cur.photos?.[id]).filter((u): u is string => !!u && !Object.values(urls).includes(u));
  if (old.length) {
    await del(old);
    console.log(`Убрано старых: ${old.length}`);
  }
}
