import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Download,
  Edit,
  FileSpreadsheet,
  Flame,
  Heart,
  Loader2,
  MapPin,
  QrCode,
  Radio,
  Scale,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Tag,
  Trash2,
  User,
  X,
  Zap,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import { QRCodeBadge } from './QRCodeBadge';
import { GrowthTracker } from './GrowthTracker';
import { generateAnimalPassportPDF } from '../../utils/pdfExport';
import { audioAlerts } from '../../utils/audioAlerts';
import { exportAllAnimalsToCSV } from '../../utils/csvAuditExport';
import { AnimalSpecies, HealthStatus } from '../../types/livestock';

export const AnimalProfile: React.FC = () => {
  const {
    animals,
    selectedAnimal,
    selectAnimal,
    navigateTo,
    records,
    vetCases,
    setIsAppointmentModalOpen,
    updateAnimal,
    deleteAnimal,
  } = useLivestock();
  const { t } = useLanguage();

  const [activeSubTab, setActiveSubTab] = useState<'ai_scans' | 'records' | 'prescriptions'>('ai_scans');
  const [isExportingPDF, setIsExportingPDF] = useState(false);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editSuccessMsg, setEditSuccessMsg] = useState('');
  const [editForm, setEditForm] = useState({
    name: '',
    tagNumber: '',
    species: 'cattle' as AnimalSpecies,
    breed: '',
    ageMonths: 24,
    weightKg: 500,
    status: 'healthy' as HealthStatus,
    penLocation: '',
    assignedVet: '',
  });

  // Delete Confirmation State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const openEditModal = () => {
    if (!selectedAnimal) return;
    setEditForm({
      name: selectedAnimal.name,
      tagNumber: selectedAnimal.tagNumber,
      species: selectedAnimal.species,
      breed: selectedAnimal.breed,
      ageMonths: selectedAnimal.ageMonths,
      weightKg: selectedAnimal.weightKg,
      status: selectedAnimal.status,
      penLocation: selectedAnimal.penLocation,
      assignedVet: selectedAnimal.assignedVet,
    });
    setEditSuccessMsg('');
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAnimal) return;
    setIsSavingEdit(true);
    try {
      const res = await updateAnimal(selectedAnimal.id, editForm);
      if (res.success) {
        setEditSuccessMsg(t('Animal record updated and synchronized with Supabase!'));
        setTimeout(() => {
          setIsEditModalOpen(false);
          setEditSuccessMsg('');
        }, 1200);
      } else {
        alert(res.error || t('Failed to update animal in Supabase'));
      }
    } catch (err: any) {
      alert(err.message || t('Error updating animal'));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteAnimal = async () => {
    if (!selectedAnimal) return;
    setIsDeleting(true);
    try {
      await deleteAnimal(selectedAnimal.id);
      setIsDeleteModalOpen(false);
      navigateTo('dashboard');
    } catch (err: any) {
      alert(err.message || t('Error deleting animal'));
    } finally {
      setIsDeleting(false);
    }
  };

  if (!selectedAnimal) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-white">
        <p>{t('No animal selected. Please return to the dashboard.')}</p>
        <button onClick={() => navigateTo('dashboard')} className="btn-primary-agri mt-4">
          {t('Return to Dashboard')}
        </button>
      </div>
    );
  }

  const handleExportPDF = async () => {
    setIsExportingPDF(true);
    audioAlerts.playChime('scan');
    try {
      await generateAnimalPassportPDF(selectedAnimal, records, vetCases);
      audioAlerts.playChime('success');
    } catch (e) {
      console.error('PDF export error:', e);
    } finally {
      setIsExportingPDF(false);
    }
  };

  const animalRecords = records.filter((r) => r.animalId === selectedAnimal.id);
  const animalCases = vetCases.filter((c) => c.animalId === selectedAnimal.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* 1. Top Breadcrumb & Animal Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-mauve-500/20">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigateTo('dashboard')}
            className="p-2 rounded-xl bg-plum-900 border border-mauve-500/30 text-mauve-300 hover:text-white hover:bg-plum-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-mauve-400">{t('Herd Registry')}</span>
              <span className="text-mauve-500">/</span>
              <span className="text-xs text-emerald-400 font-bold font-mono">{selectedAnimal.id}</span>
            </div>
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
              {selectedAnimal.name} ({selectedAnimal.tagNumber})
            </h1>
          </div>
        </div>

        {/* Quick Switch to Other Animals in Herd */}
        <div className="flex items-center gap-2">
          <label className="text-xs text-mauve-400 font-medium">{t('Switch Animal:')}</label>
          <select
            value={selectedAnimal.id}
            onChange={(e) => selectAnimal(e.target.value)}
            className="bg-plum-900 border border-mauve-500/40 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-emerald-400 font-mono"
          >
            {animals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} - {a.tagNumber} ({t(a.species)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. Hero Bio & Status Overview Card */}
      <div className="glass-panel rounded-3xl p-5 sm:p-8 relative overflow-hidden w-full">
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 lg:gap-8 items-center w-full">
          {/* Photo with status badge */}
          <div className="w-full lg:col-span-4 relative rounded-2xl overflow-hidden shadow-2xl border border-mauve-500/40 aspect-video lg:aspect-square bg-plum-950">
            <img
              src={selectedAnimal.photoUrl}
              alt={selectedAnimal.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-plum-950 via-transparent to-black/30" />

            <div className="absolute top-3 left-3">
              {selectedAnimal.status === 'healthy' && <span className="pill-badge-green">{t('Optimal Condition')}</span>}
              {selectedAnimal.status === 'observation' && <span className="pill-badge-amber">{t('Under Observation')}</span>}
              {selectedAnimal.status === 'critical' && <span className="pill-badge-red animate-pulse">{t('Critical Intervention')}</span>}
              {selectedAnimal.status === 'quarantine' && (
                <span className="pill-badge bg-purple-900/80 text-purple-300 border-purple-500/50">
                  {t('Quarantine Isolation')}
                </span>
              )}
            </div>

            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-end text-xs text-white">
              <span className="font-bold bg-agri/80 px-2.5 py-1 rounded text-emerald-200">
                {t('BCS:')} {selectedAnimal.bcsScore} / 9.0
              </span>
            </div>
          </div>

          {/* Details & Attributes */}
          <div className="w-full lg:col-span-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-mauve-500/20">
              <div>
                <span className="pill-badge mb-1.5 uppercase font-mono">{t(selectedAnimal.species)}</span>
                <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
                  {selectedAnimal.name}
                </h2>
                <p className="text-xs text-mauve-300 font-mono mt-0.5">
                  {t('Breed:')} {selectedAnimal.breed} • {t(selectedAnimal.gender).toUpperCase()} • {selectedAnimal.ageMonths} {t('Months Old')}
                </p>
              </div>

              {/* Health Score Dial / Badge */}
              <div className="p-3 sm:p-4 rounded-2xl bg-plum-950/80 border border-mauve-500/30 text-center min-w-[120px] sm:min-w-[140px]">
                <p className="text-[10px] uppercase tracking-wider text-mauve-400 font-bold">{t('Health Score')}</p>
                <p
                  className={`font-heading font-extrabold text-3xl sm:text-4xl ${
                    selectedAnimal.healthScore >= 80
                      ? 'text-emerald-400'
                      : selectedAnimal.healthScore >= 60
                      ? 'text-amber-400'
                      : 'text-coral-fever'
                  }`}
                >
                  {selectedAnimal.healthScore}
                  <span className="text-xs text-mauve-400 font-mono">/100</span>
                </p>
              </div>
            </div>

            {/* Meta Attributes Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-xs">
              <div className="p-3 rounded-xl bg-plum-900/80 border border-mauve-500/20">
                <span className="text-mauve-400 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" /> {t('Pen / Barn:')}
                </span>
                <p className="font-bold text-white mt-1">{selectedAnimal.penLocation}</p>
              </div>

              <div className="p-3 rounded-xl bg-plum-900/80 border border-mauve-500/20">
                <span className="text-mauve-400 flex items-center gap-1">
                  <Scale className="w-3.5 h-3.5 text-emerald-400" /> {t('Live Weight:')}
                </span>
                <p className="font-bold text-white mt-1">
                  {selectedAnimal.weightKg} {t('kg')} <span className="text-[10px] text-mauve-400 font-normal">({selectedAnimal.idealWeightKg} {t('target')})</span>
                </p>
              </div>

              <div className="p-3 rounded-xl bg-plum-900/80 border border-mauve-500/20">
                <span className="text-mauve-400 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" /> {t('D.O.B:')}
                </span>
                <p className="font-bold text-white mt-1 font-mono">{selectedAnimal.dob}</p>
              </div>

              <div className="p-3 rounded-xl bg-plum-900/80 border border-mauve-500/20">
                <span className="text-mauve-400 flex items-center gap-1">
                  <Stethoscope className="w-3.5 h-3.5 text-rose-400" /> {t('Supervising Vet:')}
                </span>
                <p className="font-bold text-white mt-1 truncate">{selectedAnimal.assignedVet}</p>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-2">
              <button
                onClick={openEditModal}
                id="animal-profile-edit-btn"
                className="btn-secondary-mauve text-xs py-2 px-3 sm:py-2.5 sm:px-4 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/10 font-bold"
              >
                <Edit className="w-4 h-4 text-emerald-400" />
                <span>{t('Edit Animal (Supabase)')}</span>
              </button>

              <button
                onClick={handleExportPDF}
                disabled={isExportingPDF}
                className="btn-primary-agri text-xs py-2 px-3 sm:py-2.5 sm:px-4"
              >
                <Download className="w-4 h-4" />
                <span>{isExportingPDF ? t('Generating Passport...') : t('generatePassport')}</span>
              </button>

              <button
                onClick={() => {
                  if (selectedAnimal) {
                    exportAllAnimalsToCSV([selectedAnimal]);
                    audioAlerts.playChime('success');
                  }
                }}
                id="export-single-animal-csv-btn"
                className="btn-secondary-mauve text-xs py-2 px-3 sm:py-2.5 sm:px-4 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/10 font-bold"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <span>{t('Export CSV Audit')}</span>
              </button>

              <button
                onClick={() => setIsAppointmentModalOpen(true)}
                className="btn-secondary-mauve text-xs py-2 px-3 sm:py-2.5 sm:px-4 text-teal-300 border-teal-500/40 hover:bg-teal-500/10"
              >
                <Calendar className="w-4 h-4 text-teal-400" />
                <span>{t('Book Vet Visit')}</span>
              </button>

              <button
                onClick={() => navigateTo('ai-vision', selectedAnimal.id)}
                className="btn-secondary-mauve text-xs py-2 px-3 sm:py-2.5 sm:px-4"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>{t('runAIScan')}</span>
              </button>

              <button
                onClick={() => navigateTo('vet-portal')}
                className="btn-secondary-mauve text-xs py-2 px-3 sm:py-2.5 sm:px-4"
              >
                <Stethoscope className="w-4 h-4 text-rose-400" />
                <span>{t('Clinical Triage')}</span>
              </button>

              <button
                onClick={() => setIsDeleteModalOpen(true)}
                id="animal-profile-delete-btn"
                className="btn-secondary-mauve text-xs py-2 px-3 sm:py-2.5 sm:px-4 text-red-400 border-red-500/30 hover:bg-red-500/10 ml-auto"
                title={t('Delete animal from Supabase')}
              >
                <Trash2 className="w-4 h-4 text-red-400" />
                <span>{t('Delete')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Real-time Telemetry Bio-Vitals Grid (only shown when collar sensor vitals are linked) */}
      {selectedAnimal.vitals && (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-sky-400 animate-pulse" />
            <h3 className="font-heading font-bold text-base sm:text-lg text-white">
              {t('Live Biometric & Sensor Telemetry')}
            </h3>
          </div>
          <span className="text-[10px] sm:text-xs text-mauve-400 font-mono">{t('Updated:')} {selectedAnimal.vitals.lastUpdated}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-4">
          {/* Metric 1: Heart Rate */}
          <div className="p-3 sm:p-4 rounded-2xl bg-plum-900 border border-mauve-500/30 text-center">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-agri/30 text-emerald-400 mx-auto flex items-center justify-center mb-1.5 sm:mb-2">
              <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-pulse" />
            </div>
            <p className="text-[10px] sm:text-[11px] text-mauve-400">{t('heartRate')}</p>
            <p className="font-heading font-bold text-lg sm:text-xl text-emerald-400 mt-0.5 sm:mt-1">
              {selectedAnimal.vitals.heartRateBpm}{' '}
              <span className="text-[10px] text-mauve-400 font-normal">{t('bpm')}</span>
            </p>
            <span className="text-[9px] sm:text-[10px] text-emerald-400 font-medium">{t('Norm (60-84)')}</span>
          </div>

          {/* Metric 2: Body Temperature */}
          <div className="p-3 sm:p-4 rounded-2xl bg-plum-900 border border-mauve-500/30 text-center">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-coral-fever/20 text-coral-fever mx-auto flex items-center justify-center mb-1.5 sm:mb-2">
              <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <p className="text-[10px] sm:text-[11px] text-mauve-400">{t('temperature')}</p>
            <p
              className={`font-heading font-bold text-lg sm:text-xl mt-0.5 sm:mt-1 ${
                selectedAnimal.vitals.bodyTempC > 39.5 ? 'text-coral-fever' : 'text-white'
              }`}
            >
              {selectedAnimal.vitals.bodyTempC}°C
            </p>
            <span
              className={`text-[9px] sm:text-[10px] font-medium ${
                selectedAnimal.vitals.bodyTempC > 39.5 ? 'text-coral-fever font-bold' : 'text-emerald-400'
              }`}
            >
              {selectedAnimal.vitals.bodyTempC > 39.5 ? t('FEVER') : t('Norm (38.0-39.3)')}
            </span>
          </div>

          {/* Metric 3: Rumination */}
          <div className="p-3 sm:p-4 rounded-2xl bg-plum-900 border border-mauve-500/30 text-center">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-500/20 text-amber-400 mx-auto flex items-center justify-center mb-1.5 sm:mb-2">
              <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <p className="text-[10px] sm:text-[11px] text-mauve-400">{t('rumination')}</p>
            <p className="font-heading font-bold text-lg sm:text-xl text-white mt-0.5 sm:mt-1">
              {selectedAnimal.vitals.ruminationMinutesPerDay}{' '}
              <span className="text-[10px] text-mauve-400 font-normal">{t('m/d')}</span>
            </p>
            <span className="text-[9px] sm:text-[10px] text-amber-400 font-medium">{t('Target > 450m')}</span>
          </div>

          {/* Metric 4: Respiration */}
          <div className="p-3 sm:p-4 rounded-2xl bg-plum-900 border border-mauve-500/30 text-center">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-sky-500/20 text-sky-400 mx-auto flex items-center justify-center mb-1.5 sm:mb-2">
              <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <p className="text-[10px] sm:text-[11px] text-mauve-400">{t('respiration')}</p>
            <p className="font-heading font-bold text-lg sm:text-xl text-white mt-0.5 sm:mt-1">
              {selectedAnimal.vitals.respirationRateBpm}{' '}
              <span className="text-[10px] text-mauve-400 font-normal">{t('bpm')}</span>
            </p>
            <span className="text-[9px] sm:text-[10px] text-emerald-400 font-medium">{t('Norm (18-30)')}</span>
          </div>

          {/* Metric 5: SpO2 */}
          <div className="p-3 sm:p-4 rounded-2xl bg-plum-900 border border-mauve-500/30 text-center">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-500/20 text-indigo-400 mx-auto flex items-center justify-center mb-1.5 sm:mb-2">
              <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <p className="text-[10px] sm:text-[11px] text-mauve-400">{t('Oxygen (SpO2)')}</p>
            <p className="font-heading font-bold text-lg sm:text-xl text-white mt-0.5 sm:mt-1">
              {selectedAnimal.vitals.spo2Percent}%
            </p>
            <span className="text-[9px] sm:text-[10px] text-emerald-400 font-medium">{t('Optimal > 95%')}</span>
          </div>

          {/* Metric 6: Activity Vitality */}
          <div className="p-3 sm:p-4 rounded-2xl bg-plum-900 border border-mauve-500/30 text-center">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-purple-500/20 text-purple-400 mx-auto flex items-center justify-center mb-1.5 sm:mb-2">
              <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <p className="text-[10px] sm:text-[11px] text-mauve-400">{t('activity')}</p>
            <p className="font-heading font-bold text-lg sm:text-xl text-white mt-0.5 sm:mt-1">
              {selectedAnimal.vitals.activityIndex}%
            </p>
            <span className="text-[9px] sm:text-[10px] text-purple-300 font-medium">{t('Active Grazing')}</span>
          </div>
        </div>
      </div>
      )}

      {/* 4. Side-by-Side QR Studio & Growth Curve */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 lg:gap-8 w-full">
        <div className="w-full lg:col-span-5">
          <QRCodeBadge animal={selectedAnimal} />
        </div>
        <div className="w-full lg:col-span-7">
          <GrowthTracker animal={selectedAnimal} />
        </div>
      </div>

      {/* 5. Diagnostic History Tabs (AI Scans, Clinical Records, Rx) */}
      <div className="glass-panel p-4 sm:p-6 rounded-2xl space-y-6 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-mauve-500/20">
          <h3 className="font-heading font-bold text-base sm:text-lg text-white">
            {t('Diagnostic History & Interventions')}
          </h3>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-plum-950 border border-mauve-500/30 text-xs overflow-x-auto scrollbar-none">
            <button
              onClick={() => setActiveSubTab('ai_scans')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap ${
                activeSubTab === 'ai_scans' ? 'bg-agri text-white shadow' : 'text-mauve-400 hover:text-white'
              }`}
            >
              {t('AI Vision Scans')} ({selectedAnimal.recentScans?.length || 0})
            </button>
            <button
              onClick={() => setActiveSubTab('records')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap ${
                activeSubTab === 'records' ? 'bg-agri text-white shadow' : 'text-mauve-400 hover:text-white'
              }`}
            >
              {t('Health Records')} ({animalRecords.length})
            </button>
            <button
              onClick={() => setActiveSubTab('prescriptions')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap ${
                activeSubTab === 'prescriptions' ? 'bg-agri text-white shadow' : 'text-mauve-400 hover:text-white'
              }`}
            >
              {t('Active Rx')} ({animalCases.flatMap((c) => c.prescriptions).length})
            </button>
          </div>
        </div>

        {/* Tab 1: AI Vision Scans */}
        {activeSubTab === 'ai_scans' && (
          <div className="space-y-4">
            {selectedAnimal.recentScans && selectedAnimal.recentScans.length > 0 ? (
              selectedAnimal.recentScans.map((scan) => (
                <div key={scan.id} className="p-4 rounded-xl bg-plum-900 border border-mauve-500/30 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-mauve-500/20">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <span className="font-bold text-sm text-white">{t('AI Vision Analysis #')}{scan.id}</span>
                      <span className="font-mono text-xs text-mauve-400">({scan.timestamp})</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span>{t('Lameness Risk:')}</span>
                      <span
                        className={`font-bold uppercase ${
                          scan.lamenessRisk === 'high'
                            ? 'text-coral-fever'
                            : scan.lamenessRisk === 'moderate'
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {t(scan.lamenessRisk)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-bold text-mauve-300 mb-2">{t('Detected Anomalies:')}</p>
                      <div className="space-y-2">
                        {scan.detectedAnomalies.map((ano) => (
                          <div key={ano.id} className="p-2.5 rounded-lg bg-plum-950 border border-mauve-500/20 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white">{t(ano.label)}</span>
                              <span className="font-mono text-emerald-400">
                                {Math.round(ano.confidence * 100)}% {t('Conf')}
                              </span>
                            </div>
                            <p className="text-mauve-300 text-[11px] mt-1">{t(ano.description)}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-mauve-300 mb-2">{t('Clinical Recommendations:')}</p>
                      <ul className="space-y-1.5 text-xs text-mauve-200">
                        {scan.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-emerald-400 font-bold">•</span>
                            <span>{t(rec)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-mauve-400 text-xs">
                {t('No previous AI vision scans recorded for this animal.')}{' '}
                <button
                  onClick={() => navigateTo('ai-vision', selectedAnimal.id)}
                  className="text-emerald-400 underline font-bold"
                >
                  {t('Run initial scan now')}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Health Records */}
        {activeSubTab === 'records' && (
          <div className="space-y-3">
            {animalRecords.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-plum-950 text-mauve-400 font-mono uppercase">
                    <tr>
                      <th className="p-3">{t('Date')}</th>
                      <th className="p-3">{t('Category')}</th>
                      <th className="p-3">{t('Title / Diagnosis')}</th>
                      <th className="p-3">{t('Veterinarian / System')}</th>
                      <th className="p-3">{t('Status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mauve-500/20">
                    {animalRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-plum-850/60">
                        <td className="p-3 font-mono text-white">{rec.date}</td>
                        <td className="p-3">
                          <span className="pill-badge text-[10px] uppercase">
                            {t(rec.category.replace('_', ' '))}
                          </span>
                        </td>
                        <td className="p-3">
                          <p className="font-bold text-white">{t(rec.title)}</p>
                          <p className="text-mauve-400 text-[11px] mt-0.5">{t(rec.description)}</p>
                        </td>
                        <td className="p-3 text-mauve-300">{rec.veterinarian}</td>
                        <td className="p-3">
                          <span className="pill-badge-green text-[10px]">{t('Completed')}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-mauve-400 text-center py-6">{t('No clinical records found.')}</p>
            )}
          </div>
        )}

        {/* Tab 3: Active Prescriptions */}
        {activeSubTab === 'prescriptions' && (
          <div className="space-y-3">
            {animalCases.flatMap((c) => c.prescriptions).length > 0 ? (
              <div className="space-y-3">
                {animalCases.flatMap((c) => c.prescriptions).map((rx) => (
                  <div key={rx.id} className="p-4 rounded-xl bg-plum-900 border border-mauve-500/30 space-y-2 text-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-mauve-500/20">
                      <div className="flex items-center gap-2">
                        <Stethoscope className="w-4 h-4 text-rose-400" />
                        <span className="font-bold text-white text-sm">{rx.medication}</span>
                      </div>
                      {rx.quarantineRequired && (
                        <span className="pill-badge-red text-[10px]">{t('QUARANTINE ENFORCED')}</span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-mauve-300">
                      <div>{t('Dosage:')} <strong className="text-white">{t(rx.dosage)}</strong></div>
                      <div>{t('Frequency:')} <strong className="text-white">{t(rx.frequency)}</strong></div>
                      <div>{t('Duration:')} <strong className="text-white">{rx.durationDays} {t('Days')}</strong></div>
                      <div>{t('Period:')} <strong className="text-white">{rx.startDate} {t('to')} {rx.endDate}</strong></div>
                    </div>
                    {rx.notes && <p className="text-[11px] text-mauve-400 italic">{t('Notes:')} {t(rx.notes)}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-mauve-400 text-center py-6">{t('No active medication prescriptions.')}</p>
            )}
          </div>
        )}
      </div>

      {/* Edit Animal Modal (Supabase Synced) */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-plum-950/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-plum-900 border border-mauve-500/40 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-mauve-500/20 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Edit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading font-extrabold text-lg text-white">{t('Edit Animal Record')}</h3>
                  <p className="text-xs text-mauve-400">{t('Updates will sync immediately to Supabase database')}</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 rounded-xl text-mauve-400 hover:text-white hover:bg-plum-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editSuccessMsg && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{editSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-mauve-300 font-semibold mb-1">{t('Animal Name')}</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block text-mauve-300 font-semibold mb-1">{t('Ear Tag / Tag Number')}</label>
                  <input
                    type="text"
                    required
                    value={editForm.tagNumber}
                    onChange={(e) => setEditForm({ ...editForm, tagNumber: e.target.value })}
                    className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-mauve-300 font-semibold mb-1">{t('Species')}</label>
                  <select
                    value={editForm.species}
                    onChange={(e) => setEditForm({ ...editForm, species: e.target.value as AnimalSpecies })}
                    className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value="cattle">{t('Cattle')}</option>
                    <option value="dairy">{t('Dairy')}</option>
                    <option value="sheep">{t('Sheep')}</option>
                    <option value="goat">{t('Goat')}</option>
                    <option value="swine">{t('Swine')}</option>
                    <option value="equine">{t('Equine')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-mauve-300 font-semibold mb-1">{t('Breed')}</label>
                  <input
                    type="text"
                    required
                    value={editForm.breed}
                    onChange={(e) => setEditForm({ ...editForm, breed: e.target.value })}
                    className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-mauve-300 font-semibold mb-1">{t('Age (Months)')}</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editForm.ageMonths}
                    onChange={(e) => setEditForm({ ...editForm, ageMonths: parseInt(e.target.value) || 0 })}
                    className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block text-mauve-300 font-semibold mb-1">{t('Weight (kg)')}</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editForm.weightKg}
                    onChange={(e) => setEditForm({ ...editForm, weightKg: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block text-mauve-300 font-semibold mb-1">{t('Health Status')}</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as HealthStatus })}
                    className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value="healthy">{t('Healthy')}</option>
                    <option value="observation">{t('Observation')}</option>
                    <option value="critical">{t('Critical')}</option>
                    <option value="quarantine">{t('Quarantine')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-mauve-300 font-semibold mb-1">{t('Pen / Pasture Location')}</label>
                  <input
                    type="text"
                    value={editForm.penLocation}
                    onChange={(e) => setEditForm({ ...editForm, penLocation: e.target.value })}
                    className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block text-mauve-300 font-semibold mb-1">{t('Assigned Veterinarian')}</label>
                  <input
                    type="text"
                    value={editForm.assignedVet}
                    onChange={(e) => setEditForm({ ...editForm, assignedVet: e.target.value })}
                    className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-mauve-500/20 mt-6">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-mauve-500/30 text-mauve-300 hover:bg-plum-800 transition-colors font-semibold"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-plum-950 font-black tracking-wide flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  {isSavingEdit ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t('Saving to Supabase...')}</span>
                    </>
                  ) : (
                    <span>{t('Save Changes')}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-plum-950/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-plum-900 border border-red-500/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-400 mb-4 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-heading font-extrabold text-xl text-white text-center mb-2">{t('Delete Animal?')}</h3>
            <p className="text-xs text-mauve-300 text-center leading-relaxed mb-6">
              {t('Are you sure you want to delete')} <strong className="text-white">{selectedAnimal.name} ({selectedAnimal.tagNumber})</strong>{t('? This action will remove the record from the Supabase database.')}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-mauve-500/30 text-mauve-300 hover:bg-plum-800 transition-colors text-xs font-semibold"
              >
                {t('Cancel')}
              </button>
              <button
                type="button"
                onClick={handleDeleteAnimal}
                disabled={isDeleting}
                className="px-5 py-2.5 rounded-xl bg-red-500 hover:bg-red-400 text-white text-xs font-bold flex items-center gap-2 transition-all disabled:opacity-50"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                <span>{isDeleting ? t('Deleting...') : t('Confirm Delete')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
