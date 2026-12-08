import React, { useState } from 'react';
import {
  Stethoscope,
  AlertTriangle,
  Plus,
  CheckCircle,
  Clock,
  Pill,
  FileText,
  User,
  ShieldAlert,
  Send,
  Download,
  Calendar,
  MessageSquare,
  Sparkles,
  Flame,
  ChevronRight,
  Filter,
  Database,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { VetCase, Prescription } from '../../types/livestock';
import { generateAnimalPassportPDF } from '../../utils/pdfExport';
import { audioAlerts } from '../../utils/audioAlerts';

export const VetCaseManager: React.FC = () => {
  const {
    vetCases,
    animals,
    selectedAnimal,
    selectAnimal,
    addVetCase,
    addPrescription,
    addClinicalNote,
    updateCaseStatus,
    records,
    appointments,
    setIsAppointmentModalOpen,
    isSupabaseConnected,
    refreshAppointments,
  } = useLivestock();
  const { currentUser, canPrescribe } = useAuth();
  const { t } = useLanguage();

  const [activeViewTab, setActiveViewTab] = useState<'cases' | 'appointments'>('cases');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(vetCases[0]?.id || '');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [isNewCaseModalOpen, setIsNewCaseModalOpen] = useState(false);
  const [isRxModalOpen, setIsRxModalOpen] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');
  const [isRefreshingApts, setIsRefreshingApts] = useState(false);

  // Prescription Form State
  const [rxForm, setRxForm] = useState({
    medication: '',
    dosage: '',
    frequency: 'Once daily',
    durationDays: 5,
    quarantineRequired: false,
    notes: '',
  });

  // New Case Form State
  const [newCaseForm, setNewCaseForm] = useState({
    animalId: animals[0]?.id || '',
    priority: 'high' as VetCase['priority'],
    chiefComplaint: '',
    diagnosis: '',
  });

  const selectedCase = vetCases.find((c) => c.id === selectedCaseId) || vetCases[0];
  const targetAnimal = animals.find((a) => a.id === selectedCase?.animalId) || animals[0];

  const filteredCases = vetCases.filter((c) => {
    if (filterPriority === 'all') return true;
    return c.priority === filterPriority || c.status === filterPriority;
  });

  const handleCreatePrescription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || !rxForm.medication) return;

    addPrescription(selectedCase.id, {
      medication: rxForm.medication,
      dosage: rxForm.dosage,
      frequency: rxForm.frequency,
      durationDays: rxForm.durationDays,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + rxForm.durationDays * 86400000).toISOString().slice(0, 10),
      quarantineRequired: rxForm.quarantineRequired,
      notes: rxForm.notes,
    });

    setIsRxModalOpen(false);
    setRxForm({
      medication: '',
      dosage: '',
      frequency: 'Once daily',
      durationDays: 5,
      quarantineRequired: false,
      notes: '',
    });
  };

  const handleAddNote = () => {
    if (!selectedCase || !newNoteText.trim()) return;
    addClinicalNote(selectedCase.id, newNoteText, currentUser.name, currentUser.role);
    setNewNoteText('');
    audioAlerts.playChime('success');
  };

  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    const animal = animals.find((a) => a.id === newCaseForm.animalId) || animals[0];

    addVetCase({
      animalId: animal.id,
      animalName: animal.name,
      tagNumber: animal.tagNumber,
      species: animal.species,
      farmName: 'Green Meadows Dairy Farm',
      priority: newCaseForm.priority,
      status: 'open',
      chiefComplaint: newCaseForm.chiefComplaint,
      diagnosis: newCaseForm.diagnosis,
      assignedVet: currentUser.name,
      prescriptions: [],
      clinicalNotes: [
        {
          id: `NOTE-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16),
          author: currentUser.name,
          role: 'Veterinarian',
          note: t('Clinical examination initiated. Initial complaint: {{complaint}}', { complaint: newCaseForm.chiefComplaint }),
        },
      ],
    });

    setIsNewCaseModalOpen(false);
  };

  const handleExportPassport = async () => {
    if (targetAnimal) {
      await generateAnimalPassportPDF(targetAnimal, records, vetCases);
      audioAlerts.playChime('success');
    }
  };

  const getPriorityBadge = (priority: VetCase['priority']) => {
    switch (priority) {
      case 'critical':
        return <span className="pill-badge-red text-[10px]">{t('CRITICAL')}</span>;
      case 'high':
        return <span className="pill-badge-amber text-[10px]">{t('HIGH PRIORITY')}</span>;
      case 'moderate':
        return <span className="pill-badge text-[10px]">{t('MODERATE')}</span>;
      default:
        return <span className="pill-badge-green text-[10px]">{t('ROUTINE')}</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10 animate-fadeIn">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-emerald-500/10">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 shadow-[0_0_15px_rgba(52,211,153,0.1)]">
            <span className="text-[11px] font-bold text-emerald-400 tracking-widest uppercase">{t('Clinical Tele-Health & Rx Portal')}</span>
            <span className="text-emerald-500/50">|</span>
            <span className="text-[10px] font-semibold text-emerald-300/70 font-mono">{t('Authenticated as: Dr.')} {currentUser.name}</span>
          </div>
          <h1 className="font-heading font-black text-4xl sm:text-5xl text-white tracking-tight flex items-center gap-4">
            <Stethoscope className="w-10 h-10 text-emerald-400" />
            {t('Veterinarian')} <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">{t('Case Management')}</span>
          </h1>
          <p className="text-sm text-mauve-400 max-w-3xl leading-relaxed">
            {t('Triage active medical alerts, author digital prescriptions, enforce biosecurity quarantines, and sync clinical notes.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsAppointmentModalOpen(true)}
            className="flex items-center gap-2 bg-plum-900 hover:bg-plum-850 text-emerald-300 border border-emerald-500/40 py-3 px-5 rounded-xl text-sm font-black uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(52,211,153,0.15)]"
          >
            <Calendar className="w-5 h-5 text-emerald-400" />
            <span>{t('Book Appointment')}</span>
          </button>

          <button
            onClick={() => setIsNewCaseModalOpen(true)}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-plum-950 py-3 px-6 rounded-xl text-sm font-black uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(52,211,153,0.3)]"
          >
            <Plus className="w-5 h-5" />
            <span>{t('Open New Clinical Case')}</span>
          </button>
        </div>
      </div>

      {/* View Switcher Tabs: Cases vs Supabase Appointments */}
      <div className="flex items-center justify-between gap-4 pb-2 border-b border-mauve-500/20">
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-plum-950 border border-mauve-500/30">
          <button
            onClick={() => setActiveViewTab('cases')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
              activeViewTab === 'cases'
                ? 'bg-agri text-white shadow-glow-green'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span>{t('Clinical Cases')} ({vetCases.length})</span>
          </button>

          <button
            onClick={() => setActiveViewTab('appointments')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
              activeViewTab === 'appointments'
                ? 'bg-agri text-white shadow-glow-green'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>{t('Booked Appointments')} ({appointments.length})</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </button>
        </div>

        {activeViewTab === 'appointments' && (
          <div className="hidden sm:flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-mono bg-emerald-950/40 px-3 py-1.5 rounded-xl border border-emerald-500/30">
              <Database className="w-3.5 h-3.5" />
              <span>{t('Secure backend connection')}</span>
            </div>
            <button
              onClick={async () => {
                setIsRefreshingApts(true);
                await refreshAppointments();
                setIsRefreshingApts(false);
                audioAlerts.playChime('success');
              }}
              disabled={isRefreshingApts}
              className="p-2 rounded-xl bg-plum-900 border border-mauve-500/30 text-mauve-300 hover:text-white transition-colors"
              title={t('Refresh from Supabase')}
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshingApts ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
          </div>
        )}
      </div>

      {activeViewTab === 'appointments' ? (
        /* APPOINTMENTS VIEW (Supabase Backend Synchronized) */
        <div className="space-y-6 animate-fadeIn">
          {/* Header Banner */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950/40 via-plum-900/50 to-plum-950 border border-emerald-500/30 backdrop-blur-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="pill-badge-green text-xs">{t('Supabase Connected')}</span>
                <span className="text-xs text-mauve-400 font-mono">{t('Table: appointments')}</span>
              </div>
              <h2 className="text-xl font-heading font-black text-white">
                {t('Scheduled Veterinary Consultations & Herd Visits')}
              </h2>
              <p className="text-xs text-mauve-300">
                {t('All booking submissions are directly persisted in the remote appointment database.')}
              </p>
            </div>

            <button
              onClick={() => setIsAppointmentModalOpen(true)}
              className="btn-primary-agri text-xs py-2.5 px-5 flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{t('Book New Appointment')}</span>
            </button>
          </div>

          {/* Appointments Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {appointments.map((apt) => (
              <div
                key={apt.id}
                className="glass-panel glass-panel-hover rounded-2xl p-5 space-y-4 flex flex-col justify-between border border-mauve-500/30 hover:border-emerald-500/40 transition-all group"
              >
                <div className="space-y-3">
                  {/* Top Row: Ref & Priority */}
                  <div className="flex items-center justify-between pb-2.5 border-b border-mauve-500/20">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-emerald-400" />
                      <span className="font-mono text-xs font-bold text-white">{apt.id}</span>
                    </div>
                    <span
                      className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                        apt.priority === 'emergency'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
                          : apt.priority === 'urgent'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      }`}
                    >
                      {t(apt.priority)}
                    </span>
                  </div>

                  {/* Animal & Reason */}
                  <div>
                    <h3 className="font-heading font-extrabold text-base text-white group-hover:text-emerald-300 transition-colors">
                      {apt.animal_name}
                    </h3>
                    <p className="text-xs font-semibold text-emerald-400 mt-0.5">{t(apt.reason)}</p>
                  </div>

                  {/* Date & Time Slot Banner */}
                  <div className="p-3 rounded-xl bg-plum-950 border border-mauve-500/20 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] text-mauve-400 block uppercase">{t('Scheduled Date')}</span>
                      <strong className="text-white font-mono">{apt.appointment_date}</strong>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-mauve-400 block uppercase">{t('Time Slot')}</span>
                      <strong className="text-emerald-400 font-mono">{apt.appointment_time}</strong>
                    </div>
                  </div>

                  {/* Contact & Location Info */}
                  <div className="space-y-1.5 text-xs text-mauve-300">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{apt.farmer_name} • <strong className="text-white">{apt.farm_name || 'Green Meadows'}</strong></span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="font-mono text-white">{apt.farmer_phone}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Stethoscope className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="truncate">{apt.veterinarian}</span>
                    </div>

                    {apt.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="truncate">{apt.location}</span>
                      </div>
                    )}

                    {apt.notes && (
                      <div className="p-2 rounded-lg bg-plum-900/60 border border-mauve-500/20 text-[11px] text-mauve-300 italic">
                        "{t(apt.notes)}"
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer: Supabase Status */}
                <div className="pt-3 border-t border-mauve-500/20 flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5 text-emerald-400 font-mono">
                    <Database className="w-3 h-3 text-emerald-400" />
                    <span>{t('Supabase Synced')}</span>
                  </div>

                  <span className="pill-badge-green text-[10px] uppercase">
                    {t(apt.status)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {appointments.length === 0 && (
            <div className="p-12 text-center rounded-2xl bg-plum-900 border border-mauve-500/30 space-y-3">
              <Calendar className="w-12 h-12 text-mauve-400 mx-auto" />
              <h3 className="font-heading font-bold text-lg text-white">{t('No Appointments Booked Yet')}</h3>
              <p className="text-xs text-mauve-300 max-w-md mx-auto">
                {t('Schedule a veterinary appointment using the booking form. All appointment submissions will be automatically saved in the secure backend.')}
              </p>
              <button
                onClick={() => setIsAppointmentModalOpen(true)}
                className="btn-primary-agri text-xs py-2 px-4 mt-2"
              >
                {t('Book First Appointment')}
              </button>
            </div>
          )}
        </div>
      ) : (
        /* CLINICAL CASES VIEW */
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-8 w-full">
        {/* Left Column: Active Cases Triage List */}
        <div className="w-full lg:col-span-4 space-y-6">
          {/* Priority Filters */}
          <div className="flex items-center justify-between pb-3 border-b border-mauve-500/10">
            <span className="text-[11px] font-bold text-mauve-400 uppercase tracking-widest">
              {t('Triage Cases')} ({filteredCases.length})
            </span>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest bg-plum-950/50 p-1 rounded-xl shadow-inner border border-mauve-500/10">
              {['all', 'critical', 'in_treatment', 'resolved'].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilterPriority(f)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    filterPriority === f 
                      ? 'bg-emerald-500/20 text-emerald-400 shadow-sm border border-emerald-500/30' 
                      : 'text-mauve-500 hover:text-mauve-300'
                  }`}
                >
                  {t(f.replace('_', ' '))}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 max-h-[750px] overflow-y-auto pr-2 custom-scrollbar">
            {filteredCases.map((c) => {
              const isSelected = c.id === selectedCaseId;
              return (
                <div
                  key={c.id}
                  onClick={() => {
                    setSelectedCaseId(c.id);
                    audioAlerts.playChime('click');
                  }}
                  className={`p-5 rounded-[1.5rem] transition-all cursor-pointer space-y-4 border ${
                    isSelected
                      ? 'bg-gradient-to-br from-emerald-950/40 to-plum-950 border-emerald-500/40 shadow-[0_0_30px_rgba(52,211,153,0.15)] ring-1 ring-emerald-500/20 relative'
                      : 'bg-plum-900/40 border-mauve-500/20 hover:border-emerald-500/30 hover:bg-plum-900/60 shadow-[0_0_20px_rgba(0,0,0,0.2)]'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent rounded-t-[1.5rem]" />
                  )}
                  <div className="flex items-center justify-between">
                    <span className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded border ${
                      isSelected ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 'text-mauve-400 bg-plum-950 border-mauve-500/20'
                    }`}>
                      {c.id}
                    </span>
                    {getPriorityBadge(c.priority)}
                  </div>

                  <div>
                    <h4 className={`font-heading font-bold text-lg ${isSelected ? 'text-white' : 'text-mauve-200'}`}>
                      {c.animalName} <span className="text-mauve-500 font-mono text-sm">({c.tagNumber})</span>
                    </h4>
                    <p className="text-[13px] text-mauve-300 line-clamp-2 mt-1 leading-relaxed">{t(c.diagnosis)}</p>
                  </div>

                  <div className="flex items-center justify-between text-[10px] uppercase font-bold tracking-widest pt-4 border-t border-mauve-500/10">
                    <span className="text-mauve-500 font-mono">{c.openedDate}</span>
                    <span className={`px-2 py-0.5 rounded ${
                      c.status === 'open' ? 'bg-amber-500/10 text-amber-400' :
                      c.status === 'in_treatment' ? 'bg-sky-500/10 text-sky-400' :
                      c.status === 'under_observation' ? 'bg-purple-500/10 text-purple-400' :
                      'bg-emerald-500/10 text-emerald-400'
                    }`}>
                      {t(c.status.replace('_', ' '))}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Case Management Workspace */}
        {selectedCase ? (
          <div className="w-full lg:col-span-8 space-y-6">
            {/* Case Header Card */}
            <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-plum-900/60 to-plum-950 border border-mauve-500/20 backdrop-blur-2xl shadow-[0_0_40px_rgba(0,0,0,0.3)] relative overflow-hidden flex flex-col h-full">
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 blur-[80px] pointer-events-none" />
              
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-mauve-500/10 relative z-10">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-emerald-400 font-bold bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/30 shadow-inner">
                      {selectedCase.id}
                    </span>
                    {getPriorityBadge(selectedCase.priority)}
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-mauve-300 bg-plum-950 px-3 py-1.5 rounded-lg border border-mauve-500/20 shadow-inner">
                      {t(selectedCase.status.replace('_', ' '))}
                    </span>
                  </div>
                  <h2 className="font-heading font-black text-3xl sm:text-4xl text-white tracking-tight drop-shadow-sm leading-tight">
                    {t(selectedCase.diagnosis)}
                  </h2>
                  <p className="text-sm text-mauve-300">
                    {t('Patient:')} <strong className="text-white">{selectedCase.animalName}</strong> <span className="font-mono text-mauve-500">({selectedCase.tagNumber})</span> <span className="mx-2 text-mauve-500/50">|</span> {t('Supervising:')} <span className="text-white">{selectedCase.assignedVet}</span>
                  </p>
                </div>

                {/* Status Toggles */}
                <div className="flex flex-col sm:items-end gap-3 min-w-[200px]">
                  <div className="relative group w-full">
                    <select
                      value={selectedCase.status}
                      onChange={(e) => updateCaseStatus(selectedCase.id, e.target.value as VetCase['status'])}
                      className="w-full appearance-none bg-plum-950/80 border border-mauve-500/30 text-emerald-400 rounded-xl pl-4 pr-10 py-3 text-xs font-bold font-mono focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all cursor-pointer backdrop-blur-md shadow-inner uppercase tracking-widest"
                    >
                      <option value="open">{t('Status: Open')}</option>
                      <option value="in_treatment">{t('Status: In Treatment')}</option>
                      <option value="under_observation">{t('Status: Under Observation')}</option>
                      <option value="resolved">{t('Status: Resolved / Closed')}</option>
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-emerald-400">
                      <ChevronRight className="w-4 h-4 rotate-90" />
                    </div>
                  </div>

                  <button
                    onClick={handleExportPassport}
                    className="w-full flex items-center justify-center gap-2 bg-plum-900/50 hover:bg-plum-800 text-mauve-300 hover:text-white py-2.5 px-4 rounded-xl text-[11px] font-bold uppercase tracking-widest border border-mauve-500/20 transition-all shadow-sm"
                    title={t('Export Health Passport PDF')}
                  >
                    <Download className="w-4 h-4" />
                    {t('Export Passport PDF')}
                  </button>
                </div>
              </div>

              {/* Chief Complaint */}
              <div className="mt-8 p-6 rounded-2xl bg-[#16111D] border border-amber-500/20 shadow-inner relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  <span className="font-bold text-amber-500 uppercase tracking-widest text-xs">{t('Chief Clinical Complaint')}</span>
                </div>
                <p className="text-mauve-200 leading-relaxed text-sm">{t(selectedCase.chiefComplaint)}</p>
              </div>

              {/* Prescriptions Section */}
              <div className="mt-8 space-y-5 relative z-10">
                <div className="flex items-center justify-between pb-3 border-b border-mauve-500/10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shadow-inner">
                      <Pill className="w-5 h-5 text-rose-400 drop-shadow-[0_0_5px_rgba(244,63,94,0.5)]" />
                    </div>
                    <h3 className="font-heading font-black text-xl text-white tracking-tight">
                      {t('Pharmacological Prescriptions')} <span className="text-mauve-500 ml-1">({selectedCase.prescriptions.length})</span>
                    </h3>
                  </div>

                  <button
                    onClick={() => setIsRxModalOpen(true)}
                    className="flex items-center gap-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-400 py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('Issue Rx')}</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {selectedCase.prescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="p-5 rounded-2xl bg-plum-950/40 border border-white/5 shadow-inner space-y-4 relative overflow-hidden group hover:bg-plum-950/60 hover:border-mauve-500/20 transition-all"
                    >
                      {rx.quarantineRequired && (
                        <div className="absolute top-0 left-0 w-1 h-full bg-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.8)]" />
                      )}
                      
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <span className="font-heading font-black text-lg text-white drop-shadow-sm">{rx.medication}</span>
                        {rx.quarantineRequired && (
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-rose-400 bg-rose-500/10 px-3 py-1.5 rounded-lg border border-rose-500/20 shadow-sm whitespace-nowrap">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            {t('Biosecurity Quarantine')}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-medium">
                        <div className="bg-[#16111D] p-3 rounded-xl border border-white/5">
                          <span className="text-[10px] text-mauve-500 font-bold uppercase tracking-widest block mb-1">{t('Dosage')}</span>
                          <strong className="text-emerald-400">{t(rx.dosage)}</strong>
                        </div>
                        <div className="bg-[#16111D] p-3 rounded-xl border border-white/5">
                          <span className="text-[10px] text-mauve-500 font-bold uppercase tracking-widest block mb-1">{t('Frequency')}</span>
                          <strong className="text-white">{t(rx.frequency)}</strong>
                        </div>
                        <div className="bg-[#16111D] p-3 rounded-xl border border-white/5">
                          <span className="text-[10px] text-mauve-500 font-bold uppercase tracking-widest block mb-1">{t('Duration')}</span>
                          <strong className="text-white">{rx.durationDays} {t('Days')}</strong>
                        </div>
                        <div className="bg-[#16111D] p-3 rounded-xl border border-white/5">
                          <span className="text-[10px] text-mauve-500 font-bold uppercase tracking-widest block mb-1">{t('Schedule')}</span>
                          <strong className="text-white font-mono">{rx.startDate} {t('to')} {rx.endDate}</strong>
                        </div>
                      </div>

                      {rx.notes && (
                        <p className="text-[11px] text-mauve-300 italic pt-3 border-t border-mauve-500/10 leading-relaxed">
                          <span className="font-bold text-mauve-400 mr-2 not-italic uppercase tracking-wider text-[10px]">{t('Notes:')}</span>
                          {t(rx.notes)}
                        </p>
                      )}
                    </div>
                  ))}

                  {selectedCase.prescriptions.length === 0 && (
                    <div className="text-center py-10 bg-plum-950/40 rounded-2xl border border-dashed border-mauve-500/30 flex flex-col items-center justify-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-plum-900/50 flex items-center justify-center">
                        <Pill className="w-6 h-6 text-mauve-500" />
                      </div>
                      <p className="text-sm font-bold text-mauve-400">{t('No active medications prescribed.')}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Collaborative Clinical Notes Section */}
              <div className="mt-8 space-y-5 relative z-10">
                <div className="flex items-center gap-3 pb-3 border-b border-mauve-500/10">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center shadow-inner">
                    <MessageSquare className="w-5 h-5 text-sky-400 drop-shadow-[0_0_5px_rgba(56,189,248,0.5)]" />
                  </div>
                  <h3 className="font-heading font-black text-xl text-white tracking-tight">
                    {t('Synchronized Clinical Log')}
                  </h3>
                </div>

                <div className="space-y-4 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
                  {selectedCase.clinicalNotes.map((n) => (
                    <div key={n.id} className="p-4 rounded-2xl bg-[#16111D] border border-white/5 space-y-2 text-sm shadow-inner">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mauve-500/10 pb-2 mb-2">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-mauve-500" />
                          <span className="font-bold text-emerald-400">{n.author}</span>
                          <span className="text-[10px] uppercase font-black tracking-widest text-mauve-500 bg-plum-950 px-2 py-0.5 rounded-md border border-mauve-500/20">{t(n.role)}</span>
                        </div>
                        <span className="font-mono text-xs text-mauve-400 font-medium bg-plum-950 px-2 py-1 rounded-md">{n.timestamp}</span>
                      </div>
                      <p className="text-mauve-200 leading-relaxed text-[13px]">{t(n.note)}</p>
                    </div>
                  ))}
                </div>

                {/* Add Note Input */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-mauve-500/10">
                  <input
                    type="text"
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                    placeholder={t('Type clinical progress observation or treatment note...')}
                    className="flex-1 px-5 py-3.5 text-sm rounded-xl bg-[#16111D] border border-mauve-500/30 text-white placeholder-mauve-500 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400 shadow-inner transition-all"
                  />
                  <button
                    onClick={handleAddNote}
                    className="flex items-center justify-center gap-2 bg-sky-500 hover:bg-sky-400 text-plum-950 py-3.5 px-6 rounded-xl text-sm font-black uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(56,189,248,0.3)]"
                  >
                    <Send className="w-4 h-4" />
                    <span>{t('Log Note')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-8 p-12 text-center text-mauve-400">
            {t('No active case selected.')}
          </div>
        )}
        </div>
      )}

      {/* 3. Prescription Modal */}
      {isRxModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-plum-900 border border-mauve-500/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full text-white space-y-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-mauve-500/20">
              <div>
                <span className="pill-badge mb-1">{t('E-Prescription Studio')}</span>
                <h3 className="font-heading font-bold text-xl text-white">
                  {t('Issue Pharmacological Rx')}
                </h3>
              </div>
              <button
                onClick={() => setIsRxModalOpen(false)}
                className="text-mauve-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePrescription} className="space-y-4 text-xs">
              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Medication Name & Compound:')}</label>
                <input
                  type="text"
                  required
                  placeholder={`${t('e.g.')} Spectramast LC (Ceftiofur hydrochloride)`}
                  value={rxForm.medication}
                  onChange={(e) => setRxForm({ ...rxForm, medication: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-mauve-300 font-bold mb-1">{t('Dosage:')}</label>
                  <input
                    type="text"
                    required
                    placeholder={t('e.g. 125 mg per quarter')}
                    value={rxForm.dosage}
                    onChange={(e) => setRxForm({ ...rxForm, dosage: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block text-mauve-300 font-bold mb-1">{t('Frequency:')}</label>
                  <select
                    value={rxForm.frequency}
                    onChange={(e) => setRxForm({ ...rxForm, frequency: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value="Once daily">{t('Once daily')}</option>
                    <option value="Twice daily (q12h)">{t('Twice daily (q12h)')}</option>
                    <option value="Every 24 hours">{t('Every 24 hours')}</option>
                    <option value="Single therapeutic dose">{t('Single therapeutic dose')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-mauve-300 font-bold mb-1">{t('Duration (Days):')}</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={rxForm.durationDays}
                    onChange={(e) => setRxForm({ ...rxForm, durationDays: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400 font-mono"
                  />
                </div>
                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-mauve-200">
                    <input
                      type="checkbox"
                      checked={rxForm.quarantineRequired}
                      onChange={(e) => setRxForm({ ...rxForm, quarantineRequired: e.target.checked })}
                      className="accent-coral-fever"
                    />
                    <span className="font-bold text-coral-fever">{t('Require Pen Isolation')}</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Clinical Instructions & Milk Withhold:')}</label>
                <textarea
                  rows={2}
                  placeholder={t('e.g. Sterile teat dip before infusion. Discard milk for 72h post-treatment.')}
                  value={rxForm.notes}
                  onChange={(e) => setRxForm({ ...rxForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 btn-primary-agri py-2.5 rounded-xl font-bold"
                >
                  {t('Sign & Authorize Prescription')}
                </button>
                <button
                  type="button"
                  onClick={() => setIsRxModalOpen(false)}
                  className="btn-secondary-mauve py-2.5 px-4 rounded-xl"
                >
                  {t('Cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. New Case Modal */}
      {isNewCaseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-plum-900 border border-mauve-500/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full text-white space-y-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-mauve-500/20">
              <h3 className="font-heading font-bold text-xl text-white">
                {t('Initiate New Veterinary Clinical Case')}
              </h3>
              <button
                onClick={() => setIsNewCaseModalOpen(false)}
                className="text-mauve-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCase} className="space-y-4 text-xs">
              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Select Animal:')}</label>
                <select
                  value={newCaseForm.animalId}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, animalId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400 font-mono"
                >
                  {animals.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.tagNumber} - {a.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Triage Priority:')}</label>
                <select
                  value={newCaseForm.priority}
                  onChange={(e) =>
                    setNewCaseForm({ ...newCaseForm, priority: e.target.value as VetCase['priority'] })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                >
                  <option value="critical">{t('Critical (Immediate Emergency)')}</option>
                  <option value="high">{t('High Priority (Urgent)')}</option>
                  <option value="moderate">{t('Moderate (Same-day check)')}</option>
                  <option value="routine">{t('Routine Wellness Review')}</option>
                </select>
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Chief Clinical Complaint:')}</label>
                <textarea
                  rows={2}
                  required
                  placeholder={t('Describe observed symptoms, fever spikes, or gait issues...')}
                  value={newCaseForm.chiefComplaint}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, chiefComplaint: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Tentative Diagnosis:')}</label>
                <input
                  type="text"
                  required
                  placeholder={t('e.g. Acute Interdigital Necrobacillosis (Foot Rot)')}
                  value={newCaseForm.diagnosis}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, diagnosis: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 btn-primary-agri py-2.5 rounded-xl font-bold"
                >
                  {t('Open Triage Case')}
                </button>
                <button
                  type="button"
                  onClick={() => setIsNewCaseModalOpen(false)}
                  className="btn-secondary-mauve py-2.5 px-4 rounded-xl"
                >
                  {t('Cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
