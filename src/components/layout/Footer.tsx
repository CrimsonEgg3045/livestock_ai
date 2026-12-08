import React from 'react';
import { Activity, PhoneCall, ShieldCheck, QrCode, Sparkles, Flame, Radio, HeartPulse, ExternalLink } from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';

export const Footer: React.FC = () => {
  const { navigateTo } = useLivestock();
  const { t } = useLanguage();

  return (
    <footer className="bg-plum-950 text-mauve-300 pt-20 pb-10 relative overflow-hidden mt-12 border-t border-mauve-500/10">
      {/* Top border glow effect */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent" />
      
      {/* Subtle background ambient light */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[300px] bg-emerald-500/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-0 translate-x-1/3 translate-y-1/3 w-[500px] h-[500px] bg-rose-500/5 blur-[150px] rounded-full pointer-events-none" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-12 lg:gap-8 mb-16">
          {/* Col 1: Brand & Overview (Spans 4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="flex items-center gap-3 cursor-pointer group w-fit" onClick={() => navigateTo('home')}>
              <div className="w-12 h-12 rounded-xl bg-[#d7e4c8] flex items-center justify-center border border-white/30 transition-colors group-hover:bg-white">
                <Activity className="w-6 h-6 text-[#294b30]" />
              </div>
              <span className="font-heading font-bold text-3xl text-white tracking-tight">
                LiveStock
              </span>
            </div>
            <p className="text-sm text-mauve-400 leading-relaxed pr-6">
              {t('A practical herd health workspace built for field teams, farm owners, and veterinarians—with reliable offline access when connectivity drops.')}
            </p>
            <div className="inline-flex items-center gap-2 text-[10px] text-emerald-400 font-bold uppercase tracking-widest bg-emerald-500/10 px-3 py-1.5 rounded border border-emerald-500/20 shadow-sm">
              <ShieldCheck className="w-4 h-4" />
              <span>{t('Offline-ready field records')}</span>
            </div>
          </div>

          {/* Col 2: Diagnostics & Modules (Spans 3 cols) */}
          <div className="lg:col-span-3">
            <h4 className="font-heading font-bold text-xs text-white uppercase tracking-widest mb-6 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              {t('Herd tools')}
            </h4>
            <ul className="space-y-4 text-sm font-medium">
              {[
                { id: 'ai-vision', icon: Sparkles, label: t('Camera health checks'), color: 'text-emerald-400' },
                { id: 'thermal', icon: Flame, label: t('Infrared Fever Hub'), color: 'text-amber-400' },
                { id: 'iot', icon: Radio, label: t('Sensors'), color: 'text-sky-400' },
                { id: 'qr-scanner', icon: QrCode, label: t('QR Generator'), color: 'text-mauve-300' },
                { id: 'vet-portal', icon: HeartPulse, label: t('Veterinary Portal'), color: 'text-rose-400' }
              ].map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => navigateTo(item.id as any)}
                    className="flex items-center gap-3 text-mauve-400 hover:text-white group w-full text-left transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-plum-900/50 border border-mauve-500/10 flex items-center justify-center group-hover:bg-plum-800 transition-colors">
                      <item.icon className={`w-3.5 h-3.5 ${item.color} opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all`} />
                    </div>
                    <span className="group-hover:translate-x-1 transition-transform">{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Field Emergency Hotline (Spans 3 cols) */}
          <div className="lg:col-span-3">
            <h4 className="font-heading font-bold text-xs text-white uppercase tracking-widest mb-6 flex items-center gap-2">
              <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
              {t('Urgent care')}
            </h4>
            <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-950/20 to-plum-900/40 border border-emerald-500/20 backdrop-blur-md shadow-[0_0_15px_rgba(52,211,153,0.05)] relative overflow-hidden group hover:border-emerald-500/40 transition-all cursor-pointer">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 blur-[40px] group-hover:bg-emerald-500/20 transition-all" />
              <div className="relative z-10">
                <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-2">
                  <PhoneCall className="w-3.5 h-3.5 animate-pulse" />
                  <span>{t('Veterinary emergency')}</span>
                </div>
                <p className="font-mono text-xl font-black text-white mb-2 tracking-tight group-hover:text-emerald-300 transition-colors">
                  {t('Contact your local vet')}
                </p>
                <p className="text-[11px] text-mauve-300/80 leading-relaxed font-medium">
                  {t('Use the appointment and case tools to share animal history before the visit.')}
                </p>
              </div>
            </div>
          </div>

          {/* Col 4: Rural Offline Architecture (Spans 2 cols) */}
          <div className="lg:col-span-2">
            <h4 className="font-heading font-bold text-xs text-white uppercase tracking-widest mb-6 flex items-center gap-2">
              <Radio className="w-3.5 h-3.5 text-emerald-400" />
              {t('Field access')}
            </h4>
            <div className="p-5 rounded-2xl bg-plum-900/30 border border-mauve-500/10 backdrop-blur-sm space-y-4 text-xs font-medium relative overflow-hidden">
              <div className="flex flex-col gap-1.5 relative z-10">
                <span className="text-mauve-500 uppercase tracking-widest text-[9px] font-bold">{t('Local Cache')}</span>
                <span className="text-emerald-400 flex items-center gap-1.5 font-bold"><Activity className="w-3.5 h-3.5"/> IndexedDB</span>
              </div>
              <div className="flex flex-col gap-1.5 relative z-10">
                <span className="text-mauve-500 uppercase tracking-widest text-[9px] font-bold">{t('Mesh Sync')}</span>
                <span className="text-white font-mono text-[11px]">BLE / LoRaWAN</span>
              </div>
              <div className="flex flex-col gap-1.5 relative z-10">
                <span className="text-mauve-500 uppercase tracking-widest text-[9px] font-bold">{t('Encryption')}</span>
                <span className="text-white font-mono text-[11px]">AES-256 GCM</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-mauve-500/10 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-mauve-400 font-medium">
          <p className="tracking-wide">
            © {new Date().getFullYear()} {t('LiveStock. Herd health workspace.')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            <span className="hover:text-emerald-400 cursor-pointer transition-colors flex items-center gap-1.5">{t('Privacy & GDPR')} <ExternalLink className="w-3 h-3 opacity-50"/></span>
            <span className="hover:text-emerald-400 cursor-pointer transition-colors flex items-center gap-1.5">{t('Data policy')} <ExternalLink className="w-3 h-3 opacity-50"/></span>
            <span className="hover:text-emerald-400 cursor-pointer transition-colors flex items-center gap-1.5">{t('Veterinary records')} <ExternalLink className="w-3 h-3 opacity-50"/></span>
          </div>
        </div>
      </div>
    </footer>
  );
};
