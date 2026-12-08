import React, { useState } from 'react';
import { X, Check, Shield, User, Stethoscope, HardHat, Phone, KeyRound, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserRole } from '../../types/livestock';
import { audioAlerts } from '../../utils/audioAlerts';

interface RoleSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RoleSwitcherModal: React.FC<RoleSwitcherModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, loginAs } = useAuth();
  const { t } = useLanguage();
  const [authMode, setAuthMode] = useState<'persona' | 'otp'>('persona');
  const [phoneNumber, setPhoneNumber] = useState('+1 (555) 234-8900');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  if (!isOpen) return null;

  const handleSelectRole = (role: UserRole) => {
    loginAs(role);
    audioAlerts.playChime('success');
    onClose();
  };

  const handleSendOtp = () => {
    setOtpSent(true);
    setOtpCode('8942'); // Simulated OTP
    audioAlerts.playChime('alert');
  };

  const handleVerifyOtp = () => {
    loginAs('farmer');
    audioAlerts.playChime('success');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-xl bg-plum-900 border border-mauve-500/40 rounded-2xl shadow-2xl p-6 sm:p-8 overflow-hidden text-white">
        {/* Ambient background glow */}
        <div className="absolute -top-24 -right-24 w-60 h-60 bg-agri/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-60 h-60 bg-mauve-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-mauve-500/20">
          <div>
            <span className="pill-badge mb-2">{t('Access Control & RBAC')}</span>
            <h3 className="font-heading font-bold text-xl sm:text-2xl text-white">
              {t('Select User Persona & Role')}
            </h3>
            <p className="text-xs text-mauve-300 mt-1">
              {t('Experience the tailored dashboard and permissions for each farm stakeholder.')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-plum-800 text-mauve-300 hover:text-white hover:bg-plum-750 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector: Quick Persona vs Rural Phone OTP */}
        <div className="flex items-center gap-2 p-1 mt-6 mb-6 rounded-xl bg-plum-950 border border-mauve-500/30 text-xs">
          <button
            onClick={() => setAuthMode('persona')}
            className={`flex-1 py-2 rounded-lg font-semibold transition-all ${
              authMode === 'persona'
                ? 'bg-plum-800 text-emerald-400 border border-emerald-500/30 shadow'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            {t('Role Personas (Instant Switch)')}
          </button>
          <button
            onClick={() => setAuthMode('otp')}
            className={`flex-1 py-2 rounded-lg font-semibold transition-all ${
              authMode === 'otp'
                ? 'bg-plum-800 text-emerald-400 border border-emerald-500/30 shadow'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            {t('Rural SMS / OTP Demo')}
          </button>
        </div>

        {authMode === 'persona' ? (
          <div className="space-y-3">
            {/* Persona 1: Farmer */}
            <div
              onClick={() => handleSelectRole('farmer')}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                currentUser.role === 'farmer'
                  ? 'bg-plum-800/90 border-emerald-500/60 shadow-glow-green'
                  : 'bg-plum-850/60 border-mauve-500/30 hover:border-mauve-400 hover:bg-plum-800'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-agri/30 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-sm text-white">Eleanor Sterling</h4>
                    <span className="pill-badge-green text-[10px]">{t('Farmer / Owner')}</span>
                  </div>
                  <p className="text-xs text-mauve-300">Green Meadows Dairy & Ranch ({t('240 Head')})</p>
                  <p className="text-[11px] text-mauve-400 mt-0.5">
                    {t('Permissions: Full herd oversight, AI scanning, alert thresholds, financial ROI analytics.')}
                  </p>
                </div>
              </div>
              {currentUser.role === 'farmer' && (
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-plum-950 flex items-center justify-center font-bold">
                  <Check className="w-4 h-4" />
                </div>
              )}
            </div>

            {/* Persona 2: Veterinarian */}
            <div
              onClick={() => handleSelectRole('veterinarian')}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                currentUser.role === 'veterinarian'
                  ? 'bg-plum-800/90 border-mauve-400 shadow-glow-mauve'
                  : 'bg-plum-850/60 border-mauve-500/30 hover:border-mauve-400 hover:bg-plum-800'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-mauve-500/20 border border-mauve-400/40 flex items-center justify-center text-mauve-300">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-sm text-white">Dr. Sarah Jenkins, DVM</h4>
                    <span className="pill-badge text-[10px]">{t('Attending Veterinarian')}</span>
                  </div>
                  <p className="text-xs text-mauve-300">Valley Agricultural Veterinary Clinic</p>
                  <p className="text-[11px] text-mauve-400 mt-0.5">
                    {t('Permissions: Clinical case triage, prescription authoring, quarantine orders, vet notes.')}
                  </p>
                </div>
              </div>
              {currentUser.role === 'veterinarian' && (
                <div className="w-6 h-6 rounded-full bg-mauve-400 text-plum-950 flex items-center justify-center font-bold">
                  <Check className="w-4 h-4" />
                </div>
              )}
            </div>

            {/* Persona 3: Farm Worker */}
            <div
              onClick={() => handleSelectRole('worker')}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                currentUser.role === 'worker'
                  ? 'bg-plum-800/90 border-amber-500/60'
                  : 'bg-plum-850/60 border-mauve-500/30 hover:border-mauve-400 hover:bg-plum-800'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <HardHat className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-sm text-white">Marcus Vance</h4>
                    <span className="pill-badge-amber text-[10px]">{t('Field Farm Worker')}</span>
                  </div>
                  <p className="text-xs text-mauve-300">{t('Assigned:')} Barn A, Barn B, Quarantine Q1</p>
                  <p className="text-[11px] text-mauve-400 mt-0.5">
                    {t('Permissions: Rapid daily observations, feed intake logging, emergency alert trigger.')}
                  </p>
                </div>
              </div>
              {currentUser.role === 'worker' && (
                <div className="w-6 h-6 rounded-full bg-amber-400 text-plum-950 flex items-center justify-center font-bold">
                  <Check className="w-4 h-4" />
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Rural SMS / Phone OTP Login Simulator */
          <div className="p-4 rounded-xl bg-plum-850 border border-mauve-500/30 space-y-4">
            <p className="text-xs text-mauve-300">
              {t('For low-literacy or remote areas with no email access, workers log in via instant one-time SMS passcodes.')}
            </p>

            <div>
              <label className="block text-xs font-semibold text-mauve-300 mb-1">
                {t('Farmer / Worker Mobile Phone Number:')}
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Phone className="w-4 h-4 absolute left-3 top-3 text-mauve-400" />
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400 font-mono"
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
                <button
                  onClick={handleSendOtp}
                  className="btn-secondary-mauve text-xs py-2"
                >
                  {t('Send OTP')}
                </button>
              </div>
            </div>

            {otpSent && (
              <div className="p-3 rounded-xl bg-agri-dark/40 border border-agri/40 space-y-2 animate-fadeIn">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-emerald-300 font-semibold">{t('Demo SMS Received:')}</span>
                  <span className="font-mono font-bold text-white bg-plum-950 px-2 py-0.5 rounded border border-emerald-500/40">
                    {t('OTP Code: 8942')}
                  </span>
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <KeyRound className="w-4 h-4 absolute left-3 top-3 text-mauve-400" />
                    <input
                      type="text"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400 font-mono tracking-widest text-center font-bold"
                      placeholder={t('Enter 4-digit code')}
                    />
                  </div>
                  <button
                    onClick={handleVerifyOtp}
                    className="btn-primary-agri text-xs py-2"
                  >
                    {t('Verify & Enter')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
