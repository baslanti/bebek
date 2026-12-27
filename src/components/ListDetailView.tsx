import { useState } from 'react';
import { Check, Minus, Plus, Share2, Trash2 } from 'lucide-react';
import { VALIDATION_BOUNDS } from '../data/defaults';
import type {
  ChecklistSection,
  GenderTheme,
  ItemFilter,
  ListStats,
} from '../types/baby';
import { formatTL, getListStats } from '../utils/calculations';

interface ListDetailViewProps {
  list: ChecklistSection;
  grandStats: ListStats;
  filter: ItemFilter;
  theme: GenderTheme;
  onFilterChange: (next: ItemFilter) => void;
  onAddItem: (listId: string, name: string) => void;
  onToggleBought: (listId: string, itemId: string) => void;
  onChangeQty: (listId: string, itemId: string, delta: number) => void;
  onSetQty: (listId: string, itemId: string, qty: number) => void;
  onUpdatePrice: (listId: string, itemId: string, price: string) => void;
  onBlurPrice: (itemId: string, price: string) => void;
  onDeleteItem: (listId: string, itemId: string) => void;
  onShareList: (list: ChecklistSection) => void;
}

export function ListDetailView({
  list,
  grandStats,
  filter,
  theme,
  onFilterChange,
  onAddItem,
  onToggleBought,
  onChangeQty,
  onSetQty,
  onUpdatePrice,
  onBlurPrice,
  onDeleteItem,
  onShareList,
}: ListDetailViewProps) {
  const [newItemName, setNewItemName] = useState('');
  const stats = getListStats(list);
  const remainingCount = stats.totalCount - stats.boughtCount;

  const filteredItems = list.items.filter((item) => {
    if (filter === 'bought') return item.bought;
    if (filter === 'remaining') return !item.bought;
    return true;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    onAddItem(list.id, newItemName);
    setNewItemName('');
  };

  return (
    <div className="space-y-5">
      {/* Add Item Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-2 border border-slate-200/80 flex items-center gap-2"
      >
        <input
          type="text"
          value={newItemName}
          maxLength={VALIDATION_BOUNDS.MAX_ITEM_NAME_LEN}
          onChange={(e) => setNewItemName(e.target.value)}
          placeholder="Öğe eklemek için yazın..."
          className="flex-1 min-h-[44px] px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none bg-transparent"
        />
        <button
          type="submit"
          className={`min-h-[44px] px-4 rounded-xl text-white text-sm font-semibold ${theme.accentBg} ${theme.accentBgHover} active:scale-[0.98] transition-all whitespace-nowrap shrink-0`}
        >
          + Ekle
        </button>
      </form>

      {/* Segmented Filter Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Ürün filtresi"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => onFilterChange('all')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 tabular-nums ${
              filter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tümü ({stats.totalCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'remaining'}
            onClick={() => onFilterChange('remaining')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 tabular-nums ${
              filter === 'remaining'
                ? 'bg-white text-amber-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Kalan ({remainingCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'bought'}
            onClick={() => onFilterChange('bought')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 tabular-nums ${
              filter === 'bought'
                ? `bg-white ${theme.accentText} shadow-xs`
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Aldım ({stats.boughtCount})
          </button>
        </div>

        <button
          type="button"
          onClick={() => onShareList(list)}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Paylaş / Kopyala</span>
        </button>
      </div>

      {/* Main Content Split on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Items List */}
        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex items-center justify-between px-2 text-xs font-semibold text-slate-500">
            <span>Ürün</span>
            <div className="flex items-center gap-8 pr-2">
              <span>Adet</span>
              <span>Aldım</span>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200/80 text-slate-500 text-sm">
              Bu filtrede gösterilecek ürün yok.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className={`bg-white rounded-2xl p-3.5 border transition-colors space-y-3 ${
                    item.bought ? `${theme.accentBorder} bg-slate-50/70` : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0 pt-1.5">
                      <p
                        className={`text-sm font-medium leading-snug ${
                          item.bought ? 'line-through text-slate-400' : 'text-slate-800'
                        }`}
                      >
                        {item.name}
                      </p>
                    </div>

                    {/* Quantity Stepper */}
                    <div className="flex items-center bg-slate-100 rounded-xl p-0.5 shrink-0">
                      <button
                        type="button"
                        aria-label="Adet azalt"
                        onClick={() => onChangeQty(list.id, item.id, -1)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-white active:scale-95 transition"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        aria-label="Adet"
                        min={VALIDATION_BOUNDS.MIN_QTY}
                        max={VALIDATION_BOUNDS.MAX_QTY}
                        value={item.qty || 1}
                        onChange={(e) => {
                          const parsed = Number.parseInt(e.target.value, 10);
                          if (!Number.isNaN(parsed)) {
                            onSetQty(list.id, item.id, parsed);
                          }
                        }}
                        className="w-9 text-center bg-transparent text-xs font-bold text-slate-800 tabular-nums focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Adet artır"
                        onClick={() => onChangeQty(list.id, item.id, 1)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-white active:scale-95 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Bought Checkbox */}
                    <button
                      type="button"
                      aria-label={item.bought ? 'Alındı işaretini kaldır' : 'Aldım olarak işaretle'}
                      aria-pressed={item.bought}
                      onClick={() => onToggleBought(list.id, item.id)}
                      className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center shrink-0 transition-all ${
                        item.bought
                          ? `${theme.accentBg} border-transparent text-white`
                          : 'border-slate-300 bg-white text-transparent hover:border-slate-400'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </button>
                  </div>

                  {/* Price & Delete Row */}
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2 flex-1">
                      <label
                        htmlFor={`price-${item.id}`}
                        className="text-xs font-medium text-slate-500 shrink-0"
                      >
                        Ücret:
                      </label>
                      <div className="relative flex-1 max-w-[160px]">
                        <input
                          id={`price-${item.id}`}
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0"
                          max={VALIDATION_BOUNDS.MAX_PRICE}
                          placeholder="0"
                          value={item.price}
                          onChange={(e) => onUpdatePrice(list.id, item.id, e.target.value)}
                          onBlur={(e) => onBlurPrice(item.id, e.target.value)}
                          className={`w-full pl-3 pr-7 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 tabular-nums focus:outline-none focus:bg-white focus:ring-2 ${theme.accentRing}`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">
                          ₺
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label="Ürünü Sil"
                      title="Ürünü Sil"
                      onClick={() => onDeleteItem(list.id, item.id)}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Summary Column (sticky on desktop, bottom on mobile) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-3">
          <div className={`bg-white rounded-2xl p-4 border ${theme.accentBorder} space-y-2.5`}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">Bu Liste Toplamı</span>
              <span className={`text-xl font-extrabold tabular-nums ${theme.accentText}`}>
                {formatTL(stats.totalSpent)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100 tabular-nums">
              <span>
                Alınan: <strong className="text-emerald-700">{formatTL(stats.boughtSpent)}</strong>
              </span>
              <span>
                Kalan: <strong className="text-amber-700">{formatTL(stats.remainingSpent)}</strong>
              </span>
            </div>
          </div>

          <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">Tüm Listeler Toplamı</span>
              <span className="text-xl font-extrabold text-teal-300 tabular-nums">
                {formatTL(grandStats.totalSpent)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-300 pt-2 border-t border-slate-800 tabular-nums">
              <span>
                Alınan:{' '}
                <strong className="text-emerald-300">{formatTL(grandStats.boughtSpent)}</strong>
              </span>
              <span>
                Kalan:{' '}
                <strong className="text-amber-300">{formatTL(grandStats.remainingSpent)}</strong>
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
