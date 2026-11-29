/**
 * Код входа в профиль: первые буквы имени и фамилии и «*».
 * «Ф. Усманов» → «ФУ*». Принимаем и кириллицу, и латиницу:
 * «ФУ*», «фу*», «FU*» дают один и тот же канонический код.
 */

const CYR: Record<string, string> = {
  А: 'A', Б: 'B', В: 'V', Г: 'G', Ғ: 'G', Д: 'D', Е: 'E', Ё: 'Y', Ж: 'J', З: 'Z',
  И: 'I', Й: 'Y', К: 'K', Қ: 'K', Л: 'L', М: 'M', Н: 'N', О: 'O', Ў: 'O', П: 'P',
  Р: 'R', С: 'S', Т: 'T', У: 'U', Ф: 'F', Х: 'H', Ҳ: 'H', Ц: 'S', Ч: 'C', Ш: 'S',
  Щ: 'S', Ъ: '', Ы: 'I', Ь: '', Э: 'E', Ю: 'Y', Я: 'Y',
};

const DIGRAPHS: Record<string, string> = { SH: 'S', CH: 'C', ZH: 'J', KH: 'H', YO: 'Y', YU: 'Y', YA: 'Y' };

/** «Ф. Усманов» → «ФУ». */
export function initials(name: string): string {
  const words = name.replace(/\./g, ' ').split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/** Код, который человек вводит: «ФУ*». */
export const codeFor = (name: string) => `${initials(name)}*`;

/** Канонический вид кода — из него выводится ключ. */
export function canonical(input: string): string {
  let s = input.normalize('NFC').toUpperCase().replace(/[\s.'ʼʻ‘’`´-]/g, '');
  s = [...s].map((ch) => CYR[ch] ?? ch).join('');
  s = s.replace(/SH|CH|ZH|KH|YO|YU|YA/g, (m) => DIGRAPHS[m]);
  return s.replace(/X/g, 'H').replace(/Q/g, 'K');
}
