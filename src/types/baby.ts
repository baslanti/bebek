export type GenderOption = 'unknown' | 'girl' | 'boy';

export type AppTab = 'home' | 'budget' | 'notes' | 'settings';

export type ItemFilter = 'all' | 'remaining' | 'bought';

export interface ChecklistItem {
  id: string;
  listId: string;
  name: string;
  qty: number;
  bought: boolean;
  price: string;
  sortOrder: number;
}

export interface ChecklistSection {
  id: string;
  title: string;
  emoji: string;
  sortOrder: number;
  items: ChecklistItem[];
}

export interface BabyNote {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface BabySettings {
  babyName: string;
  gender: GenderOption;
  lmpDate: string; // YYYY-MM-DD or ''
}

export interface ListStats {
  totalCount: number;
  boughtCount: number;
  totalSpent: number;
  boughtSpent: number;
  remainingSpent: number;
}

export interface PregnancyInfo {
  weeks: number;
  days: number;
  diffDays: number;
  remainingDays: number;
  progressPct: number;
  dueDateStr: string;
}

export interface GenderTheme {
  accentBg: string;
  accentBgHover: string;
  accentText: string;
  accentSoftBg: string;
  accentBorder: string;
  accentProgress: string;
  accentRing: string;
  gradient: string;
  icon: string;
  label: string;
}
