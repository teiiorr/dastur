import { put } from '@vercel/blob';
import { createHash, timingSafeEqual } from 'node:crypto';

/** Фото ответственного: загружает только админ. Адрес со случайным суффиксом. */

function allowed(token: string): boolean {
  const want = process.env.ADMIN_TOKEN_SHA256 ?? '';
  const got = createHash('sha256').update(token).digest('hex');
  return want.length === 64 && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

export async function PUT(request: Request): Promise<Response> {
  if (!allowed(request.headers.get('x-admin-token') ?? '')) return new Response('Forbidden', { status: 403 });
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!/^[a-z0-9-]{2,40}$/.test(id)) return new Response('Bad id', { status: 400 });
  const type = request.headers.get('content-type') ?? '';
  if (!/^image\/(jpeg|png|webp)$/.test(type)) return new Response('Bad type', { status: 415 });
  const body = await request.arrayBuffer();
  if (body.byteLength === 0 || body.byteLength > 2_000_000) return new Response('Bad size', { status: 413 });
  const blob = await put(`people/${id}.jpg`, body, {
    access: 'public',
    addRandomSuffix: true,
    contentType: type,
    cacheControlMaxAge: 31_536_000,
  });
  return Response.json({ ok: true, url: blob.url }, { headers: { 'cache-control': 'no-store' } });
}

export function GET(): Response {
  return new Response('Method not allowed', { status: 405 });
}
