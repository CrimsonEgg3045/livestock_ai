import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  MapPin,
  Stethoscope,
  AlertTriangle,
  CheckCircle2,
  X,
  Database,
  ShieldCheck,
  Building2,
  FileText,
  Loader2,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { VetAppointment } from '../../types/livestock';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialAnimalId?: string;
  preselectedAnimalId?: string;
}

const AVAILABLE_VETS = [
  { id: 'dr_jenkins', name: 'Dr. Sarah Jenkins, DVM', spec: 'Bovine Health & Orthopedics' },
  { id: 'dr_vance', name: 'Dr. Marcus Vance, DVM', spec: 'Dairy Nutrition & Surgery' },
  { id: 'dr_rostova', name: 'Dr. Elena Rostova, DVM', spec: 'Theriogenology & Infectious Diseases' },
  { id: 'dr_patel', name: 'Dr. Aaron Patel, DVM', spec: 'Herd Epidemiology & Vaccines' },
  { id: 'any', name: 'First Available Veterinary Specialist', spec: 'General Clinical Triage' },
];

const TIME_SLOTS = [
  '08:30 AM',
  '10:00 AM',
  '11:30 AM',
  '01:30 PM',
  '03:00 PM',
  '04:30 PM',
];

const QUICK_REASONS = [
  'Lameness & Gait Evaluation',
  'Mastitis & Udder Heat Inspection',
  'Annual Vaccine Booster',
  'Post-Calving Metabolic Check',
  'Fever & Respiratory Distress',
  'Official Animal Passport Inspection',
  'Routine Herd Health Audit',
];

function getTomorrowDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

export const AppointmentBookingModal: React.FC<Props> = ({
  isOpen,
  onClose,
  initialAnimalId,
  preselectedAnimalId,
}) => {
  const effectiveInitialAnimal = initialAnimalId || preselectedAnimalId;
  const { animals, selectedAnimal, bookAppointment, refreshAppointments } = useLivestock();
  const { currentUser } = useAuth();
  const { t } = useLanguage();

  const [animalId, setAnimalId] = useState<string>(() => effectiveInitialAnimal || selectedAnimal?.id || 'general');
  const [farmerName, setFarmerName] = useState(() => currentUser?.name || 'Marcus Vance');
  const [farmerEmail, setFarmerEmail] = useState(() => currentUser?.email || 'farmer@greenmeadows.ag');
  const [farmerPhone, setFarmerPhone] = useState(() => currentUser?.phone || '+1 (555) 342-8921');
  const [farmName, setFarmName] = useState(() => currentUser?.farmName || 'Green Meadows Ranch & Dairy');
  const [selectedVet, setSelectedVet] = useState(AVAILABLE_VETS[0].name);
  const [appointmentDate, setAppointmentDate] = useState(() => getTomorrowDateString());
  const [appointmentTime, setAppointmentTime] = useState(TIME_SLOTS[1]);
  const [reason, setReason] = useState(QUICK_REASONS[0]);
  const [priority, setPriority] = useState<'routine' | 'urgent' | 'emergency'>('routine');
  const [location, setLocation] = useState('Barn Stall 3 / Hospital Pen');
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookedResult, setBookedResult] = useState<{
    appointment: VetAppointment;
    isBackendSaved: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync state on prop changes only if changed
  useEffect(() => {
    if (effectiveInitialAnimal) {
      setAnimalId(effectiveInitialAnimal);
    }
  }, [effectiveInitialAnimal]);

  if (!isOpen) return null;

  const currentChosenAnimal = animals.find((a) => a.id === animalId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    const animalName = currentChosenAnimal
      ? `${currentChosenAnimal.name} (${currentChosenAnimal.tagNumber})`
      : 'Whole Herd / General Consult';

    const payload = {
      animal_id: animalId === 'general' ? undefined : animalId,
      animal_name: animalName,
      tag_number: currentChosenAnimal?.tagNumber,
      species: currentChosenAnimal?.species || 'cattle',
      farmer_name: farmerName,
      farmer_email: farmerEmail,
      farmer_phone: farmerPhone,
      farm_name: farmName,
      veterinarian: selectedVet,
      appointment_date: appointmentDate,
      appointment_time: appointmentTime,
      reason: reason,
      priority: priority,
      notes: notes,
      location: location,
      status: 'confirmed' as const,
    };

    const response = await bookAppointment(payload);
    setIsSubmitting(false);

    if (response.success && response.data && response.isBackendSaved) {
      setBookedResult({
        appointment: response.data,
        isBackendSaved: true,
      });
      refreshAppointments();
    } else {
      setErrorMsg(response.error || t('Failed to persist appointment in Supabase appointments table.'));
    }
  };

  const handleResetForm = () => {
    setBookedResult(null);
    setErrorMsg(null);
  };

  return (
    <div
      id="appointment-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        id="appointment-booking-card"
        className="relative w-full max-w-2xl bg-plum-950 border border-mauve-500/30 rounded-3xl shadow-2xl overflow-hidden animate-scaleIn my-8 max-h-[90vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-mauve-500/20 bg-gradient-to-r from-plum-900 to-plum-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-agri/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-heading font-extrabold text-white">
                  {t('Schedule Veterinary Appointment')}
                </h2>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-mono">
                  <Database className="w-3 h-3 text-emerald-400" />
                  <span>{t('Secure appointment backend')}</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 rounded-xl text-mauve-400 hover:text-white hover:bg-plum-900/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {bookedResult ? (
            /* Confirmation Success State */
            <div className="space-y-6 py-4 text-center animate-fadeIn">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 text-emerald-400 flex items-center justify-center mx-auto shadow-[0_0_25px_rgba(52,211,153,0.3)]">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-1">
                <span className="pill-badge-green text-xs">{t('Appointment Confirmed')}</span>
                <h3 className="text-2xl font-heading font-black text-white mt-2">
                  {t('Booking Saved Successfully!')}
                </h3>
                <p className="text-xs text-mauve-300">
                  {t('Reference ID:')} <strong className="font-mono text-emerald-400">{bookedResult.appointment.id}</strong>
                </p>
              </div>

              {/* Supabase Persistence Badge */}
              <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-left flex items-start gap-3">
                <Database className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5">
                  <p className="font-bold text-emerald-300">
                    {t('Supabase Cloud Backend Synchronized')}
                  </p>
                  <p className="text-mauve-300">
                    {t('Record successfully inserted into Supabase project table')} <code className="text-emerald-400 bg-plum-950 px-1 py-0.5 rounded font-mono">appointments</code>.
                  </p>
                  <p className="text-[10px] text-mauve-400 font-mono">
                    {t('Timestamp:')} {new Date().toLocaleTimeString()}
                  </p>
                </div>
              </div>

              {/* Booking Summary Box */}
              <div className="p-5 rounded-2xl bg-plum-900/60 border border-mauve-500/30 text-left space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-4 pb-3 border-b border-mauve-500/20">
                  <div>
                    <span className="text-mauve-400 block text-[10px] uppercase">{t('Animal / Patient')}</span>
                    <strong className="text-white text-sm">{bookedResult.appointment.animal_name}</strong>
                  </div>
                  <div>
                    <span className="text-mauve-400 block text-[10px] uppercase">{t('Attending Veterinarian')}</span>
                    <strong className="text-white text-sm">{bookedResult.appointment.veterinarian}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pb-3 border-b border-mauve-500/20">
                  <div>
                    <span className="text-mauve-400 block text-[10px] uppercase">{t('Date & Time')}</span>
                    <strong className="text-emerald-400 text-sm">
                      {bookedResult.appointment.appointment_date} {t('at')} {bookedResult.appointment.appointment_time}
                    </strong>
                  </div>
                  <div>
                    <span className="text-mauve-400 block text-[10px] uppercase">{t('Priority Level')}</span>
                    <span className={`font-bold uppercase ${
                      bookedResult.appointment.priority === 'emergency'
                        ? 'text-rose-400'
                        : bookedResult.appointment.priority === 'urgent'
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}>
                      {t(bookedResult.appointment.priority)}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-mauve-400 block text-[10px] uppercase">{t('Reason for Consultation')}</span>
                  <p className="text-white font-medium mt-0.5">{t(bookedResult.appointment.reason)}</p>
                  {bookedResult.appointment.notes && (
                    <p className="text-mauve-400 text-[11px] mt-1 italic">
                      {t('Notes:')} {bookedResult.appointment.notes}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={handleResetForm}
                  className="flex-1 btn-secondary-mauve py-2.5 text-xs font-bold"
                >
                  {t('Book Another Appointment')}
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 btn-primary-agri py-2.5 text-xs font-bold"
                >
                  {t('Done & Return')}
                </button>
              </div>
            </div>
          ) : (
            /* Main Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* 1. Animal / Patient Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-mauve-300 uppercase tracking-wider">
                  {t('1. Select Livestock Patient')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAnimalId('general')}
                    className={`p-3 rounded-xl border text-left text-xs transition-all flex items-center gap-3 ${
                      animalId === 'general'
                        ? 'bg-agri/20 border-emerald-400 text-white shadow-glow-green'
                        : 'bg-plum-900/60 border-mauve-500/30 text-mauve-300 hover:border-mauve-400'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-plum-950 border border-mauve-500/30 flex items-center justify-center text-emerald-400 font-bold">
                      🐄
                    </div>
                    <div>
                      <p className="font-bold text-white">{t('Whole Herd / General Visit')}</p>
                      <p className="text-[10px] text-mauve-400">{t('Routine barn inspection or audit')}</p>
                    </div>
                  </button>

                  {animals.slice(0, 5).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setAnimalId(a.id)}
                      className={`p-3 rounded-xl border text-left text-xs transition-all flex items-center gap-3 ${
                        animalId === a.id
                          ? 'bg-agri/20 border-emerald-400 text-white shadow-glow-green'
                          : 'bg-plum-900/60 border-mauve-500/30 text-mauve-300 hover:border-mauve-400'
                      }`}
                    >
                      <img
                        src={a.photoUrl}
                        alt={a.name}
                        className="w-8 h-8 rounded-lg object-cover border border-mauve-500/30"
                      />
                      <div className="truncate">
                        <p className="font-bold text-white truncate">{a.name}</p>
                        <p className="text-[10px] text-mauve-400 font-mono">
                          {a.tagNumber} • {t(a.species)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Contact & Farm Details */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-mauve-300 uppercase tracking-wider">
                  {t('2. Farmer & Location Details')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-mauve-400 flex items-center gap-1 mb-1">
                      <User className="w-3 h-3 text-emerald-400" /> {t('Full Name')}
                    </label>
                    <input
                      type="text"
                      required
                      value={farmerName}
                      onChange={(e) => setFarmerName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-plum-900 border border-mauve-500/40 text-white text-xs focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-mauve-400 flex items-center gap-1 mb-1">
                      <Building2 className="w-3 h-3 text-emerald-400" /> {t('Farm / Facility Name')}
                    </label>
                    <input
                      type="text"
                      required
                      value={farmName}
                      onChange={(e) => setFarmName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-plum-900 border border-mauve-500/40 text-white text-xs focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-mauve-400 flex items-center gap-1 mb-1">
                      <Phone className="w-3 h-3 text-emerald-400" /> {t('Contact Phone')}
                    </label>
                    <input
                      type="tel"
                      required
                      value={farmerPhone}
                      onChange={(e) => setFarmerPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-plum-900 border border-mauve-500/40 text-white text-xs focus:outline-none focus:border-emerald-400 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-mauve-400 flex items-center gap-1 mb-1">
                      <Mail className="w-3 h-3 text-emerald-400" /> {t('Email Address')}
                    </label>
                    <input
                      type="email"
                      required
                      value={farmerEmail}
                      onChange={(e) => setFarmerEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-plum-900 border border-mauve-500/40 text-white text-xs focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Attending Veterinarian */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-mauve-300 uppercase tracking-wider">
                  {t('3. Select Attending Veterinarian')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {AVAILABLE_VETS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVet(v.name)}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-all flex items-center gap-2.5 ${
                        selectedVet === v.name
                          ? 'bg-rose-500/20 border-rose-400 text-white shadow-sm'
                          : 'bg-plum-900/60 border-mauve-500/30 text-mauve-300 hover:border-mauve-400'
                      }`}
                    >
                      <Stethoscope className={`w-4 h-4 ${selectedVet === v.name ? 'text-rose-400' : 'text-mauve-400'}`} />
                      <div>
                        <p className="font-bold text-white">{v.id === 'any' ? t(v.name) : v.name}</p>
                        <p className="text-[10px] text-mauve-400">{t(v.spec)}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Schedule Date & Time Slot */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-mauve-300 uppercase tracking-wider">
                  {t('4. Preferred Date & Time Slot')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-mauve-400 flex items-center gap-1 mb-1">
                      <Calendar className="w-3 h-3 text-emerald-400" /> {t('Appointment Date')}
                    </label>
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split('T')[0]}
                      value={appointmentDate}
                      onChange={(e) => setAppointmentDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-plum-900 border border-mauve-500/40 text-white text-xs focus:outline-none focus:border-emerald-400 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-mauve-400 flex items-center gap-1 mb-1">
                      <Clock className="w-3 h-3 text-emerald-400" /> {t('Time Slot')}
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {TIME_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setAppointmentTime(slot)}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-mono font-bold transition-all ${
                            appointmentTime === slot
                              ? 'bg-emerald-500 text-plum-950 font-black'
                              : 'bg-plum-900 border border-mauve-500/30 text-mauve-300 hover:border-emerald-400'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 5. Clinical Concern / Reason */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-mauve-300 uppercase tracking-wider">
                  {t('5. Clinical Purpose & Urgency')}
                </label>

                {/* Priority Selection */}
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setPriority('routine')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      priority === 'routine'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-plum-900/60 border-mauve-500/30 text-mauve-400'
                    }`}
                  >
                    {t('Routine Wellness')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriority('urgent')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      priority === 'urgent'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-plum-900/60 border-mauve-500/30 text-mauve-400'
                    }`}
                  >
                    {t('Urgent (24-48h)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriority('emergency')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      priority === 'emergency'
                        ? 'bg-rose-500/20 border-rose-400 text-rose-300 animate-pulse'
                        : 'bg-plum-900/60 border-mauve-500/30 text-mauve-400'
                    }`}
                  >
                    {t('Critical Emergency')}
                  </button>
                </div>

                {/* Quick chip selector */}
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {QUICK_REASONS.map((qr) => (
                    <button
                      key={qr}
                      type="button"
                      onClick={() => setReason(qr)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg transition-all ${
                        reason === qr
                          ? 'bg-agri text-white font-bold'
                          : 'bg-plum-900 border border-mauve-500/30 text-mauve-300 hover:text-white'
                      }`}
                    >
                      {t(qr)}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={t('Specific symptoms or clinical reason...')}
                  className="w-full px-3 py-2 rounded-xl bg-plum-900 border border-mauve-500/40 text-white text-xs focus:outline-none focus:border-emerald-400"
                />
              </div>

              {/* 6. Pen / Barn Location & Notes */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-mauve-400 flex items-center gap-1 mb-1">
                      <MapPin className="w-3 h-3 text-emerald-400" /> {t('Pen / Barn Location')}
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder={t('e.g. Barn Stall 3, Quarantine Bay')}
                      className="w-full px-3 py-2 rounded-xl bg-plum-900 border border-mauve-500/40 text-white text-xs focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-mauve-400 flex items-center gap-1 mb-1">
                      <FileText className="w-3 h-3 text-emerald-400" /> {t('Additional Clinical Notes')}
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={t('e.g. Started limping yesterday, temperature elevated')}
                      className="w-full px-3 py-2 rounded-xl bg-plum-900 border border-mauve-500/40 text-white text-xs focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>
              </div>

              {/* Submit CTA */}
              <div className="pt-4 border-t border-mauve-500/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs text-mauve-400">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>{t('Saves directly to Supabase table')} <code className="text-emerald-400 font-mono">appointments</code></span>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="btn-secondary-mauve py-2.5 px-4 text-xs font-bold flex-1 sm:flex-none"
                  >
                    {t('Cancel')}
                  </button>

                  <button
                    type="submit"
                    id="submit-appointment-btn"
                    disabled={isSubmitting}
                    className="btn-primary-agri py-2.5 px-6 text-xs font-bold flex items-center justify-center gap-2 flex-1 sm:flex-none"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>{t('Saving to Supabase...')}</span>
                      </>
                    ) : (
                      <>
                        <Calendar className="w-4 h-4" />
                        <span>{t('Confirm & Save Appointment')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
