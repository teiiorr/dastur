import {
  IconBed, IconBread, IconBuilding, IconBuildingMosque, IconCar, IconCheck, IconClipboardCheck, IconCoffee, IconGift,
  IconHeartHandshake, IconKey, IconMessageQuestion, IconMicrophone, IconMovie, IconMusic, IconPlaneArrival,
  IconPlaneDeparture, IconPresentation, IconRoute, IconSchool, IconSignature, IconStar, IconToolsKitchen2, IconUsersGroup,
  type Icon as TablerIcon,
} from '@tabler/icons-react';
import type { Kind } from '../lib/types.ts';

/** Иконка по смыслу пункта программы (Tabler, линия 1.75). */
export const KIND_ICON: Record<Kind, TablerIcon> = {
  airport: IconPlaneArrival,
  departure: IconPlaneDeparture,
  hotel: IconKey,
  rest: IconBed,
  breakfast: IconBread,
  meal: IconToolsKitchen2,
  transfer: IconCar,
  meeting: IconHeartHandshake,
  press: IconMicrophone,
  qa: IconMessageQuestion,
  break: IconCoffee,
  film: IconMovie,
  music: IconMusic,
  project: IconPresentation,
  masterclass: IconSchool,
  closing: IconGift,
  roundtable: IconUsersGroup,
  visit: IconBuilding,
  prep: IconClipboardCheck,
  vip: IconStar,
  excursion: IconBuildingMosque,
  citytour: IconRoute,
  screening: IconMovie,
  signing: IconSignature,
};

export function KindIcon({ kind, size = 22, className }: { kind: Kind; size?: number; className?: string }) {
  const C = KIND_ICON[kind];
  return <C size={size} stroke={1.75} className={className} aria-hidden />;
}

export function Ico({ as: C, size = 20, className }: { as: TablerIcon; size?: number; className?: string }) {
  return <C size={size} stroke={1.75} className={className} aria-hidden />;
}

export function DoneMark({ size = 22 }: { size?: number }) {
  return <IconCheck size={size} stroke={2} className="success" aria-hidden />;
}

export { IconStar };
export type { TablerIcon };
