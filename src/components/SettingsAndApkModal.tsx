import React, { useState } from 'react';
import {
  Check,
  Clock,
  Download,
  Eye,
  Lock,
  Settings,
  Smartphone,
  Tv,
  X,
} from 'lucide-react';
import type { AspectMode, Channel, PlayerSettings } from '../types/iptv';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SettingsAndApkModalProps {
  initialTab?: 'player' | 'parental' | 'apk';
  settings: PlayerSettings;
  onUpdateSettings: (patch: Partial<PlayerSettings>) => void;
  groups: string[];
  hiddenChannels: Channel[];
  onUnhideChannel: (channelId: string) => void;
  onClose: () => void;
}

export const SettingsAndApkModal: React.FC<SettingsAndApkModalProps> = ({
  initialTab = 'player',
  settings,
  onUpdateSettings,
  groups,
  hiddenChannels,
  onUnhideChannel,
  onClose,
}) => {
  const [tab, setTab] = useState<'player' | 'parental' | 'apk'>(initialTab);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  const handleDownloadApkKit = async () => {
    setDownloadingZip(true);
    setZipError(null);
    try {
      const res = await fetch('/api/export-android-zip', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!res.ok) {
        throw new Error(`Server mengembalikan HTTP ${res.status}`);
      }
      const buffer = await res.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      // Verify standard ZIP magic header: PK\x03\x04
      if (
        bytes.length < 22 ||
        bytes[0] !== 0x50 ||
        bytes[1] !== 0x4b ||
        bytes[2] !== 0x03 ||
        bytes[3] !== 0x04
      ) {
        throw new Error('Respons bukan file ZIP yang valid. Muat ulang halaman lalu coba lagi.');
      }
      const blob = new Blob([buffer], { type: 'application/zip' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'TiviStream-Android-APK-Kit.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch (err) {
      setZipError(
        err instanceof Error ? err.message : 'Gagal mengunduh TiviStream-Android-APK-Kit.zip'
      );
    } finally {
      setDownloadingZip(false);
    }
  };

  const toggleGroupLock = (group: string) => {
    const exists = settings.lockedGroups.includes(group);
    onUpdateSettings({
      lockedGroups: exists
        ? settings.lockedGroups.filter((g) => g !== group)
        : [...settings.lockedGroups, group],
    });
  };

  const downloadCapacitorConfig = () => {
    const config = {
      appId: 'com.tivistream.iptv',
      appName: 'TiviStream',
      webDir: 'dist',
      server: {
        androidScheme: 'https',
        cleartext: true,
      },
      android: {
        allowMixedContent: true,
      },
    };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'capacitor.config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const apkBuildSteps = `npm install
npm install @capacitor/core@^7.0.0 @capacitor/cli@^7.0.0 @capacitor/android@^7.0.0
npm run build
npx cap add android
node scripts/configure-android.mjs
npx cap sync android
cd android && ./gradlew assembleDebug`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-[#0D1320] border border-slate-800 flex flex-col overflow-hidden">
        <header className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <Settings className="w-5 h-5 text-sky-400" />
            <h2 className="font-display text-base font-semibold text-white">
              Player Settings & App Install
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="px-6 pt-4 flex items-center gap-2 border-b border-slate-800 pb-3 shrink-0">
          {(
            [
              { id: 'player', label: 'Playback & Appearance' },
              { id: 'parental', label: 'Parental & Hidden' },
              { id: 'apk', label: 'Install App / Android APK' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white bg-[#080C14]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto tivi-scroll p-6 space-y-6">
          {tab === 'player' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">
                    Aspect Ratio
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['contain', 'cover', 'fill', '4:3'] as AspectMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onUpdateSettings({ aspectMode: mode })}
                        className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                          settings.aspectMode === mode
                            ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                            : 'bg-[#080C14] border-slate-800 text-slate-400'
                        }`}
                      >
                        {mode === 'contain' ? 'Fit' : mode === 'cover' ? 'Zoom' : mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">
                    Clock Format
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['24h', '12h'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => onUpdateSettings({ clockFormat: fmt })}
                        className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                          settings.clockFormat === fmt
                            ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                            : 'bg-[#080C14] border-slate-800 text-slate-400'
                        }`}
                      >
                        {fmt === '24h' ? '24-Hour (23:30)' : '12-Hour (11:30 PM)'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-2">
                  Sleep Timer
                </label>
                <div className="flex flex-wrap gap-2">
                  {[null, 15, 30, 60, 90].map((mins) => (
                    <button
                      key={String(mins)}
                      type="button"
                      onClick={() => onUpdateSettings({ sleepTimerMinutes: mins })}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer ${
                        settings.sleepTimerMinutes === mins
                          ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                          : 'bg-[#080C14] border-slate-800 text-slate-400'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {mins === null ? 'Off' : `${mins} min`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-800">
                <label className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[#080C14] border border-slate-800 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-slate-200">
                      Show Channel Numbers
                    </p>
                    <p className="text-xs text-slate-400">
                      Display tabular 3-digit channel numbers in TV Guide and OSD
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showChannelNumbers}
                    onChange={(e) =>
                      onUpdateSettings({ showChannelNumbers: e.target.checked })
                    }
                    className="w-4 h-4 accent-sky-500"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[#080C14] border border-slate-800 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-slate-200">
                      Default CORS Proxy Routing
                    </p>
                    <p className="text-xs text-slate-400">
                      Automatically route IPTV streams through /api/proxy to avoid browser CORS errors
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.defaultProxy}
                    onChange={(e) => onUpdateSettings({ defaultProxy: e.target.checked })}
                    className="w-4 h-4 accent-sky-500"
                  />
                </label>
              </div>
            </div>
          )}

          {tab === 'parental' && (
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Parental Lock PIN
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={settings.parentalPin}
                  onChange={(e) => onUpdateSettings({ parentalPin: e.target.value })}
                  className="w-44 h-10 px-3 rounded-lg bg-[#080C14] border border-slate-800 font-mono-tabular text-sm text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-300 mb-2">
                  Lock Categories with PIN
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {groups.map((grp) => {
                    const locked = settings.lockedGroups.includes(grp);
                    return (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => toggleGroupLock(grp)}
                        className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                          locked
                            ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                            : 'bg-[#080C14] border-slate-800 text-slate-300'
                        }`}
                      >
                        <span className="truncate">{grp}</span>
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-300 mb-2">
                  Hidden Channels ({hiddenChannels.length})
                </h3>
                {hiddenChannels.length === 0 ? (
                  <p className="text-xs text-slate-500">No hidden channels.</p>
                ) : (
                  <div className="space-y-1.5">
                    {hiddenChannels.map((ch) => (
                      <div
                        key={ch.id}
                        className="px-3 py-2 rounded-lg bg-[#080C14] border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <span className="text-xs text-slate-200 truncate">{ch.name}</span>
                        <button
                          type="button"
                          onClick={() => onUnhideChannel(ch.id)}
                          className="text-xs text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Restore
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'apk' && (
            <div className="space-y-5">
              {/* PWA Instant Install */}
              <div className="p-4 rounded-xl bg-[#080C14] border border-slate-800 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Smartphone className="w-5 h-5 text-sky-400 mt-0.5 shrink-0" />
                    <div>
                      <h3 className="font-display text-sm font-semibold text-white">
                        Install as Standalone App (Android / Desktop / iOS)
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        Install TiviStream directly onto your home screen or TV launcher with fullscreen playback and zero browser bars.
                      </p>
                    </div>
                  </div>
                </div>

                {isInstalled ? (
                  <div className="inline-flex items-center gap-2 text-xs text-emerald-400">
                    <Check className="w-4 h-4" />
                    Running in installed standalone app mode
                  </div>
                ) : isInstallable ? (
                  <button
                    type="button"
                    onClick={install}
                    className="min-h-[42px] px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Install TiviStream App Now
                  </button>
                ) : isIOS ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowIOSGuide((v) => !v)}
                      className="min-h-[40px] px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer"
                    >
                      Show iPhone / iPad Install Steps
                    </button>
                    {showIOSGuide && (
                      <p className="text-xs text-slate-300 leading-relaxed bg-slate-900 p-3 rounded-lg border border-slate-800">
                        1. Tap the <strong>Share</strong> button in Safari.<br />
                        2. Scroll down and tap <strong>Add to Home Screen</strong>.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Open your browser menu (Chrome/Edge) and select <strong>Install TiviStream</strong> or <strong>Add to Home screen</strong>.
                  </p>
                )}
              </div>

              {/* Native Android TV APK Packaging */}
              <div className="p-4 rounded-xl bg-[#080C14] border border-slate-800 space-y-4">
                <div className="flex items-start gap-3">
                  <Tv className="w-5 h-5 text-sky-400 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-display text-sm font-semibold text-white">
                      Auto-Build APK via GitHub Actions (Android & Android TV)
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Workflow <code className="text-sky-300">.github/workflows/build-apk.yml</code>, <code className="text-sky-300">capacitor.config.json</code>, dan skrip Android TV (<code className="text-sky-300">scripts/configure-android.mjs</code>) sudah terpasang di proyek ini.
                    </p>
                  </div>
                </div>

                <ol className="space-y-1.5 text-xs text-slate-300 list-decimal list-inside bg-slate-900/70 p-3.5 rounded-lg border border-slate-800/80 leading-relaxed">
                  <li>
                    Push proyek ini ke repository GitHub Anda (atau unduh ZIP di bawah lalu unggah ke GitHub).
                  </li>
                  <li>
                    Buka tab <strong>Actions → Build TiviStream Android APK</strong> (jalan otomatis saat push, atau klik <strong>Run workflow</strong> untuk memilih <em>debug</em> / <em>release</em>).
                  </li>
                  <li>
                    Tunggu ~2–3 menit hingga build selesai, lalu unduh file <code className="text-sky-300">TiviStream-IPTV-*.apk</code> dari <strong>Artifacts</strong> atau <strong>GitHub Releases</strong>.
                  </li>
                  <li>
                    Install langsung di HP Android, Tablet, atau Android TV / Google TV Anda.
                  </li>
                </ol>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={downloadingZip}
                    onClick={handleDownloadApkKit}
                    className="min-h-[42px] px-4 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    {downloadingZip
                      ? 'Menyiapkan ZIP…'
                      : 'Download TiviStream-Android-APK-Kit.zip'}
                  </button>
                  <button
                    type="button"
                    onClick={downloadCapacitorConfig}
                    className="min-h-[42px] px-4 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-sky-400" />
                    capacitor.config.json
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(apkBuildSteps);
                      setCopiedCmd(true);
                      setTimeout(() => setCopiedCmd(false), 2000);
                    }}
                    className="min-h-[42px] px-4 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
                  >
                    {copiedCmd ? 'Copied Commands' : 'Copy Local Build Commands'}
                  </button>
                </div>

                {zipError && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                    {zipError}
                  </p>
                )}

                <pre className="p-3 rounded-lg bg-black/70 border border-slate-800 font-mono-tabular text-[11px] text-slate-300 overflow-x-auto">
                  {apkBuildSteps}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
