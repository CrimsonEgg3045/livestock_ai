import React, { useState } from 'react';
import {
  QrCode,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Droplets,
  Activity,
  ClipboardList,
  Search,
  Eye,
  Camera,
  Calendar,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { audioAlerts } from '../../utils/audioAlerts';

export const WorkerDashboard: React.FC = () => {
  const { animals, navigateTo, selectAnimal, setIsAppointmentModalOpen } = useLivestock();
  const { currentUser } = useAuth();
  const { t } = useLanguage();

  const [completedChores, setCompletedChores] = useState<string[]>(['chore-1']);
  const [activeBarn, setActiveBarn] = useState<string>('all');

  const chores = [
    { id: 'chore-1', title: t('Morning Water Trough Flush & Refill'), barn: t('Barn Alpha'), time: '06:30 AM', priority: 'routine' },
    { id: 'chore-2', title: t('Inspect Isolation Wing Tag #GM-304 (Fever Flagged)'), barn: t('Isolation Q1'), time: '07:15 AM', priority: 'urgent' },
    { id: 'chore-3', title: t('Feed Ration Delivery: High Fiber Silage Batch A'), barn: t('Barn Alpha & Beta'), time: '08:00 AM', priority: 'routine' },
    { id: 'chore-4', title: t('Scan QR Ear Tags for New Calves in Maternity Stall'), barn: t('Maternity 2'), time: '09:30 AM', priority: 'routine' },
    { id: 'chore-5', title: t('Verify IoT Battery on Pasture Herd'), barn: t('Pasture South'), time: '11:00 AM', priority: 'routine' },
  ];

  const toggleChore = (id: string) => {
    if (completedChores.includes(id)) {
      setCompletedChores(completedChores.filter(c => c !== id));
    } else {
      setCompletedChores([...completedChores, id]);
      audioAlerts.playChime('success');
    }
  };

  const criticalAnimals = animals.filter(a => a.status === 'critical' || a.status === 'observation');

  return (
    <div className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* 1. Worker Header Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-mauve-500/10">
        <div className="space-y-3">
          <div className="linear-kicker text-xs font-semibold">
            <ClipboardList className="w-4 h-4 text-amber-400" />
            <span>{t('Today’s field work')}</span>
            <span className="text-mauve-500">|</span>
            <span className="text-white">{currentUser?.name || 'Marcus Vance'}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-heading font-extrabold text-white tracking-tight">
            {t('Daily herd rounds')}
          </h1>
          <p className="text-sm text-mauve-300 max-w-xl">
            {t('Scan ear tags, complete barn tasks, and flag animals that need attention.')}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => navigateTo('qr-scanner')}
            className="btn-primary-agri py-3 px-6 text-xs font-bold flex items-center gap-2"
          >
            <QrCode className="w-4 h-4" />
            <span>{t('Scan an ear tag')}</span>
          </button>

          <button
            onClick={() => setIsAppointmentModalOpen(true)}
            className="btn-secondary-mauve py-3 px-4 text-xs font-bold flex items-center gap-2 text-emerald-300 border-emerald-500/40"
          >
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span>{t('Request Vet Visit')}</span>
          </button>
        </div>
      </div>

      {/* 2. Quick Operations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Rapid QR Card */}
        <div
          onClick={() => navigateTo('qr-scanner')}
          className="glass-panel glass-panel-hover p-6 rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/40 to-plum-950 cursor-pointer space-y-4 group"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-lg text-white group-hover:text-emerald-300">
              {t('Rapid QR Tag Scanner')}
            </h3>
            <p className="text-xs text-mauve-300 mt-1">
              {t('Point phone or tablet camera at ear tag to pull up full biometric medical profile instantly.')}
            </p>
          </div>
          <span className="text-xs text-emerald-400 font-bold flex items-center gap-1 group-hover:underline">
            {t('Open Camera Scanner')} <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* AI Camera Triage */}
        <div
          onClick={() => navigateTo('ai-vision')}
          className="glass-panel glass-panel-hover p-6 rounded-2xl border border-purple-500/40 bg-gradient-to-br from-purple-950/40 to-plum-950 cursor-pointer space-y-4 group"
        >
          <div className="w-12 h-12 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Camera className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-lg text-white group-hover:text-purple-300">
              {t('AI Vision Wound & Coat Check')}
            </h3>
            <p className="text-xs text-mauve-300 mt-1">
              {t('Take photos of skin lesions, hoof posture, or eye discharge to run on-device computer vision diagnosis.')}
            </p>
          </div>
          <span className="text-xs text-purple-300 font-bold flex items-center gap-1 group-hover:underline">
            {t('Analyze with AI')} <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>

      </div>

      {/* 3. Main Split: Daily Chores vs Watchlist Animals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Daily Chore Checklist */}
        <div className="lg:col-span-7 space-y-4">
          <div className="glass-panel p-6 rounded-2xl border border-mauve-500/30 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-mauve-500/20">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-amber-400" />
                <h2 className="text-lg font-heading font-bold text-white">{t('Daily Barn & Feeding Checklist')}</h2>
              </div>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-950/50 px-3 py-1 rounded-full border border-emerald-500/30">
                {completedChores.length} / {chores.length} {t('Completed')}
              </span>
            </div>

            <div className="space-y-3">
              {chores.map((chore) => {
                const isDone = completedChores.includes(chore.id);
                return (
                  <div
                    key={chore.id}
                    onClick={() => toggleChore(chore.id)}
                    className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      isDone
                        ? 'bg-emerald-950/20 border-emerald-500/40 text-mauve-400'
                        : 'bg-plum-950/80 border-mauve-500/20 text-white hover:border-amber-500/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                          isDone ? 'bg-emerald-500 text-plum-950 font-bold' : 'border border-mauve-500/40'
                        }`}
                      >
                        {isDone && <CheckCircle2 className="w-4 h-4 stroke-[3]" />}
                      </div>
                      <div>
                        <span className={`text-xs font-bold block ${isDone ? 'line-through text-mauve-400' : 'text-white'}`}>
                          {chore.title}
                        </span>
                        <span className="text-[11px] text-mauve-400">
                          {chore.barn} • {t('Scheduled')} {chore.time}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                        chore.priority === 'urgent'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
                          : 'bg-mauve-500/10 text-mauve-300 border-mauve-500/20'
                      }`}
                    >
                      {t(chore.priority)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: High Attention Watchlist Animals */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-panel p-6 rounded-2xl border border-mauve-500/30 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-mauve-500/20">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
                <h2 className="text-base font-heading font-bold text-white">{t('Observation Watchlist')}</h2>
              </div>
              <span className="text-xs text-rose-400 font-mono font-bold">
                {criticalAnimals.length} {t('Animals')}
              </span>
            </div>

            <div className="space-y-3">
              {criticalAnimals.map((animal) => (
                <div
                  key={animal.id}
                  onClick={() => {
                    selectAnimal(animal.id);
                    navigateTo('animal-detail', animal.id);
                  }}
                  className="p-3.5 rounded-xl bg-plum-950/80 hover:bg-plum-900 border border-mauve-500/20 hover:border-emerald-500/40 cursor-pointer flex items-center justify-between transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={animal.photoUrl}
                      alt={animal.name}
                      className="w-10 h-10 rounded-xl object-cover border border-mauve-500/30"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h4 className="text-xs font-bold text-white group-hover:text-emerald-300">
                        {animal.name}
                      </h4>
                      <span className="text-[10px] text-mauve-400 font-mono">
                        {t('Tag:')} {animal.tagNumber} • {animal.penLocation}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                      animal.status === 'critical'
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    {t(animal.status)}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => navigateTo('dashboard')}
              className="w-full btn-secondary-mauve py-2.5 text-xs font-bold text-center"
            >
              {t('View Full Herd Roster →')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
