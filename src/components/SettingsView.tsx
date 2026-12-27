import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Cloud, CloudUpload, LogIn, LogOut, RotateCcw } from 'lucide-react';
import { VALIDATION_BOUNDS } from '../data/defaults';
import type { BabySettings, GenderOption, GenderTheme } from '../types/baby';
import { getPregnancyInfo } from '../utils/calculations';

interface SettingsViewProps {
  settings: BabySettings;
  theme: GenderTheme;
  user: User | null;
  cloudReady: boolean;
  needsInitialCloudImport: boolean;
  isSyncing: boolean;
  onSaveSettings: (next: BabySettings) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncLocalToCloud: () => void;
  onRequestResetAll: () => void;
}

export function SettingsView({
  settings,
  theme,
  user,
  cloudReady,
  needsInitialCloudImport,
  isSyncing,
  onSaveSettings,
  onSignIn,
  onSignOut,
  onSyncLocalToCloud,
  onRequestResetAll,
}: SettingsViewProps) {
  const [babyName, setBabyName] = useState(settings.babyName);
  const [gender, setGender] = useState<GenderOption>(settings.gender);
  const [lmpDate, setLmpDate] = useState(settings.lmpDate);

  useEffect(() => {
    setBabyName(settings.babyName);
    setGender(settings.gender);
    setLmpDate(settings.lmpDate);
  }, [settings]);

  const previewPregnancy = getPregnancyInfo(lmpDate);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({ babyName, gender, lmpDate });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Baby & Pregnancy Settings Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200/80 space-y-5"
      >
        <div>
          <h2 className="text-base font-bold text-slate-900">Bebek & Gebelik Bilgileri</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tema rengi ve gebelik haftası hesaplaması bu bilgilere göre güncellenir.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="set-baby-name" className="block text-xs font-semibold text-slate-600">
            Bebeğinizin İsmi
          </label>
          <input
            id="set-baby-name"
            type="text"
            maxLength={VALIDATION_BOUNDS.MAX_BABY_NAME_LEN}
            value={babyName}
            onChange={(e) => setBabyName(e.target.value)}
            placeholder="Örn: Ela, Kerem, Minik..."
            className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 ${theme.accentRing}`}
          />
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-slate-600">Cinsiyet</span>
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => setGender('unknown')}
              className={`min-h-[44px] py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                gender === 'unknown'
                  ? 'bg-teal-50 border-teal-500 text-teal-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              👶 Belirsiz
            </button>
            <button
              type="button"
              onClick={() => setGender('girl')}
              className={`min-h-[44px] py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                gender === 'girl'
                  ? 'bg-rose-50 border-rose-400 text-rose-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              🎀 Kız
            </button>
            <button
              type="button"
              onClick={() => setGender('boy')}
              className={`min-h-[44px] py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                gender === 'boy'
                  ? 'bg-sky-50 border-sky-400 text-sky-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              💙 Erkek
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="set-lmp-date" className="block text-xs font-semibold text-slate-600">
            Son Adet Tarihi (SAT)
          </label>
          <input
            id="set-lmp-date"
            type="date"
            value={lmpDate}
            onChange={(e) => setLmpDate(e.target.value)}
            className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 ${theme.accentRing}`}
          />
          <p className="text-xs text-slate-500">
            Gebelik haftanız ve tahmini doğum tarihiniz otomatik hesaplanır.
          </p>
        </div>

        {previewPregnancy && (
          <div className={`${theme.accentSoftBg} rounded-2xl p-4 border ${theme.accentBorder} space-y-1`}>
            <p className={`text-sm font-bold ${theme.accentText}`}>
              Şu an: {previewPregnancy.weeks} Hafta {previewPregnancy.days} Günlük
            </p>
            <p className="text-xs text-slate-700">
              Tahmini Doğum Tarihi: <strong>{previewPregnancy.dueDateStr}</strong>
            </p>
            <p className="text-xs text-slate-600 tabular-nums">
              Doğuma kalan süre: {previewPregnancy.remainingDays} gün
            </p>
          </div>
        )}

        <button
          type="submit"
          className={`w-full min-h-[48px] py-3 rounded-xl text-white text-sm font-semibold ${theme.accentBg} ${theme.accentBgHover} active:scale-[0.99] transition-all`}
        >
          Bilgileri Kaydet
        </button>
      </form>

      {/* Right Column: Cloud Account & Data Management */}
      <div className="lg:col-span-5 space-y-4">
        {/* Cloud Sync Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 space-y-4">
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-xl ${theme.accentSoftBg} ${theme.accentText} flex items-center justify-center shrink-0`}>
              <Cloud className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">Bulut Eşitleme</h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Google hesabınızla giriş yaparak listelerinizi, harcamalarınızı ve notlarınızı tüm cihazlarınızda saklayabilirsiniz.
              </p>
            </div>
          </div>

          {!user ? (
            <button
              type="button"
              disabled={isSyncing}
              onClick={onSignIn}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Google ile Giriş Yap</span>
            </button>
          ) : (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {user.displayName || 'Google Hesabı'}
                </p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
                <p className="text-xs text-emerald-700 font-medium mt-1">
                  {cloudReady
                    ? 'Bulut eşitleme aktif'
                    : 'İlk aktarım bekleniyor'}
                </p>
              </div>

              {needsInitialCloudImport && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={onSyncLocalToCloud}
                  className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl text-white text-sm font-semibold ${theme.accentBg} ${theme.accentBgHover} disabled:opacity-60 flex items-center justify-center gap-2 transition-colors`}
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>{isSyncing ? 'Aktarılıyor...' : 'Mevcut Listeleri Buluta Aktar'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onSignOut}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Çıkış Yap</span>
              </button>
            </div>
          )}
        </div>

        {/* Data Management */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Veri Yönetimi</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {user && cloudReady
              ? 'Tüm işaretleriniz, girdiğiniz ücretler ve notlarınız hesabınızla otomatik olarak eşitlenir.'
              : 'Tüm işaretleriniz, girdiğiniz ücretler ve notlarınız cihazınızda otomatik olarak saklanır.'}
          </p>
          <button
            type="button"
            disabled={isSyncing}
            onClick={onRequestResetAll}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 disabled:opacity-60 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Tüm Verileri Varsayılana Sıfırla</span>
          </button>
        </div>
      </div>
    </div>
  );
}
