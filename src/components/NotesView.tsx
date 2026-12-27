import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { BabyNote, GenderTheme } from '../types/baby';

interface NotesViewProps {
  notes: BabyNote[];
  theme: GenderTheme;
  onAddNote: () => void;
  onEditNote: (note: BabyNote) => void;
  onDeleteNote: (noteId: string) => void;
}

export function NotesView({
  notes,
  theme,
  onAddNote,
  onEditNote,
  onDeleteNote,
}: NotesViewProps) {
  if (notes.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 space-y-4 max-w-md mx-auto">
        <div
          className={`w-14 h-14 rounded-2xl ${theme.accentSoftBg} flex items-center justify-center mx-auto text-2xl`}
          aria-hidden="true"
        >
          📝
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900">Henüz notunuz yok</h3>
          <p className="text-sm text-slate-500 leading-relaxed">
            Doktor soruları, hastane çantası veya alışveriş notlarınızı buraya ekleyebilirsiniz.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddNote}
          className={`inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-xl text-white text-sm font-semibold ${theme.accentBg} ${theme.accentBgHover} transition-colors`}
        >
          <Plus className="w-4 h-4" />
          <span>İlk Notu Ekle</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-sm font-bold text-slate-700">Kayıtlı Notlar ({notes.length})</h2>
        <button
          type="button"
          onClick={onAddNote}
          className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl text-white text-xs font-semibold ${theme.accentBg} ${theme.accentBgHover} transition-colors whitespace-nowrap shrink-0`}
        >
          <Plus className="w-4 h-4" />
          <span>Not Ekle</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {notes.map((note) => (
          <article
            key={note.id}
            className="bg-white rounded-2xl p-5 border border-slate-200/80 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  {note.title}
                </h3>
                <div className="flex items-center gap-1 shrink-0 -mr-1.5 -mt-1.5">
                  <button
                    type="button"
                    aria-label="Notu düzenle"
                    title="Düzenle"
                    onClick={() => onEditNote(note)}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-teal-700 hover:bg-slate-100 transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Notu sil"
                    title="Sil"
                    onClick={() => onDeleteNote(note.id)}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {note.content}
              </p>
            </div>

            {note.updatedAt && (
              <p className="text-xs text-slate-400 pt-2 border-t border-slate-100">
                Güncelleme · {note.updatedAt}
              </p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
