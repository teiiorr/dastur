import type { Venue } from './types.ts';

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

export function tgHref(entry: { telegram?: string; phone?: string }): string | null {
  if (entry.telegram) return `https://t.me/${entry.telegram.replace(/^@/, '').replace(/^https?:\/\/t\.me\//, '')}`;
  if (entry.phone) return `https://t.me/+${entry.phone.replace(/\D/g, '')}`;
  return null;
}

const query = (v: Venue) => v.query ?? `${v.name} Тошкент`;

export function yandexHref(v: Venue): string {
  if (v.lat != null && v.lng != null) return `https://yandex.uz/maps/?pt=${v.lng},${v.lat}&z=17&l=map`;
  return `https://yandex.uz/maps/?text=${encodeURIComponent(v.address || query(v))}`;
}

export function googleHref(v: Venue): string {
  if (v.lat != null && v.lng != null) return `https://www.google.com/maps/search/?api=1&query=${v.lat},${v.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.address || query(v))}`;
}

export const tgShareHref = (url: string, text: string) =>
  `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/** Системное «Поделиться», иначе — копирование. */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'failed';
    }
  }
  return (await copyText(text)) ? 'copied' : 'failed';
}

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
