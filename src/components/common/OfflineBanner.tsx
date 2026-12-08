import React from 'react';
import { WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';

export const OfflineBanner: React.FC = () => {
  const { isOffline, syncQueue, syncNow, toggleOffline } = useLivestock();
  const { t } = useLanguage();

  if (!isOffline && syncQueue.length === 0) return null;

  return (
    <div className="bg-amber-950/90 border-b border-amber-500/40 text-amber-200 px-4 py-2 text-xs backdrop-blur-md sticky top-16 sm:top-20 z-30 shadow-md animate-fadeIn">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <WifiOff className="w-4 h-4 text-amber-400 animate-pulse" />
          <span className="font-bold text-white">{t('Rural Low-Bandwidth Mode Active:')}</span>
          <span>
            {t('Working completely offline. All scans, notes, and records are cached in your device’s local database.')}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {syncQueue.length > 0 ? (
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-amber-500/30 text-amber-300 font-mono font-bold border border-amber-500/40">
                {syncQueue.length} {syncQueue.length === 1 ? t('Action') : t('Actions')} {t('Queued')}
              </span>
              <button
                onClick={syncNow}
                className="flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-500 text-plum-950 font-bold hover:bg-amber-400 transition-colors shadow"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('Sync to Cloud Now')}</span>
              </button>
            </div>
          ) : (
            <span className="flex items-center gap-1 text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t('Local Cache Synchronized')}</span>
            </span>
          )}

          <button
            onClick={toggleOffline}
            className="text-[11px] underline text-amber-300 hover:text-white"
          >
            {isOffline ? t('Switch Online') : t('Dismiss')}
          </button>
        </div>
      </div>
    </div>
  );
};
