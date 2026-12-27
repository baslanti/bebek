import { ChevronRight, Plus } from 'lucide-react';
import type {
  BabySettings,
  ChecklistSection,
  GenderTheme,
  ListStats,
  PregnancyInfo,
} from '../types/baby';
import { formatTL, getListStats } from '../utils/calculations';

interface HomeViewProps {
  lists: ChecklistSection[];
  settings: BabySettings;
  grandStats: ListStats;
  pregnancy: PregnancyInfo | null;
  theme: GenderTheme;
  onOpenList: (listId: string) => void;
  onOpenNewList: () => void;
  onOpenSettings: () => void;
}

export function HomeView({
  lists,
  settings,
  grandStats,
  pregnancy,
  theme,
  onOpenList,
  onOpenNewList,
  onOpenSettings,
}: HomeViewProps) {
  const babyName = settings.babyName.trim();
  const overallPct =
    grandStats.totalCount > 0
      ? Math.round((grandStats.boughtCount / grandStats.totalCount) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Overview Row: Pregnancy Banner (when set) + Grand Summary */}
      <div
        className={`grid gap-4 ${
          pregnancy || babyName ? 'lg:grid-cols-12 items-stretch' : 'grid-cols-1'
        }`}
      >
        {(pregnancy || babyName) && (
          <div
            className={`lg:col-span-5 bg-gradient-to-br ${theme.gradient} rounded-3xl p-5 text-white flex flex-col justify-between`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-white/80">{theme.label}</p>
                <h2 className="text-xl font-bold mt-1 leading-tight truncate">
                  {babyName || 'Bebeğimiz Geliyor'} {theme.icon}
                </h2>
                {pregnancy ? (
                  <div className="mt-2 space-y-0.5">
                    <p className="text-sm font-semibold text-white">
                      {pregnancy.weeks} Hafta {pregnancy.days} Günlük
                    </p>
                    <p className="text-xs text-white/85">
                      Tahmini doğum: {pregnancy.dueDateStr} · {pregnancy.remainingDays} gün kaldı
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="mt-2 text-xs underline underline-offset-2 text-white/90 hover:text-white transition-colors"
                  >
                    Gebelik haftasını görmek için son adet tarihini girin
                  </button>
                )}
              </div>

              {pregnancy && (
                <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-3.5 py-2 text-center shrink-0">
                  <div className="text-xl font-extrabold leading-none tabular-nums">
                    {pregnancy.weeks}
                  </div>
                  <div className="text-[11px] font-medium text-white/85 mt-1">Hafta</div>
                </div>
              )}
            </div>

            {pregnancy && (
              <div className="mt-4">
                <div className="w-full h-1.5 bg-white/25 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full transition-transform origin-left duration-300"
                    style={{ width: `${pregnancy.progressPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Grand Summary Card */}
        <div
          className={`${
            pregnancy || babyName ? 'lg:col-span-7' : ''
          } bg-white rounded-3xl p-5 border border-slate-200/80 flex flex-col justify-between gap-4`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Tüm Listeler Toplamı</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-1 tabular-nums tracking-tight">
                {formatTL(grandStats.totalSpent)}
              </p>
            </div>
            <div className="text-right">
              <p className={`text-sm font-bold tabular-nums ${theme.accentText}`}>
                {grandStats.boughtCount} / {grandStats.totalCount} alındı
              </p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Tamamlanma · %{overallPct}
              </p>
            </div>
          </div>

          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${theme.accentProgress} rounded-full transition-all duration-300`}
              style={{ width: `${overallPct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 divide-x divide-slate-100 pt-1">
            <div className="pr-4">
              <p className="text-xs font-medium text-emerald-700">Alınanlar</p>
              <p className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">
                {formatTL(grandStats.boughtSpent)}
              </p>
            </div>
            <div className="pl-4">
              <p className="text-xs font-medium text-amber-700">Kalanlar</p>
              <p className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">
                {formatTL(grandStats.remainingSpent)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Need Sections Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-slate-700">
            İhtiyaç Bölümleri ({lists.length})
          </h2>
          <button
            type="button"
            onClick={onOpenNewList}
            className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white ${theme.accentBg} ${theme.accentBgHover} transition-colors whitespace-nowrap shrink-0`}
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Bölüm</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {lists.map((list) => {
            const stats = getListStats(list);
            const pct =
              stats.totalCount > 0
                ? Math.round((stats.boughtCount / stats.totalCount) * 100)
                : 0;

            return (
              <button
                key={list.id}
                type="button"
                onClick={() => onOpenList(list.id)}
                className="w-full text-left bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-slate-300 active:scale-[0.99] transition-all flex items-center gap-3.5 min-h-[76px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                <div
                  className={`w-12 h-12 rounded-2xl ${theme.accentSoftBg} flex items-center justify-center text-2xl shrink-0`}
                  aria-hidden="true"
                >
                  {list.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {list.title}
                    </h3>
                    <span className={`text-sm font-bold tabular-nums shrink-0 ${theme.accentText}`}>
                      {formatTL(stats.totalSpent)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1 tabular-nums">
                    <span>
                      {stats.boughtCount} / {stats.totalCount} alındı
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>%{pct}</span>
                  </div>

                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full ${theme.accentProgress} rounded-full transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>

        {/* Add New Section Button */}
        <button
          type="button"
          onClick={onOpenNewList}
          className={`w-full min-h-[48px] py-3.5 px-4 rounded-2xl border-2 border-dashed ${theme.accentBorder} ${theme.accentSoftBg} ${theme.accentText} font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all`}
        >
          <Plus className="w-5 h-5" />
          <span>Yeni Bölüm Ekle</span>
        </button>
      </section>
    </div>
  );
}
