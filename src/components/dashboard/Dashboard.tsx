import React, { useState, useRef } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Flame,
  Plus,
  QrCode,
  Search,
  Sparkles,
  Stethoscope,
  TrendingUp,
  ChevronRight,
  BellRing,
  Check,
  Calendar,
  Database,
  Loader2,
  FileSpreadsheet,
  UploadCloud,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import { AnimalSpecies, HealthStatus } from '../../types/livestock';
import { audioAlerts } from '../../utils/audioAlerts';
import { exportAllAnimalsToCSV } from '../../utils/csvAuditExport';
import { CsvTransferModal } from '../common/CsvTransferModal';

export const Dashboard: React.FC = () => {
  const {
    animals,
    selectAnimal,
    navigateTo,
    resolveAlert,
    setIsAppointmentModalOpen,
    importAllAnimals,
  } = useLivestock();

  const [isCsvTransferModalOpen, setIsCsvTransferModalOpen] = useState(false);
  const { t } = useLanguage();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const herdSectionRef = useRef<HTMLDivElement>(null);

  const focusHerdStatus = (status: 'all' | 'healthy' | 'observation' | 'critical') => {
    setSelectedStatus(status);
    setSelectedSpecies('all');
    setSearchQuery('');
    audioAlerts.playChime('click');
    herdSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error' | 'idle';
    message: string;
  }>({ type: 'idle', message: '' });

  const handleImportAllToSupabase = async () => {
    setIsImporting(true);
    setImportStatus({ type: 'idle', message: '' });
    try {
      const res = await importAllAnimals();
      if (res.successCount > 0) {
        setImportStatus({
          type: 'success',
          message: t('Successfully imported {{count}} animals to Supabase!', { count: res.successCount }),
        });
      } else {
        setImportStatus({
          type: 'error',
          message: res.error ? t(res.error) : t('Failed to import animals into Supabase.'),
        });
      }
    } catch (err: any) {
      setImportStatus({
        type: 'error',
        message: err.message ? t(err.message) : t('Error occurred while importing animals.'),
      });
    } finally {
      setIsImporting(false);
      setTimeout(() => {
        setImportStatus({ type: 'idle', message: '' });
      }, 6000);
    }
  };

  // Stats
  const totalAnimals = animals.length;
  const healthyCount = animals.filter((a) => a.status === 'healthy').length;
  const observationCount = animals.filter((a) => a.status === 'observation').length;
  const criticalCount = animals.filter((a) => a.status === 'critical').length;
  const quarantineCount = animals.filter((a) => a.status === 'quarantine').length;

  const avgHealthScore = Math.round(
    animals.reduce((acc, a) => acc + a.healthScore, 0) / (totalAnimals || 1)
  );

  // Active alerts across all animals
  const activeAlerts = animals.flatMap((a) =>
    a.recentAlerts
      .filter((alt) => alt.status === 'active')
      .map((alt) => ({ ...alt, animalSpecies: a.species, animalPhoto: a.photoUrl }))
  );

  // Filtered animals
  const filteredAnimals = animals.filter((animal) => {
    const matchesSearch =
      animal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      animal.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      animal.tagNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      animal.penLocation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      animal.breed.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSpecies = selectedSpecies === 'all' || animal.species === selectedSpecies;
    const matchesStatus = selectedStatus === 'all' || animal.status === selectedStatus;

    return matchesSearch && matchesSpecies && matchesStatus;
  });

  const getStatusBadge = (status: HealthStatus) => {
    switch (status) {
      case 'healthy':
        return <span className="pill-badge-green text-xs">{t('Healthy')}</span>;
      case 'observation':
        return <span className="pill-badge-amber text-xs">{t('Observation')}</span>;
      case 'critical':
        return <span className="pill-badge-red text-xs animate-pulse">{t('Critical Alert')}</span>;
      case 'quarantine':
        return <span className="pill-badge text-xs bg-purple-900/60 text-purple-300 border-purple-500/50">{t('Quarantine')}</span>;
    }
  };

  const getSpeciesLabel = (species: AnimalSpecies) => {
    switch (species) {
      case 'cattle':
        return t('Beef Cattle');
      case 'dairy':
        return t('Dairy Cow');
      case 'sheep':
        return t('Sheep');
      case 'goat':
        return t('Goat');
      case 'swine':
        return t('Swine');
      case 'equine':
        return t('Horse');
    }
  };

  return (
    <div className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn relative">
      
      {/* 1. Header Banner & Quick Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-mauve-500/10">
        <div className="space-y-3">
          <div className="linear-kicker">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-xs font-semibold text-emerald-300">GM-240-USA</span>
            <span className="text-mauve-500/50">|</span>
            <span className="text-xs font-semibold text-mauve-300">Green Meadows Dairy & Ranch</span>
          </div>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl text-white tracking-tight">
            {t('dashboard')}
          </h1>
          <p className="text-sm text-mauve-400 max-w-xl leading-relaxed">
            {t('Health status, recent alerts, and animal records at a glance.')}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">          <button
            onClick={() => setIsCsvTransferModalOpen(true)}
            id="dashboard-transfer-csv-supabase-btn"
            title={t('Transfer herd CSV dataset or upload custom CSV to Supabase')}
            className="flex items-center gap-2 bg-white/[0.035] hover:bg-white/[0.065] text-mauve-200 border border-white/[0.09] py-2.5 px-4 rounded-[10px] text-sm font-semibold transition-colors group"
          >
            <UploadCloud className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
            <span>{t('Import herd CSV')}</span>
          </button>

          <button
            onClick={() => {
              exportAllAnimalsToCSV(animals);
              audioAlerts.playChime('success');
            }}
            id="dashboard-export-csv-audit-btn"
            title={t('Export all herd animal data to CSV audit log')}
            className="flex items-center gap-2 bg-plum-900/50 hover:bg-plum-800 text-mauve-200 border border-mauve-500/20 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all backdrop-blur-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>{t('Export CSV Audit')}</span>
          </button>

          <button
            onClick={() => setIsAppointmentModalOpen(true)}
            id="dashboard-book-appointment-btn"
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500/30 hover:to-teal-500/30 text-emerald-300 border border-emerald-500/40 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all backdrop-blur-sm shadow-[0_0_15px_rgba(52,211,153,0.15)]"
          >
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span>{t('Book Vet (Supabase)')}</span>
          </button>

          <button
            onClick={() => navigateTo('onboarding')}
            className="flex items-center gap-2 bg-plum-900/50 hover:bg-plum-800 text-mauve-200 border border-mauve-500/20 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all backdrop-blur-sm"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>{t('Register Animal / Herd')}</span>
          </button>

          <button
            onClick={() => navigateTo('qr-scanner')}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-plum-950 py-2.5 px-5 rounded-xl text-sm font-black uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(52,211,153,0.3)]"
          >
            <QrCode className="w-4 h-4" />
            <span>{t('scanQR')}</span>
          </button>
        </div>
      </div>

      {/* 2. Top Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI 1: Total Herd */}
        <button
          type="button"
          onClick={() => focusHerdStatus('all')}
          className={`text-left p-6 rounded-3xl bg-gradient-to-br from-plum-900/40 to-plum-950 border backdrop-blur-xl relative overflow-hidden group hover:border-emerald-500/40 hover:-translate-y-0.5 transition-all cursor-pointer ${
            selectedStatus === 'all' ? 'border-emerald-500/35 ring-1 ring-emerald-500/20' : 'border-mauve-500/10'
          }`}
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-[50px] group-hover:bg-emerald-500/10 transition-colors pointer-events-none" />
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-mauve-400 uppercase tracking-widest">{t('Total Herd Size')}</span>
            <div className="w-8 h-8 rounded-xl bg-plum-800/50 border border-mauve-500/10 flex items-center justify-center text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-black text-4xl text-white mb-2">{totalAnimals}</p>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 inline-flex px-2 py-1 rounded-md">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{t('100% Tagged & Scannable')}</span>
          </div>
        </button>

        {/* KPI 2: Average Health Score */}
        <button
          type="button"
          onClick={() => focusHerdStatus('healthy')}
          className={`text-left p-6 rounded-3xl bg-gradient-to-br from-plum-900/40 to-plum-950 border backdrop-blur-xl shadow-[0_0_20px_rgba(52,211,153,0.05)] relative overflow-hidden hover:border-emerald-400/50 hover:-translate-y-0.5 transition-all cursor-pointer ${
            selectedStatus === 'healthy' ? 'border-emerald-400/60 ring-1 ring-emerald-400/30' : 'border-emerald-500/20'
          }`}
        >
          <div className="absolute bottom-0 right-0 w-32 h-32 bg-emerald-500/10 blur-[50px] pointer-events-none" />
          <div className="flex items-center justify-between mb-4 relative z-10">
            <span className="text-xs font-bold text-emerald-400/80 uppercase tracking-widest">{t('Herd Health Score')}</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 relative z-10 mb-2">
            <p className="font-heading font-black text-4xl text-emerald-300">{avgHealthScore}</p>
            <span className="text-sm text-emerald-500/50 font-bold uppercase tracking-widest">/ 100</span>
          </div>
          <p className="text-xs text-mauve-300 font-medium relative z-10">
            <span className="text-emerald-400">{healthyCount} {t('healthy')}</span>, {observationCount} {t('observation')}
          </p>
        </button>

        {/* KPI 3: Under Observation */}
        <button
          type="button"
          onClick={() => focusHerdStatus('observation')}
          className={`text-left p-6 rounded-3xl bg-gradient-to-br from-plum-900/40 to-plum-950 border backdrop-blur-xl relative overflow-hidden group hover:border-amber-500/50 hover:-translate-y-0.5 transition-all cursor-pointer ${
            selectedStatus === 'observation' ? 'border-amber-400/60 ring-1 ring-amber-400/30' : 'border-amber-500/20'
          }`}
        >
          <div className="absolute top-1/2 right-0 -translate-y-1/2 w-32 h-32 bg-amber-500/5 blur-[50px] group-hover:bg-amber-500/10 transition-colors pointer-events-none" />
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-amber-500/80 uppercase tracking-widest">{t('Under Observation')}</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-black text-4xl text-amber-400 mb-2">{observationCount}</p>
          <p className="text-xs text-amber-200/50 font-medium">
            {quarantineCount > 0 ? `${quarantineCount} ${t('in isolation stall')}` : t('Requires daily checkup')}
          </p>
        </button>

        {/* KPI 4: Critical Alerts */}
        <button
          type="button"
          onClick={() => focusHerdStatus('critical')}
          className={`text-left p-6 rounded-3xl bg-gradient-to-br from-plum-900/40 to-plum-950 border backdrop-blur-xl shadow-[0_0_20px_rgba(244,63,94,0.1)] relative overflow-hidden group hover:border-rose-500/60 hover:-translate-y-0.5 transition-all cursor-pointer ${
            selectedStatus === 'critical' ? 'border-rose-400/70 ring-1 ring-rose-400/30' : 'border-rose-500/30'
          }`}
        >
          <div className="absolute top-0 left-0 w-32 h-32 bg-rose-500/10 blur-[50px] pointer-events-none" />
          <div className="flex items-center justify-between mb-4 relative z-10">
            <span className="text-xs font-bold text-rose-400 uppercase tracking-widest">{t('Critical Alerts')}</span>
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <BellRing className="w-4 h-4 animate-bounce" />
            </div>
          </div>
          <p className="font-heading font-black text-4xl text-rose-400 mb-2 relative z-10">{criticalCount}</p>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-300 bg-rose-500/10 inline-flex px-2 py-1 rounded-md relative z-10">
            <span>{t('Immediate vet triage assigned')}</span>
          </div>
        </button>
      </div>

      {/* 4. Active Urgent Alerts Panel (if any) */}
      {activeAlerts.length > 0 && (
        <div className="rounded-3xl bg-gradient-to-br from-rose-950/40 to-plum-950 border border-rose-500/30 p-6 sm:p-8 relative overflow-hidden shadow-[0_0_40px_rgba(244,63,94,0.1)]">
          <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 blur-[100px] pointer-events-none" />
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-rose-500/20 mb-6 relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-400 animate-pulse" />
              </div>
              <h3 className="font-heading font-bold text-sm text-white">
                {t('Urgent Physiological & Vision Alerts')} ({activeAlerts.length})
              </h3>
            </div>
            <span className="text-[11px] text-mauve-400">{t('Action Required by Attending Staff')}</span>
          </div>
          <div className="space-y-4 relative z-10">
            {activeAlerts.map((alert) => (
              <div
                key={alert.id}
                className="p-4 rounded-2xl bg-plum-900/60 border border-rose-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 backdrop-blur-md group hover:bg-plum-900/80 transition-colors shadow-sm hover:shadow-[0_0_15px_rgba(244,63,94,0.05)]"
              >
                <div className="flex items-start sm:items-center gap-4">
                  <div className="relative flex-shrink-0">
                    <img
                      src={alert.animalPhoto}
                      alt={alert.animalName}
                      className="w-12 h-12 rounded-xl object-cover border border-mauve-500/20 shadow-md"
                    />
                    {alert.severity === 'critical' && (
                      <div className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.8)] border-2 border-plum-950 animate-pulse" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 mb-0.5">
                      <span className="font-heading font-black text-sm text-white tracking-wide">{alert.animalName}</span>
                      <span className="font-mono text-[10px] font-bold text-mauve-500 uppercase tracking-widest">{alert.tagNumber}</span>
                      {alert.severity === 'critical' ? (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-rose-300 bg-rose-500/20 px-1.5 py-0.5 rounded border border-rose-500/30">
                          {t('Critical')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/30">
                          {t('Warning')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-mauve-200 font-medium leading-relaxed">{t(alert.message)}</p>
                    <p className="text-[10px] text-mauve-400 font-mono mt-1 opacity-70">
                      {t('Recorded:')} <span className="text-white">{alert.metricValue}</span> | {t('Threshold:')} <span className="text-white">{alert.threshold}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button
                    onClick={() => {
                      selectAnimal(alert.animalId);
                      navigateTo('vet-portal');
                    }}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-plum-800/80 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/20 hover:border-rose-500 py-2 px-4 rounded-xl text-xs font-bold transition-all"
                  >
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>{t('Triage')}</span>
                  </button>

                  <button
                    onClick={() => {
                      resolveAlert(alert.id);
                      audioAlerts.playChime('success');
                    }}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-plum-950 border border-emerald-500/30 py-2 px-4 rounded-xl text-xs font-bold transition-all"
                    title={t('Acknowledge & Resolve Alert')}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{t('Acknowledge')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Animal Filter & Search Bar */}
      <div ref={herdSectionRef} className="space-y-4 scroll-mt-24">
        <div className="flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-mauve-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-plum-900 border border-mauve-500/30 text-white placeholder-mauve-400 text-xs focus:outline-none focus:border-emerald-400 transition-colors shadow-inner"
            />
          </div>

          {/* Status Quick Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-plum-900 border border-mauve-500/30 text-xs">
            {['all', 'healthy', 'observation', 'critical', 'quarantine'].map((status) => (
              <button
                key={status}
                onClick={() => setSelectedStatus(status)}
                className={`px-3 py-1.5 rounded-lg font-semibold capitalize transition-all ${
                  selectedStatus === status
                    ? 'bg-plum-800 text-emerald-400 border border-emerald-500/40 shadow'
                    : 'text-mauve-400 hover:text-white'
                }`}
              >
                {t(status)}
              </button>
            ))}
          </div>
        </div>

        {/* Species Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <span className="text-xs font-bold text-mauve-400 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> {t('Species:')}
          </span>

          {[
            { id: 'all', label: t('All Species'), icon: '🐾' },
            { id: 'dairy', label: t('Dairy Cows'), icon: '🥛' },
            { id: 'cattle', label: t('Beef Cattle'), icon: '🐂' },
            { id: 'sheep', label: t('Sheep'), icon: '🐑' },
            { id: 'goat', label: t('Goats'), icon: '🐐' },
          ].map((sp) => (
            <button
              key={sp.id}
              onClick={() => setSelectedSpecies(sp.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                selectedSpecies === sp.id
                  ? 'bg-agri text-white border border-emerald-400/50 shadow-glow-green'
                  : 'bg-plum-850/80 text-mauve-300 border border-mauve-500/30 hover:border-mauve-400'
              }`}
            >
              <span>{sp.icon}</span>
              <span>{sp.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 6. Filtered Animal Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredAnimals.map((animal) => (
          <div
            key={animal.id}
            className="glass-panel glass-panel-hover rounded-2xl overflow-hidden flex flex-col justify-between group"
          >
            <div>
              {/* Photo & Status Badge */}
              <div className="relative h-44 overflow-hidden bg-plum-950">
                <img
                  src={animal.photoUrl}
                  alt={animal.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-plum-950 via-transparent to-black/40" />

                {/* Status Badge */}
                <div className="absolute top-3 left-3">
                  {getStatusBadge(animal.status)}
                </div>

                {/* Health Score Pill */}
                <div className="absolute top-3 right-3 font-mono font-bold text-xs px-2.5 py-1 rounded-full bg-plum-950/80 backdrop-blur-md border border-mauve-500/30 flex items-center gap-1">
                  <span className="text-[10px] text-mauve-400">{t('Score:')}</span>
                  <span
                    className={
                      animal.healthScore >= 85
                        ? 'text-emerald-400'
                        : animal.healthScore >= 65
                        ? 'text-amber-400'
                        : 'text-coral-fever'
                    }
                  >
                    {animal.healthScore}
                  </span>
                </div>

                {/* Bottom Photo Info */}
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                  <div>
                    <h3 className="font-heading font-bold text-base text-white leading-none">
                      {animal.name}
                    </h3>
                    <p className="text-[11px] text-mauve-300 font-mono mt-0.5">
                      {animal.tagNumber} • {getSpeciesLabel(animal.species)} • {animal.breed}
                    </p>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-plum-900/90 text-mauve-300 font-mono border border-mauve-500/30">
                    {animal.id}
                  </span>
                </div>
              </div>

              {/* Bio & Vitals Metrics */}
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-mauve-300 pb-2 border-b border-mauve-500/20">
                  <span>{t('Location:')}</span>
                  <span className="font-semibold text-white">{animal.penLocation}</span>
                </div>

                {/* Vitals / Biometrics Row */}
                {animal.vitals ? (
                  <div className="grid grid-cols-3 gap-2 font-mono text-center">
                    <div className="p-2 rounded-xl bg-plum-900/70 border border-mauve-500/20">
                      <p className="text-[10px] text-mauve-400">{t('HR')}</p>
                      <p className="text-xs font-bold text-emerald-400">{animal.vitals.heartRateBpm} {t('bpm')}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-plum-900/70 border border-mauve-500/20">
                      <p className="text-[10px] text-mauve-400">{t('Temp')}</p>
                      <p
                        className={`text-xs font-bold ${
                          animal.vitals.bodyTempC > 39.5 ? 'text-coral-fever' : 'text-white'
                        }`}
                      >
                        {animal.vitals.bodyTempC}°C
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-plum-900/70 border border-mauve-500/20">
                      <p className="text-[10px] text-mauve-400">{t('BCS')}</p>
                      <p className="text-xs font-bold text-amber-300">{animal.bcsScore}</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 font-mono text-center">
                    <div className="p-2 rounded-xl bg-plum-900/70 border border-mauve-500/20">
                      <p className="text-[10px] text-mauve-400">{t('Weight')}</p>
                      <p className="text-xs font-bold text-emerald-400">{animal.weightKg} {t('kg')}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-plum-900/70 border border-mauve-500/20">
                      <p className="text-[10px] text-mauve-400">{t('Age')}</p>
                      <p className="text-xs font-bold text-white">{animal.ageMonths} {t('mo')}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-plum-900/70 border border-mauve-500/20">
                      <p className="text-[10px] text-mauve-400">{t('BCS')}</p>
                      <p className="text-xs font-bold text-amber-300">{animal.bcsScore}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Card Footer Actions */}
            <div className="p-4 pt-0 space-y-2">
              <div className="grid grid-cols-1 gap-2">
                <button
                  onClick={() => {
                    selectAnimal(animal.id);
                    navigateTo('ai-vision', animal.id);
                  }}
                  className="btn-secondary-mauve text-xs py-1.5 px-2"
                  title={t('Run AI Vision Health Scan')}
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('AI Scan')}</span>
                </button>
              </div>

              <button
                onClick={() => {
                  selectAnimal(animal.id);
                  navigateTo('animal-detail', animal.id);
                }}
                className="w-full btn-primary-agri text-xs py-2 rounded-xl"
              >
                <span>{t('viewDetails')}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredAnimals.length === 0 && (
        <div className="p-12 text-center rounded-2xl bg-plum-900 border border-mauve-500/30 space-y-3">
          <Activity className="w-12 h-12 text-mauve-400 mx-auto" />
          <h3 className="font-heading font-bold text-lg text-white">{t('No Animals Found')}</h3>
          <p className="text-xs text-mauve-300 max-w-sm mx-auto">
            {t('No livestock match your current search and filter criteria. Try resetting filters or adding a new animal.')}
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedSpecies('all');
              setSelectedStatus('all');
            }}
            className="btn-secondary-mauve text-xs"
          >
            {t('Reset All Filters')}
          </button>
        </div>
      )}

      {/* CSV Transfer Modal to Supabase */}
      <CsvTransferModal
        isOpen={isCsvTransferModalOpen}
        onClose={() => setIsCsvTransferModalOpen(false)}
      />
    </div>
  );
};
