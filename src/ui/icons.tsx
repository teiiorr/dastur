import {
  Building2, CarFront, Check, ClipboardCheck, Clapperboard, Coffee, Croissant, Film, Gift, GraduationCap, Handshake,
  KeyRound, Landmark, Map as MapIcon, MessageCircleQuestion, Mic, Music, PlaneLanding, PlaneTakeoff, Presentation,
  Signature, Star, Utensils, UsersRound, BedDouble, type LucideIcon,
} from 'lucide-react';
import type { Kind } from '../lib/types.ts';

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

export function KindIcon({ kind, size = 22, className }: { kind: Kind; size?: number; className?: string }) {
  const C = KIND_ICON[kind];
  return <C size={size} strokeWidth={1.5} className={className} aria-hidden />;
}

export function Ico({ as: C, size = 20, className }: { as: LucideIcon; size?: number; className?: string }) {
  return <C size={size} strokeWidth={1.5} className={className} aria-hidden />;
}

export function DoneMark({ size = 18 }: { size?: number }) {
  return <Check size={size} strokeWidth={2} className="done-mark" aria-hidden />;
}

export { Star };
