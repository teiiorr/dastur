import type { GuestId, Kind, Lane, Role } from './types.ts';
import { parts, split } from './time.ts';

export type Lang = 'uz' | 'ru';

const uz = {
  tabNow: 'Ҳозир', tabMe: 'Мен', tabProgram: 'Дастур', tabContacts: 'Алоқа', tabInfo: 'Маълумот', tabShtab: 'Штаб',
  whoAreYou: 'Сиз кимсиз?', search: 'Фамилия бўйича қидириш', code: 'Код', enter: 'Кириш', wrongCode: 'Код нотўғри',
  back: 'Орқага', checking: 'Текширилмоқда', changePerson: 'Бошқа одам', staffMode: 'Штаб режими',
  now: 'Ҳозир', next: 'Кейинги', until: 'Вазифагача', untilEnd: 'Тугашига', task: 'Вазифа', time: 'Вақт', date: 'Сана',
  guest: 'Меҳмон', place: 'Жой', role: 'Рол', together: 'Бирга', from: 'Кимдан', to: 'Кимга', masul: 'Масъул',
  withLabel: 'Иштирок этади', note: 'Изоҳ', text: 'ПДФ матни', status: 'Ҳолат', where: 'Қаерда', progress: 'Жараён',
  yourTaskNow: 'Ҳозир сизнинг вазифангиз', noMoreToday: 'Бугун бошқа вазифа йўқ', allDone: 'Вазифаларингиз якунланди. Раҳмат!',
  free: 'Бўш вақт', departed: 'Учиб кетди', notArrived: 'Ҳали етиб келмаган', live: 'Давом этмоқда', done: 'Тугади',
  endsAt: 'тугайди', approx: 'тахминан', parallel: 'Параллел', cancelled: 'Бекор қилинди', changed: 'Ўзгарди',
  today: 'Бугун', upcoming: 'Кейинги кунлар', past: 'Ўтган', next2h: 'Кейинги 2 соат', nothing2h: 'Яқин 2 соатда вазифа йўқ',
  dayDone: 'бажарилди', dayEnd: 'Кун якуни', visitEnded: 'Ташриф якунланди. Раҳмат!',
  programUpdated: 'Дастур янгиланди', changes: 'Ўзгаришлар', noChanges: 'Ўзгаришлар йўқ', added: 'Қўшилди', removed: 'Олиб ташланди',
  all: 'Ҳаммаси', onlyMine: 'Фақат меники', list: 'Рўйхат', table: 'Жадвал', participant: 'Иштирокчи', event: 'Тадбир',
  noEvents: 'Бу кунда пункт йўқ', shareDay: 'Бугунги дастурни улашиш', share: 'Улашиш', addCalendar: 'Календарга қўшиш',
  call: 'Қўнғироқ қилиш', telegram: 'Telegram', copy: 'Нусха олиш', copied: 'Нусха олинди', shared: 'Юборилди',
  map: 'Харитада', yandex: 'Яндекс Карты', google: 'Google Maps', phoneTbd: 'Телефон аниқланмоқда', tbd: 'аниқланмоқда',
  guests: 'Меҳмонлар', flights: 'Рейслар', places: 'Жойлар', organizers: 'Ташкилотчилар', transport: 'Транспорт',
  hotel: 'Меҳмонхона', drivers: 'Ҳайдовчилар', arrival: 'Келиш', departure: 'Кетиш', flight: 'Рейс', car: 'Машина',
  plate: 'Давлат рақами', companion: 'Ҳамроҳ', pickup: 'Меҳмонхонадан чиқиш', nextHere: 'Кейинги пункт',
  people: 'Масъуллар', shtabContact: 'Штаб', tasksOf: 'Вазифалари', onDutyNow: 'Ҳозир навбатда', nobodyOnDuty: 'Ҳозир ҳеч ким вазифада эмас',
  problems: 'Муаммолар', questions: 'Очиқ саволлар', links: 'Шахсий ҳаволалар', sendTg: "Telegram'га юбориш", commonLink: 'Умумий ҳавола',
  testTime: 'Синов вақти', exitTest: 'Чиқиш', themeLight: 'Ёруғ мавзу', themeDark: 'Қоронғи мавзу', language: 'Тил',
  menu: 'Меню', close: 'Ёпиш', dataVersion: 'Маълумотлар', offline: 'Интернет йўқ, охирги маълумот кўрсатилмоқда',
  loading: 'Юкланмоқда', loadError: 'Маълумотни юклаб бўлмади', retry: 'Қайта уриниш',
  conflict: 'Бир вақтда икки жойда', gap: 'Йўлга вақт йўқ', noDuty: 'Масъул йўқ', noPhone: 'Телефон йўқ',
  noDrivers: 'Ҳайдовчилар маълумоти йўқ', noAddress: 'Манзил йўқ', pastProblem: 'ўтган', codeLabel: 'Код',
  dayN: (n: number) => `${n}-кун`,
  doneOf: (d: number, n: number) => `${d} / ${n}`,
  changesN: (n: number) => `${n} та ўзгариш`,
  tasksN: (n: number) => `${n} та вазифа`,
  untilT: (t: string) => `${t} гача`,
  yourTask: 'Сизнинг вазифангиз', startsIn: 'Бошланишига', endsIn: 'Тугашига', mine: 'Меники',
  startLabel: 'Бошланиши', endLabel: 'Тугаши',
  todayProgram: 'Бугунги дастур', guestsNow: 'Меҳмонлар ҳозир', admin: 'Админ', password: 'Парол',
  edit: 'Таҳрирлаш', addEvent: 'Пункт қўшиш', save: 'Сақлаш', saved: 'Сақланди', saveError: 'Сақлаб бўлмади',
  shift: 'Вақтни суриш', andFollowing: 'Шу меҳмоннинг кейинги пунктлари ҳам', cancelEvent: 'Бекор қилиш',
  restoreEvent: 'Тиклаш', deleteEvent: 'Ўчириш', fTitle: 'Номи', fStart: 'Бошланиши', fEnd: 'Тугаши',
  fKind: 'Тури', fDate: 'Кун', fNote: 'Изоҳ', fCritical: 'Муҳим пункт', none: '—', saving: 'Сақланмоқда',
  newEvent: 'Янги пункт', adminMode: 'Админ режими', allDays: 'Барча кунлар',
  dayOf: (n: number, total: number) => `${total} кундан ${n}-куни`,
  pastN: (n: number) => `Ўтган пунктлар: ${n}`,
  show: 'Кўрсатиш', hide: 'Яшириш', tapYourName: 'Исмингизни босинг', enterCode: 'Кодингизни киритинг',
  codeHint: 'Кодни штабдан сўранг', nothingToday: 'Бугун пункт йўқ', nextEvent: 'Кейинги пункт',
  openMap: 'Харитани очиш', more: 'Батафсил', inShort: (x: string) => `${x}дан кейин`, nowLive: 'Ҳозир',
  tabMine: 'Менинг вазифаларим', tabMineShort: 'Вазифаларим', uploadPhoto: 'Расм юклаш', changePhoto: 'Расмни алмаштириш', photos: 'Расмлар',
  tomorrow: 'Эртага', doneN: (n: number) => `Бажарилди: ${n}`, noTasks: 'Сизга вазифа бириктирилмаган',
  uploading: 'Юкланмоқда', photoHint: 'Ҳар бир масъулга расм қўйинг: исмни босинг', calendarHint: 'Ҳар бир вазифадан 30 ва 10 дақиқа олдин эслатади',
};

type Dict = { [K in keyof typeof uz]: (typeof uz)[K] extends (...a: never[]) => string ? (...a: never[]) => string : string };

const ru: Dict = {
  tabNow: 'Сейчас', tabMe: 'Мои', tabProgram: 'Программа', tabContacts: 'Контакты', tabInfo: 'Инфо', tabShtab: 'Штаб',
  whoAreYou: 'Кто вы?', search: 'Поиск по фамилии', code: 'Код', enter: 'Войти', wrongCode: 'Неверный код',
  back: 'Назад', checking: 'Проверка', changePerson: 'Другой человек', staffMode: 'Режим штаба',
  now: 'Сейчас', next: 'Далее', until: 'До задачи', untilEnd: 'До конца', task: 'Задача', time: 'Время', date: 'Дата',
  guest: 'Гость', place: 'Место', role: 'Роль', together: 'Вместе', from: 'От кого', to: 'Кому', masul: 'Ответственные',
  withLabel: 'Участвует', note: 'Заметка', text: 'Текст PDF', status: 'Статус', where: 'Где', progress: 'Ход',
  yourTaskNow: 'Сейчас ваша задача', noMoreToday: 'Сегодня задач больше нет', allDone: 'Ваши задачи завершены. Спасибо!',
  free: 'Свободное время', departed: 'Улетел', notArrived: 'Ещё не прилетел', live: 'Идёт', done: 'Завершено',
  endsAt: 'конец', approx: 'предположительно', parallel: 'Параллельно', cancelled: 'Отменено', changed: 'Изменено',
  today: 'Сегодня', upcoming: 'Следующие дни', past: 'Прошедшие', next2h: 'Ближайшие 2 часа', nothing2h: 'В ближайшие 2 часа задач нет',
  dayDone: 'выполнено', dayEnd: 'Конец дня', visitEnded: 'Визит завершён. Спасибо!',
  programUpdated: 'Программа обновлена', changes: 'Изменения', noChanges: 'Изменений нет', added: 'Добавлено', removed: 'Удалено',
  all: 'Все', onlyMine: 'Только мои', list: 'Список', table: 'Таблица', participant: 'Участник', event: 'Мероприятие',
  noEvents: 'В этот день пунктов нет', shareDay: 'Поделиться программой дня', share: 'Поделиться', addCalendar: 'В календарь',
  call: 'Позвонить', telegram: 'Telegram', copy: 'Копировать', copied: 'Скопировано', shared: 'Отправлено',
  map: 'На карте', yandex: 'Яндекс Карты', google: 'Google Maps', phoneTbd: 'Телефон уточняется', tbd: 'уточняется',
  guests: 'Гости', flights: 'Рейсы', places: 'Места', organizers: 'Организаторы', transport: 'Транспорт',
  hotel: 'Отель', drivers: 'Водители', arrival: 'Прилёт', departure: 'Вылет', flight: 'Рейс', car: 'Машина',
  plate: 'Госномер', companion: 'Спутник', pickup: 'Выезд из отеля', nextHere: 'Ближайший пункт',
  people: 'Ответственные', shtabContact: 'Штаб', tasksOf: 'Задачи', onDutyNow: 'Сейчас на задаче', nobodyOnDuty: 'Сейчас никто не на задаче',
  problems: 'Проблемы', questions: 'Открытые вопросы', links: 'Персональные ссылки', sendTg: 'Отправить в Telegram', commonLink: 'Общая ссылка',
  testTime: 'Тестовое время', exitTest: 'Выйти', themeLight: 'Светлая тема', themeDark: 'Тёмная тема', language: 'Язык',
  menu: 'Меню', close: 'Закрыть', dataVersion: 'Данные', offline: 'Нет интернета, показаны последние данные',
  loading: 'Загрузка', loadError: 'Не удалось загрузить данные', retry: 'Повторить',
  conflict: 'Одновременно в двух местах', gap: 'Нет времени на дорогу', noDuty: 'Нет ответственного', noPhone: 'Нет телефона',
  noDrivers: 'Нет данных водителей', noAddress: 'Нет адреса', pastProblem: 'прошло', codeLabel: 'Код',
  dayN: (n: number) => `День ${n}`,
  doneOf: (d: number, n: number) => `${d} / ${n}`,
  changesN: (n: number) => `${n} изм.`,
  tasksN: (n: number) => `${n} задач`,
  untilT: (t: string) => `до ${t}`,
  yourTask: 'Ваша задача', startsIn: 'До начала', endsIn: 'До конца', mine: 'Мои',
  startLabel: 'Начало', endLabel: 'Конец',
  todayProgram: 'Программа на сегодня', guestsNow: 'Гости сейчас', admin: 'Админ', password: 'Пароль',
  edit: 'Изменить', addEvent: 'Добавить пункт', save: 'Сохранить', saved: 'Сохранено', saveError: 'Не удалось сохранить',
  shift: 'Сдвинуть время', andFollowing: 'И следующие пункты этого гостя', cancelEvent: 'Отменить пункт',
  restoreEvent: 'Вернуть', deleteEvent: 'Удалить', fTitle: 'Название', fStart: 'Начало', fEnd: 'Конец',
  fKind: 'Тип', fDate: 'День', fNote: 'Заметка', fCritical: 'Важный пункт', none: '—', saving: 'Сохранение',
  newEvent: 'Новый пункт', adminMode: 'Режим админа', allDays: 'Все дни',
  dayOf: (n: number, total: number) => `День ${n} из ${total}`,
  pastN: (n: number) => `Прошло пунктов: ${n}`,
  show: 'Показать', hide: 'Скрыть', tapYourName: 'Нажмите на своё имя', enterCode: 'Введите ваш код',
  codeHint: 'Код можно узнать в штабе', nothingToday: 'Сегодня пунктов нет', nextEvent: 'Следующий пункт',
  openMap: 'Открыть карту', more: 'Подробнее', inShort: (x: string) => `через ${x}`, nowLive: 'Сейчас',
  tabMine: 'Мои задачи', tabMineShort: 'Мои задачи', uploadPhoto: 'Загрузить фото', changePhoto: 'Заменить фото', photos: 'Фото',
  tomorrow: 'Завтра', doneN: (n: number) => `Выполнено: ${n}`, noTasks: 'У вас нет задач',
  uploading: 'Загрузка', photoHint: 'Поставьте фото каждому ответственному: нажмите на имя', calendarHint: 'Напомнит за 30 и 10 минут до каждой задачи',
};

export const STRINGS: Record<Lang, typeof uz> = { uz, ru: ru as typeof uz };

const MONTHS: Record<Lang, string[]> = {
  uz: ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};
const WEEKDAYS: Record<Lang, string[]> = {
  uz: ['якшанба', 'душанба', 'сешанба', 'чоршанба', 'пайшанба', 'жума', 'шанба'],
  ru: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
};
const WD_SHORT: Record<Lang, string[]> = {
  uz: ['Я', 'Д', 'С', 'Ч', 'П', 'Ж', 'Ш'],
  ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
};

/** «30 ноябрь, душанба». */
export function fmtDay(ms: number, lang: Lang): string {
  const p = parts(ms);
  return `${p.d} ${MONTHS[lang][p.mo]}, ${WEEKDAYS[lang][p.wd]}`;
}
export function fmtDate(ms: number, lang: Lang): string {
  const p = parts(ms);
  return `${p.d} ${MONTHS[lang][p.mo]}`;
}
export const wdShort = (ms: number, lang: Lang) => WD_SHORT[lang][parts(ms).wd];

/** «15 дақиқадан кейин» / «через 15 мин». */
export function relIn(ms: number, lang: Lang): string {
  const { d, h, m } = split(ms);
  if (ms < 60_000) return lang === 'uz' ? 'ҳозир бошланади' : 'сейчас начнётся';
  if (lang === 'uz') {
    if (d > 0) return `${d} кун ${h} соатдан кейин`;
    if (h > 0) return m > 0 ? `${h} соат ${m} дақиқадан кейин` : `${h} соатдан кейин`;
    return `${m} дақиқадан кейин`;
  }
  if (d > 0) return `через ${d} д ${h} ч`;
  if (h > 0) return m > 0 ? `через ${h} ч ${m} мин` : `через ${h} ч`;
  return `через ${m} мин`;
}

/** «12 дақиқа қолди» / «осталось 12 мин». */
export function relLeft(ms: number, lang: Lang): string {
  const { d, h, m } = split(ms);
  if (ms < 60_000) return lang === 'uz' ? '1 дақиқадан кам қолди' : 'меньше минуты';
  if (lang === 'uz') {
    if (d > 0) return `${d} кун ${h} соат қолди`;
    if (h > 0) return m > 0 ? `${h} соат ${m} дақиқа қолди` : `${h} соат қолди`;
    return `${m} дақиқа қолди`;
  }
  if (d > 0) return `осталось ${d} д ${h} ч`;
  if (h > 0) return m > 0 ? `осталось ${h} ч ${m} мин` : `осталось ${h} ч`;
  return `осталось ${m} мин`;
}

/** Отсчёт больше суток: «1 кун 3 соат». */
export function daysText(ms: number, lang: Lang): string {
  const { d, h } = split(ms);
  return lang === 'uz' ? `${d} кун ${h} соат` : `${d} д ${h} ч`;
}

export const GUEST_SHORT: Record<Lang, Record<Lane | 'both', string>> = {
  uz: { rob: 'Роб', walter: 'Уолтер', pietro: 'Пьетро', staff: 'Штаб', both: 'Иккала' },
  ru: { rob: 'Роб', walter: 'Уолтер', pietro: 'Пьетро', staff: 'Штаб', both: 'Оба' },
};
export const BOTH: Record<Lang, string> = { uz: 'Иккала меҳмон', ru: 'Оба гостя' };
export const STAFF_NAME: Record<Lang, string> = { uz: 'Штаб', ru: 'Штаб' };

export const ROLE: Record<Lang, Record<Role, string>> = {
  uz: { masul: 'масъул', kutib_oluvchi: 'кутиб олувчи', moderator: 'модератор' },
  ru: { masul: 'ответственный', kutib_oluvchi: 'встречающий', moderator: 'модератор' },
};

export const KIND: Record<Lang, Record<Kind, string>> = {
  uz: {
    airport: 'Кутиб олиш', departure: 'Кузатиш', hotel: 'Жойлашиш', rest: 'Ҳордиқ', breakfast: 'Нонушта', meal: 'Овқат',
    transfer: 'Йўлда', meeting: 'Муҳокама', press: 'Матбуот', qa: 'Савол-жавоб', break: 'Танаффус', film: 'Фильм тақдимоти',
    music: 'Композитор тақдимоти', project: 'Лойиҳа тақдимоти', masterclass: 'Маҳорат дарси', closing: 'Якун ва совғалар',
    roundtable: 'Давра суҳбати', visit: 'Танишув', prep: 'Тайёргарлик', vip: 'Асосий меҳмон', excursion: 'Саёҳат',
    citytour: 'Шаҳар бўйлаб', screening: 'Намойиш', signing: 'Имзолаш',
  },
  ru: {
    airport: 'Встреча', departure: 'Проводы', hotel: 'Заселение', rest: 'Отдых', breakfast: 'Завтрак', meal: 'Еда',
    transfer: 'Переезд', meeting: 'Переговоры', press: 'Пресса', qa: 'Вопросы СМИ', break: 'Перерыв', film: 'Презентация фильма',
    music: 'Презентация композитора', project: 'Презентация проекта', masterclass: 'Мастер-класс', closing: 'Итоги и подарки',
    roundtable: 'Круглый стол', visit: 'Знакомство', prep: 'Подготовка', vip: 'Главный гость', excursion: 'Экскурсия',
    citytour: 'По городу', screening: 'Показ', signing: 'Подписание',
  },
};

export function guestLabel(lanes: Lane[], lang: Lang, names: Record<GuestId, string>): string {
  if (lanes.includes('rob') && lanes.includes('walter')) return BOTH[lang];
  const l = lanes[0];
  return l === 'staff' ? STAFF_NAME[lang] : names[l];
}

export function shortGuest(lanes: Lane[], lang: Lang): string {
  if (lanes.includes('rob') && lanes.includes('walter')) return GUEST_SHORT[lang].both;
  return GUEST_SHORT[lang][lanes[0]];
}
