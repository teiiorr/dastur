/**
 * Квадрат под круглое фото: голова и плечи целиком, лицо не обрезается.
 * gray — снимок, уменьшенный до sw×sh, в оттенках серого (0–255).
 * Верх головы — первая строка, где в средней полосе есть пиксели, заметно отличающиеся
 * от фона этой строки (её медианы). Над головой остаётся ~19% высоты квадрата.
 * Ответ — в пикселях исходного снимка W×H.
 */
export function headSquare(gray: ArrayLike<number>, sw: number, sh: number, W: number, H: number) {
  const x0 = Math.round(sw * 0.3);
  const x1 = Math.round(sw * 0.7);
  let row = -1;
  for (let y = 0; y < sh * 0.6 && row < 0; y++) {
    const band: number[] = [];
    for (let x = x0; x < x1; x++) band.push(gray[y * sw + x]);
    band.sort((a, b) => a - b);
    const bg = band[band.length >> 1];
    if (band.filter((v) => Math.abs(v - bg) > 50).length >= 3) row = y;
  }
  const side = Math.round(Math.min(W, H) * 0.82);
  const headTop = row < 0 ? H * 0.08 : (row / sh) * H;
  return {
    left: Math.round((W - side) / 2),
    top: Math.round(Math.max(0, Math.min(H - side, headTop - side * 0.19))),
    side,
  };
}

/**
 * Квадрат по рамке лица (x, y, w, h — как отдаёт Apple Vision, от бровей до подбородка):
 * лицо крупно и целиком, со лбом и линией волос. Не выходит за снимок.
 */
export function faceSquare(f: { x: number; y: number; w: number; h: number }, W: number, H: number, zoom = 1.9) {
  const side = Math.round(Math.min(W, H, Math.max(f.w, f.h) * zoom));
  const cx = f.x + f.w / 2;
  const cy = f.y + f.h * 0.38;
  return {
    left: Math.round(Math.max(0, Math.min(W - side, cx - side / 2))),
    top: Math.round(Math.max(0, Math.min(H - side, cy - side / 2))),
    side,
  };
}

/** Снимок с телефона → квадрат 480×480 по голове, JPEG. */
export async function squarePhoto(file: File, size = 480): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const W = img.naturalWidth;
    const H = img.naturalHeight;
    const sw = 200;
    const sh = Math.max(1, Math.round((H / W) * sw));
    const probe = document.createElement('canvas');
    probe.width = sw;
    probe.height = sh;
    const pctx = probe.getContext('2d', { willReadFrequently: true })!;
    pctx.drawImage(img, 0, 0, sw, sh);
    const px = pctx.getImageData(0, 0, sw, sh).data;
    const gray = new Uint8ClampedArray(sw * sh);
    for (let i = 0; i < gray.length; i++) gray[i] = px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114;
    const { left, top, side } = headSquare(gray, sw, sh, W, H);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, left, top, side, side, 0, 0, size, size);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/jpeg', 0.85));
  } finally {
    URL.revokeObjectURL(url);
  }
}
