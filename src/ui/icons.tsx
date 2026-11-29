import type { CSSProperties } from 'react';
import {
  Building2, CarFront, Check, ClipboardCheck, Clapperboard, Coffee, Croissant, Film, Gift, GraduationCap, Handshake,
  KeyRound, Landmark, Map as MapIcon, MessageCircleQuestion, Mic, Music, PlaneLanding, PlaneTakeoff, Presentation,
  Signature, Star, Utensils, UsersRound, BedDouble, type LucideIcon,
} from 'lucide-react';
import type { GuestId, Kind, Lane } from '../lib/types.ts';

/** Иконка по смыслу пункта программы. */
export const KIND_ICON: Record<Kind, LucideIcon> = {
  airport: PlaneLanding,
  departure: PlaneTakeoff,
  hotel: KeyRound,
  rest: BedDouble,
  breakfast: Croissant,
  meal: Utensils,
  transfer: CarFront,
  meeting: Handshake,
  press: Mic,
  qa: MessageCircleQuestion,
  break: Coffee,
  film: Clapperboard,
  music: Music,
  project: Presentation,
  masterclass: GraduationCap,
  closing: Gift,
  roundtable: UsersRound,
  visit: Building2,
  prep: ClipboardCheck,
  vip: Star,
  excursion: Landmark,
  citytour: MapIcon,
  screening: Film,
  signing: Signature,
};

/** Цвет по смыслу: дорога — синий, еда — оранжевый, встречи — фиолетовый и т. д. */
export const KIND_COLOR: Record<Kind, string> = {
  airport: '#5ab8ff',
  departure: '#5ab8ff',
  transfer: '#6f9bff',
  hotel: '#2dd4bf',
  rest: '#a79bff',
  breakfast: '#ffa94d',
  meal: '#ffa94d',
  break: '#e3a76b',
  meeting: '#c084fc',
  signing: '#c084fc',
  roundtable: '#c084fc',
  press: '#ff6b8b',
  qa: '#ff6b8b',
  film: '#f472b6',
  music: '#f472b6',
  project: '#f472b6',
  screening: '#f472b6',
  masterclass: '#4ade80',
  closing: '#4ade80',
  visit: '#2dd4bf',
  excursion: '#2dd4bf',
  citytour: '#2dd4bf',
  vip: '#d2ae6d',
  prep: '#d2ae6d',
};

/** Цвета гостей — как в бумажной программе. */
export const GUEST_COLOR: Record<GuestId | 'both' | 'staff', string> = {
  rob: '#5aa9ff',
  walter: '#4ade80',
  pietro: '#7dd3fc',
  both: '#d2ae6d',
  staff: '#b8b2a7',
};

export const laneColor = (lanes: Lane[]) =>
  lanes.includes('rob') && lanes.includes('walter') ? GUEST_COLOR.both : GUEST_COLOR[lanes[0]];

/** Цветная плитка с иконкой. */
export function KindTile({ kind, size = 44 }: { kind: Kind; size?: number }) {
  const C = KIND_ICON[kind];
  const c = KIND_COLOR[kind];
  const style = { '--c': c, '--cb': `${c}26`, width: size, height: size } as CSSProperties;
  return (
    <span className="tile" style={style} aria-hidden>
      <C size={Math.round(size * 0.5)} strokeWidth={2} />
    </span>
  );
}

export function KindIcon({ kind, size = 22, className }: { kind: Kind; size?: number; className?: string }) {
  const C = KIND_ICON[kind];
  return <C size={size} strokeWidth={2} className={className} color={KIND_COLOR[kind]} aria-hidden />;
}

export function Ico({ as: C, size = 20, className }: { as: LucideIcon; size?: number; className?: string }) {
  return <C size={size} strokeWidth={2} className={className} aria-hidden />;
}

export function DoneMark({ size = 18 }: { size?: number }) {
  return <Check size={size} strokeWidth={2.5} className="done-mark" aria-hidden />;
}

export { Star };
