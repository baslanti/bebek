import { ChevronRight } from 'lucide-react';
import type { ChecklistSection, GenderTheme, ListStats } from '../types/baby';
import { formatTL, getListStats } from '../utils/calculations';

interface BudgetViewProps {
  lists: ChecklistSection[];
  grandStats: ListStats;
  theme: GenderTheme;
  onOpenList: (listId: string) => void;
}

export function BudgetView({
  lists,
  grandStats,
  theme,
  onOpenList,
}: BudgetViewProps) {
  const remainingCount = grandStats.totalCount - grandStats.boughtCount;

  return (
    <div className="space-y-6">
      {/* Grand Expense Hero Card */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 space-y-5">
        <div>
          <p className="text-xs font-medium text-slate-300">Tüm Listeler Toplam Harcama</p>
          <p className="text-3xl sm:text-4xl font-extrabold text-white mt-1 tabular-nums tracking-tight">
            {formatTL(grandStats.totalSpent)}
          </p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-slate-800 pt-2 border-t border-slate-800">
          <div className="pr-4">
            <p className="text-xs font-medium text-emerald-300">Alınanlar Toplamı</p>
            <p className="text-lg font-bold text-white mt-1 tabular-nums">
              {formatTL(grandStats.boughtSpent)}
            </p>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {grandStats.boughtCount} ürün
            </p>
          </div>
          <div className="pl-4">
            <p className="text-xs font-medium text-amber-300">Kalanlar Toplamı</p>
            <p className="text-lg font-bold text-white mt-1 tabular-nums">
              {formatTL(grandStats.remainingSpent)}
            </p>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {remainingCount} ürün
            </p>
          </div>
        </div>
      </div>

      {/* Per-Section Breakdown */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-700 px-1">Bölüm Bazlı Harcamalar</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {lists.map((list) => {
            const stats = getListStats(list);
            const share =
              grandStats.totalSpent > 0
                ? Math.round((stats.totalSpent / grandStats.totalSpent) * 100)
                : 0;

            return (
              <button
                key={list.id}
                type="button"
                onClick={() => onOpenList(list.id)}
                className="w-full text-left bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-slate-300 active:scale-[0.99] transition-all space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xl shrink-0" aria-hidden="true">
                      {list.emoji}
                    </span>
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {list.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`text-sm font-extrabold tabular-nums ${theme.accentText}`}>
                      {formatTL(stats.totalSpent)}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                  <span>
                    Alınan: <strong className="text-emerald-700">{formatTL(stats.boughtSpent)}</strong>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    Kalan: <strong className="text-amber-700">{formatTL(stats.remainingSpent)}</strong>
                  </span>
                  <span>%{share}</span>
                </div>

                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${theme.accentProgress} rounded-full transition-all duration-300`}
                    style={{ width: `${share}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
