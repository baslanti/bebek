import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { EMOJI_OPTIONS, VALIDATION_BOUNDS } from '../data/defaults';
import type { BabyNote, GenderTheme } from '../types/baby';

interface NewListModalProps {
  open: boolean;
  theme: GenderTheme;
  onClose: () => void;
  onCreate: (title: string, emoji: string) => void;
}

export function NewListModal({ open, theme, onClose, onCreate }: NewListModalProps) {
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('🎒');

  useEffect(() => {
    if (open) {
      setTitle('');
      setEmoji('🎒');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate(title, emoji);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Yeni Bölüm Oluştur</h3>
          <button
            type="button"
            aria-label="Kapat"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <label htmlFor="new-list-title" className="block text-xs font-semibold text-slate-600">
              Bölüm Adı
            </label>
            <input
              id="new-list-title"
              type="text"
              autoFocus
              maxLength={VALIDATION_BOUNDS.MAX_SECTION_TITLE_LEN}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Bebek Odası, Hastane Çantası..."
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 ${theme.accentRing}`}
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-600">Simge Seçin</span>
            <div className="grid grid-cols-8 gap-1.5">
              {EMOJI_OPTIONS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji(em)}
                  className={`h-10 rounded-xl text-lg flex items-center justify-center border transition-all ${
                    emoji === em
                      ? `${theme.accentSoftBg} ${theme.accentBorder} ring-1 ring-teal-500`
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            className={`flex-1 min-h-[44px] py-2.5 rounded-xl text-white text-sm font-semibold ${theme.accentBg} ${theme.accentBgHover} transition-colors`}
          >
            Oluştur
          </button>
        </div>
      </form>
    </div>
  );
}

interface NoteModalProps {
  open: boolean;
  editingNote: BabyNote | null;
  theme: GenderTheme;
  onClose: () => void;
  onSave: (editingId: string | null, title: string, content: string) => void;
}

export function NoteModal({
  open,
  editingNote,
  theme,
  onClose,
  onSave,
}: NoteModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (open) {
      setTitle(editingNote?.title ?? '');
      setContent(editingNote?.content ?? '');
    }
  }, [open, editingNote]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(editingNote?.id ?? null, title, content);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-md rounded-3xl p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {editingNote ? 'Notu Düzenle' : 'Yeni Not Ekle'}
          </h3>
          <button
            type="button"
            aria-label="Kapat"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="note-title-input" className="block text-xs font-semibold text-slate-600">
              Not Başlığı
            </label>
            <input
              id="note-title-input"
              type="text"
              autoFocus
              maxLength={VALIDATION_BOUNDS.MAX_NOTE_TITLE_LEN}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Doktor Soruları, Hastane Çantası..."
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 ${theme.accentRing}`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="note-content-input" className="block text-xs font-semibold text-slate-600">
              Not İçeriği
            </label>
            <textarea
              id="note-content-input"
              rows={5}
              maxLength={VALIDATION_BOUNDS.MAX_NOTE_CONTENT_LEN}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Notunuzu buraya yazın..."
              className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm leading-relaxed focus:outline-none focus:ring-2 resize-none ${theme.accentRing}`}
            />
          </div>
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            className={`flex-1 min-h-[44px] py-2.5 rounded-xl text-white text-sm font-semibold ${theme.accentBg} ${theme.accentBgHover} transition-colors`}
          >
            Kaydet
          </button>
        </div>
      </form>
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  onClose,
  onConfirm,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-xs rounded-3xl p-5 shadow-2xl space-y-4 text-center"
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <Trash2 className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
        </div>
        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors"
          >
            Vazgeç
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onConfirm();
            }}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition-colors"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
