import { VALIDATION_BOUNDS } from '../data/defaults';
import type {
  ChecklistSection,
  GenderOption,
  GenderTheme,
  ListStats,
  PregnancyInfo,
} from '../types/baby';

export function parsePrice(raw: string | number | null | undefined): number {
  if (raw === '' || raw === null || raw === undefined) {
    return 0;
  }
  const normalized = String(raw).replace(',', '.');
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < VALIDATION_BOUNDS.MIN_PRICE) {
    return 0;
  }
  return Math.min(parsed, VALIDATION_BOUNDS.MAX_PRICE);
}

export function formatTL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const formatted = safe.toLocaleString('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${formatted} ₺`;
}

export function getListStats(section: ChecklistSection): ListStats {
  let boughtCount = 0;
  let totalSpent = 0;
  let boughtSpent = 0;
  let remainingSpent = 0;

  for (const item of section.items) {
    const cost = parsePrice(item.price);
    totalSpent += cost;
    if (item.bought) {
      boughtCount += 1;
      boughtSpent += cost;
    } else {
      remainingSpent += cost;
    }
  }

  return {
    totalCount: section.items.length,
    boughtCount,
    totalSpent,
    boughtSpent,
    remainingSpent,
  };
}

export function getGrandStats(sections: ChecklistSection[]): ListStats {
  return sections.reduce<ListStats>(
    (acc, sec) => {
      const s = getListStats(sec);
      return {
        totalCount: acc.totalCount + s.totalCount,
        boughtCount: acc.boughtCount + s.boughtCount,
        totalSpent: acc.totalSpent + s.totalSpent,
        boughtSpent: acc.boughtSpent + s.boughtSpent,
        remainingSpent: acc.remainingSpent + s.remainingSpent,
      };
    },
    {
      totalCount: 0,
      boughtCount: 0,
      totalSpent: 0,
      boughtSpent: 0,
      remainingSpent: 0,
    }
  );
}

export function getPregnancyInfo(lmpDate: string): PregnancyInfo | null {
  if (!lmpDate || !VALIDATION_BOUNDS.LMP_DATE_REGEX.test(lmpDate)) {
    return null;
  }
  const segments = lmpDate.split('-');
  if (segments.length !== 3) {
    return null;
  }

  const startDate = new Date(
    Number(segments[0]),
    Number(segments[1]) - 1,
    Number(segments[2])
  );
  if (Number.isNaN(startDate.getTime())) {
    return null;
  }

  const now = new Date();
  const currentDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 86_400_000;
  const elapsedDays = Math.floor((currentDay.getTime() - startDate.getTime()) / msPerDay);
  if (elapsedDays < 0) {
    return null;
  }

  const totalTermDays = 280;
  const weeks = Math.floor(elapsedDays / 7);
  const days = elapsedDays % 7;
  const estimatedBirth = new Date(startDate.getTime() + totalTermDays * msPerDay);
  const remainingDays = Math.max(0, totalTermDays - elapsedDays);
  const progressPct = Math.min(100, Math.max(0, Math.round((elapsedDays / totalTermDays) * 100)));

  return {
    weeks,
    days,
    diffDays: elapsedDays,
    remainingDays,
    progressPct,
    dueDateStr: estimatedBirth.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  };
}

export function getGenderTheme(gender: GenderOption): GenderTheme {
  if (gender === 'girl') {
    return {
      accentBg: 'bg-rose-600',
      accentBgHover: 'hover:bg-rose-700',
      accentText: 'text-rose-700',
      accentSoftBg: 'bg-rose-50',
      accentBorder: 'border-rose-200',
      accentProgress: 'bg-rose-500',
      accentRing: 'focus:ring-rose-100 focus:border-rose-500',
      gradient: 'from-rose-600 to-pink-500',
      icon: '🎀',
      label: 'Kız Bebek',
    };
  }
  if (gender === 'boy') {
    return {
      accentBg: 'bg-sky-600',
      accentBgHover: 'hover:bg-sky-700',
      accentText: 'text-sky-700',
      accentSoftBg: 'bg-sky-50',
      accentBorder: 'border-sky-200',
      accentProgress: 'bg-sky-500',
      accentRing: 'focus:ring-sky-100 focus:border-sky-500',
      gradient: 'from-sky-600 to-cyan-500',
      icon: '💙',
      label: 'Erkek Bebek',
    };
  }
  return {
    accentBg: 'bg-teal-600',
    accentBgHover: 'hover:bg-teal-700',
    accentText: 'text-teal-700',
    accentSoftBg: 'bg-teal-50',
    accentBorder: 'border-teal-200',
    accentProgress: 'bg-teal-500',
    accentRing: 'focus:ring-teal-100 focus:border-teal-500',
    gradient: 'from-teal-700 to-teal-500',
    icon: '👶',
    label: 'Bebeğimiz',
  };
}

export function buildShareText(section: ChecklistSection): string {
  const stats = getListStats(section);
  const rows = section.items.map((item) => {
    const cost = parsePrice(item.price);
    const mark = item.bought ? '✅' : '⬜';
    const costSuffix = cost > 0 ? ` - ${formatTL(cost)}` : '';
    return `${mark} ${item.name} (${item.qty || 1} adet)${costSuffix}`;
  });
  return [
    `${section.emoji} ${section.title}`,
    '-------------------------',
    ...rows,
    '-------------------------',
    `Liste Toplamı: ${formatTL(stats.totalSpent)} (Alınan: ${formatTL(stats.boughtSpent)})`,
  ].join('\n');
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, VALIDATION_BOUNDS.MAX_ID_LEN);
  return cleaned.length > 0 ? cleaned : `doc-${Date.now()}`;
}

export function clampQty(val: number): number {
  if (!Number.isFinite(val)) {
    return VALIDATION_BOUNDS.MIN_QTY;
  }
  return Math.max(
    VALIDATION_BOUNDS.MIN_QTY,
    Math.min(VALIDATION_BOUNDS.MAX_QTY, Math.round(val))
  );
}
