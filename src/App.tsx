import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ClipboardCheck,
  Cloud,
  CloudUpload,
  NotebookPen,
  Plus,
  Settings,
  Trash2,
  Wallet,
} from 'lucide-react';
import { BudgetView } from './components/BudgetView';
import { HomeView } from './components/HomeView';
import { ListDetailView } from './components/ListDetailView';
import { ConfirmModal, NewListModal, NoteModal } from './components/Modals';
import { NotesView } from './components/NotesView';
import { SettingsView } from './components/SettingsView';
import { useBabyStore } from './hooks/useBabyStore';
import type { AppTab, BabyNote, ChecklistSection, ItemFilter } from './types/baby';
import {
  buildShareText,
  getGenderTheme,
  getGrandStats,
  getPregnancyInfo,
} from './utils/calculations';

interface ConfirmDialogState {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof ClipboardCheck }> = [
  { id: 'home', label: 'Listelerim', icon: ClipboardCheck },
  { id: 'budget', label: 'Harcamalar', icon: Wallet },
  { id: 'notes', label: 'Notlar', icon: NotebookPen },
  { id: 'settings', label: 'Ayarlar', icon: Settings },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activeListId, setActiveListId] = useState<string | null>(null);
  const [filter, setFilter] = useState<ItemFilter>('all');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [newListModalOpen, setNewListModalOpen] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<BabyNote | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Sil',
    onConfirm: () => {},
  });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const store = useBabyStore(showToast);

  const grandStats = useMemo(() => getGrandStats(store.lists), [store.lists]);
  const pregnancy = useMemo(
    () => getPregnancyInfo(store.settings.lmpDate),
    [store.settings.lmpDate]
  );
  const theme = useMemo(
    () => getGenderTheme(store.settings.gender),
    [store.settings.gender]
  );

  const activeList = useMemo(
    () => (activeListId ? store.lists.find((l) => l.id === activeListId) ?? null : null),
    [activeListId, store.lists]
  );

  // If the active list was deleted, return to home lists
  useEffect(() => {
    if (activeListId && !activeList) {
      setActiveListId(null);
    }
  }, [activeListId, activeList]);

  const switchTab = (tab: AppTab) => {
    setActiveTab(tab);
    if (tab !== 'home') {
      setActiveListId(null);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const openList = (listId: string) => {
    setActiveTab('home');
    setActiveListId(listId);
    setFilter('all');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleShareList = async (list: ChecklistSection) => {
    const text = buildShareText(list);
    if (navigator.share) {
      try {
        await navigator.share({ title: list.title, text });
      } catch {
        // User cancelled share sheet
      }
      return;
    }
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        showToast('Liste panoya kopyalandı');
      } catch {
        showToast('Kopyalanamadı');
      }
      return;
    }
    showToast('Paylaşım desteklenmiyor');
  };

  const handleCreateList = async (title: string, emoji: string) => {
    const createdId = await store.createList(title, emoji);
    if (createdId) {
      setNewListModalOpen(false);
      openList(createdId);
    }
  };

  const requestDeleteList = (list: ChecklistSection) => {
    setConfirmState({
      open: true,
      title: 'Bölümü Sil',
      description: `"${list.title}" bölümünü ve içindeki tüm ürünleri silmek istediğinize emin misiniz?`,
      confirmLabel: 'Sil',
      onConfirm: () => {
        setActiveListId(null);
        void store.deleteList(list.id);
      },
    });
  };

  const openAddNote = () => {
    setEditingNote(null);
    setNoteModalOpen(true);
  };

  const openEditNote = (note: BabyNote) => {
    setEditingNote(note);
    setNoteModalOpen(true);
  };

  const handleSaveNote = async (
    editingId: string | null,
    title: string,
    content: string
  ) => {
    const ok = await store.saveNote(editingId, title, content);
    if (ok) {
      setNoteModalOpen(false);
      setEditingNote(null);
    }
  };

  const requestDeleteNote = (noteId: string) => {
    setConfirmState({
      open: true,
      title: 'Notu Sil',
      description: 'Bu notu silmek istediğinize emin misiniz?',
      confirmLabel: 'Sil',
      onConfirm: () => {
        void store.deleteNote(noteId);
      },
    });
  };

  const requestResetAll = () => {
    setConfirmState({
      open: true,
      title: 'Verileri Sıfırla',
      description:
        'Tüm işaretler, ücretler, eklediğiniz bölümler ve notlar varsayılan haline döndürülecek. Emin misiniz?',
      confirmLabel: 'Sıfırla',
      onConfirm: () => {
        setActiveListId(null);
        void store.resetAll();
      },
    });
  };

  const babyName = store.settings.babyName.trim();
  const brandTitle = babyName ? `${babyName}'in Listesi` : 'Bebeğimin Listesi';

  let pageTitle = brandTitle;
  let pageSubtitle = pregnancy
    ? `${pregnancy.weeks} hafta ${pregnancy.days} günlük`
    : 'İhtiyaç & Harcama Takibi';

  if (activeTab === 'budget') {
    pageTitle = 'Harcamalar';
    pageSubtitle = 'Tüm listelerin bütçe özeti';
  } else if (activeTab === 'notes') {
    pageTitle = 'Notlarım';
    pageSubtitle = 'Kendi notlarınızı ekleyin';
  } else if (activeTab === 'settings') {
    pageTitle = 'Ayarlar';
    pageSubtitle = 'Bebek bilgileri & gebelik haftası';
  }

  return (
    <div className="min-h-screen bg-[#F8F9F8] text-slate-800 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200/80 z-30">
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl ${theme.accentSoftBg} flex items-center justify-center text-xl shrink-0`}
              aria-hidden="true"
            >
              {theme.icon}
            </div>
            <div className="min-w-0">
              <span className="block font-bold text-base text-slate-900 truncate font-display">
                {brandTitle}
              </span>
              <span className="block text-xs text-slate-500 truncate">
                {pregnancy
                  ? `${pregnancy.weeks} hafta ${pregnancy.days} günlük`
                  : 'Hazırlık Takibi'}
              </span>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Ana menü">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? `${theme.accentSoftBg} ${theme.accentText}`
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Subtle Sidebar Account Trigger */}
        <div className="p-4 border-t border-slate-100">
          {store.user ? (
            <button
              type="button"
              onClick={() => switchTab('settings')}
              className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-2.5"
            >
              <Cloud className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">
                  {store.user.displayName || store.user.email}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {store.cloudReady ? 'Bulut eşitleme aktif' : 'Aktarım bekleniyor'}
                </p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              disabled={store.isSyncing}
              onClick={() => void store.signInWithGoogle()}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Cloud className="w-4 h-4 shrink-0" />
              <span>Google ile Eşitle</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top App Bar (Mobile + Desktop) */}
        <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 flex items-center justify-between gap-3">
          {activeTab === 'home' && activeList ? (
            <>
              <button
                type="button"
                onClick={() => setActiveListId(null)}
                className={`min-h-[44px] inline-flex items-center gap-1 ${theme.accentText} font-semibold text-sm pr-2 -ml-1 hover:opacity-80 transition-opacity whitespace-nowrap shrink-0`}
              >
                <ChevronLeft className="w-5 h-5" />
                <span>Listeler</span>
              </button>

              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate flex-1 text-center">
                {activeList.emoji} {activeList.title}
              </h1>

              <button
                type="button"
                aria-label="Bölümü Sil"
                title="Bölümü Sil"
                onClick={() => requestDeleteList(activeList)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`lg:hidden w-9 h-9 rounded-xl ${theme.accentSoftBg} flex items-center justify-center text-lg shrink-0`}
                  aria-hidden="true"
                >
                  {theme.icon}
                </div>
                <div className="min-w-0">
                  <h1 className="text-base font-bold text-slate-900 truncate leading-tight">
                    {pageTitle}
                  </h1>
                  <p className="text-xs text-slate-500 truncate lg:hidden">{pageSubtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeTab === 'notes' && (
                  <button
                    type="button"
                    onClick={openAddNote}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-white text-xs font-semibold ${theme.accentBg} ${theme.accentBgHover} inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Not Ekle</span>
                  </button>
                )}

                {activeTab === 'home' && !store.user && (
                  <button
                    type="button"
                    disabled={store.isSyncing}
                    onClick={() => void store.signInWithGoogle()}
                    className="lg:hidden min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Eşitle</span>
                  </button>
                )}
              </div>
            </>
          )}
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 lg:px-8 pt-5 pb-24 lg:pb-10 space-y-5">
          {/* Explicit First-Time Cloud Import Banner (only when signed in & unseeded) */}
          {store.user && store.needsInitialCloudImport && (
            <div className="bg-white rounded-2xl p-4 border border-teal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-slate-900">
                  Google hesabınız bağlandı
                </p>
                <p className="text-xs text-slate-600">
                  Mevcut listelerinizi ve notlarınızı buluta aktararak tüm cihazlarınızdan erişebilirsiniz.
                </p>
              </div>
              <button
                type="button"
                disabled={store.isSyncing}
                onClick={() => void store.syncLocalToCloud()}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-white text-xs font-semibold ${theme.accentBg} ${theme.accentBgHover} disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0`}
              >
                <CloudUpload className="w-4 h-4" />
                <span>{store.isSyncing ? 'Aktarılıyor...' : 'Listeleri Buluta Aktar'}</span>
              </button>
            </div>
          )}

          {activeTab === 'home' && !activeList && (
            <HomeView
              lists={store.lists}
              settings={store.settings}
              grandStats={grandStats}
              pregnancy={pregnancy}
              theme={theme}
              onOpenList={openList}
              onOpenNewList={() => setNewListModalOpen(true)}
              onOpenSettings={() => switchTab('settings')}
            />
          )}

          {activeTab === 'home' && activeList && (
            <ListDetailView
              list={activeList}
              grandStats={grandStats}
              filter={filter}
              theme={theme}
              onFilterChange={setFilter}
              onAddItem={(listId, name) => void store.addItem(listId, name)}
              onToggleBought={(listId, itemId) => void store.toggleBought(listId, itemId)}
              onChangeQty={store.changeQty}
              onSetQty={(listId, itemId, qty) => void store.setQty(listId, itemId, qty)}
              onUpdatePrice={store.updatePrice}
              onBlurPrice={(itemId, price) => void store.persistPriceNow(itemId, price)}
              onDeleteItem={(listId, itemId) => void store.deleteItem(listId, itemId)}
              onShareList={(list) => void handleShareList(list)}
            />
          )}

          {activeTab === 'budget' && (
            <BudgetView
              lists={store.lists}
              grandStats={grandStats}
              theme={theme}
              onOpenList={openList}
            />
          )}

          {activeTab === 'notes' && (
            <NotesView
              notes={store.notes}
              theme={theme}
              onAddNote={openAddNote}
              onEditNote={openEditNote}
              onDeleteNote={requestDeleteNote}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={store.settings}
              theme={theme}
              user={store.user}
              cloudReady={store.cloudReady}
              needsInitialCloudImport={store.needsInitialCloudImport}
              isSyncing={store.isSyncing}
              onSaveSettings={(next) => void store.saveSettings(next)}
              onSignIn={() => void store.signInWithGoogle()}
              onSignOut={() => void store.signOutUser()}
              onSyncLocalToCloud={() => void store.syncLocalToCloud()}
              onRequestResetAll={requestResetAll}
            />
          )}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Alt navigasyon"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 grid grid-cols-4 items-center h-16 pb-safe"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? theme.accentText : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Toast Notification */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-200 ${
          toastMessage ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
        }`}
      >
        {toastMessage && (
          <div className="bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg whitespace-nowrap">
            {toastMessage}
          </div>
        )}
      </div>

      {/* Modals */}
      <NewListModal
        open={newListModalOpen}
        theme={theme}
        onClose={() => setNewListModalOpen(false)}
        onCreate={(title, emoji) => void handleCreateList(title, emoji)}
      />

      <NoteModal
        open={noteModalOpen}
        editingNote={editingNote}
        theme={theme}
        onClose={() => {
          setNoteModalOpen(false);
          setEditingNote(null);
        }}
        onSave={(editingId, title, content) => void handleSaveNote(editingId, title, content)}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        onClose={() => setConfirmState((prev) => ({ ...prev, open: false }))}
        onConfirm={confirmState.onConfirm}
      />
    </div>
  );
}
