import { describe, expect, it } from 'vitest';
import { headSquare } from './photo.ts';

/** Светлый фон, тёмная «голова» с заданной строки (уменьшенный снимок 200×300). */
function portrait(headRow: number | null, sw = 200, sh = 300) {
  const g = new Uint8ClampedArray(sw * sh).fill(230);
  if (headRow != null) for (let y = headRow; y < sh; y++) for (let x = 80; x < 120; x++) g[y * sw + x] = 40;
  return g;
}

describe('headSquare', () => {
  it('оставляет место над головой и не выходит за снимок', () => {
    const r = headSquare(portrait(45), 200, 300, 4672, 7008);
    expect(r).toEqual({ left: 421, top: 323, side: 3831 });
    expect(r.top).toBeLessThan((45 / 300) * 7008);
  });

  it('низкая голова: квадрат прижат к низу, но в пределах снимка', () => {
    const r = headSquare(portrait(170), 200, 300, 4672, 7008);
    expect(r.top + r.side).toBe(7008);
  });

  it('без заметной головы берёт верх снимка', () => {
    expect(headSquare(portrait(null), 200, 300, 4672, 7008).top).toBe(0);
    expect(headSquare(portrait(0, 300, 200), 300, 200, 3000, 2000)).toEqual({ left: 680, top: 0, side: 1640 });
  });
});
