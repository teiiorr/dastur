import { put } from '@vercel/blob';
import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Правки админа (время, новые пункты). Сервер хранит только зашифрованный текст:
 * ключ данных есть лишь у тех, кто вошёл в приложение. Запись — только с токеном пароля админа.
 */

function allowed(token: string): boolean {
  const want = process.env.ADMIN_TOKEN_SHA256 ?? '';
  const got = createHash('sha256').update(token).digest('hex');
  return want.length === 64 && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

export async function PUT(request: Request): Promise<Response> {
  if (!allowed(request.headers.get('x-admin-token') ?? '')) return new Response('Forbidden', { status: 403 });
  const body = await request.text();
  if (body.length > 300_000) return new Response('Too large', { status: 413 });
  try {
    const j = JSON.parse(body) as { iv?: unknown; ct?: unknown };
    if (typeof j.iv !== 'string' || typeof j.ct !== 'string') throw new Error('shape');
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  const blob = await put('overrides.json', body, {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
    contentType: 'application/json',
  });
  return Response.json({ ok: true, url: blob.url }, { headers: { 'cache-control': 'no-store' } });
}

export function GET(): Response {
  return new Response('Method not allowed', { status: 405 });
}
