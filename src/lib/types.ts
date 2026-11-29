export type Lane = 'rob' | 'walter' | 'pietro' | 'staff';
export type GuestId = 'rob' | 'walter' | 'pietro';
export type Kind =
  | 'airport' | 'departure' | 'hotel' | 'rest' | 'breakfast' | 'meal' | 'transfer'
  | 'meeting' | 'press' | 'qa' | 'break' | 'film' | 'music' | 'project'
  | 'masterclass' | 'closing' | 'roundtable' | 'visit' | 'prep' | 'vip'
  | 'excursion' | 'citytour' | 'screening' | 'signing';
export type Role = 'masul' | 'kutib_oluvchi' | 'moderator';

export interface Duty { personId: string; role?: Role }

export interface RawEvent {
  id: string;
  date: string;
  start: string;
  end?: string;
  lanes: Lane[];
  kind: Kind;
  title: string;
  text: string;
  venueId?: string;
  venueGuessed?: boolean;
  duties: Duty[];
  with?: string[];
  critical?: boolean;
  note?: string;
  cancelled?: boolean;
}

export interface Person { id: string; name: string; aliases?: string[]; title?: string }

export interface Venue {
  id: string;
  name: string;
  short: string;
  address?: string;
  lat?: number;
  lng?: number;
  query?: string;
  noMap?: boolean;
  phone?: string;
}

export interface Guest {
  id: GuestId;
  name: string;
  companion?: string;
  companionAbout?: string;
  about: string;
  cars?: string;
  hotel?: string;
  arrival: { flight: string; date: string; time: string; from?: string };
  departure: { eventId: string; to: string; flight?: string; pickup?: string };
}

export interface Program {
  version: string;
  title: string;
  days: { date: string; n: number }[];
  guests: Guest[];
  people: Person[];
  venues: Venue[];
  organizers: { id: string; name: string }[];
  events: RawEvent[];
  questions: string[];
}

export interface ContactEntry { phone?: string; telegram?: string }

export interface Driver extends ContactEntry {
  car: string;
  guest: GuestId;
  model?: string;
  name?: string;
  plate?: string;
}

export interface Contacts {
  shtab?: { name: string } & ContactEntry;
  people: Record<string, ContactEntry>;
  drivers: Driver[];
  hotel?: { name: string } & ContactEntry;
}

/** Событие с абсолютным временем (мс, UTC). */
export interface Ev extends RawEvent {
  s: number;
  e: number;
  estEnd: boolean;
}

export interface Sealed { iv: string; ct: string }

export interface Vault {
  v: number;
  version: string;
  iter: number;
  people: { id: string; name: string }[];
  data: Sealed;
  keys: Record<string, Sealed>;
  staff: Sealed;
  admin?: Sealed;
}

/** Правки админа поверх программы: изменения пунктов и новые пункты. */
export interface Overrides {
  rev: number;
  at: number;
  patch: Record<string, Partial<RawEvent>>;
  added: RawEvent[];
  /** Фото людей: id → адрес в Vercel Blob. */
  photos?: Record<string, string>;
}

export interface VaultPayload { program: Program; contacts: Contacts }
