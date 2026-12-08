import React, { useState } from 'react';
import {
  Wheat,
  Stethoscope,
  UserCheck,
  ShieldCheck,
  Building,
  Phone,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserRole } from '../../types/livestock';
import { audioAlerts } from '../../utils/audioAlerts';

export const GoogleOnboardingModal: React.FC = () => {
  const { user, isGoogleOnboardingOpen, completeGoogleOnboarding } = useAuth();
  const { navigateTo } = useLivestock();
  const { t } = useLanguage();

  const [selectedRole, setSelectedRole] = useState<UserRole>('farmer');
  const [farmName, setFarmName] = useState('Green Meadows Dairy & Ranch');
  const [phone, setPhone] = useState(user?.phone || '+1 (555) 439-0192');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isGoogleOnboardingOpen || !user) return null;

  const rolesConfig: Array<{
    role: UserRole;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    accentColor: string;
    borderActive: string;
    badge: string;
  }> = [
    {
      role: 'farmer',
      label: t('Farmer / Herd Owner'),
      description: t('Comprehensive herd oversight, milk yield metrics, sensor thresholds & appointments'),
      icon: Wheat,
      accentColor: 'text-emerald-400',
      borderActive: 'border-emerald-500 bg-emerald-950/50 text-white shadow-[0_0_20px_rgba(52,211,153,0.2)] ring-1 ring-emerald-400',
      badge: t('Herd Oversight'),
    },
    {
      role: 'veterinarian',
      label: t('Veterinarian (DVM)'),
      description: t('Clinical triage, differential diagnostics, digital prescriptions & lab health reviews'),
      icon: Stethoscope,
      accentColor: 'text-rose-400',
      borderActive: 'border-rose-500 bg-rose-950/50 text-white shadow-[0_0_20px_rgba(244,63,94,0.2)] ring-1 ring-rose-400',
      badge: t('Clinical Rx'),
    },
    {
      role: 'worker',
      label: t('Farm Worker'),
      description: t('Daily chore logging, QR ear tag scanning, barn inspection & quick alert flags'),
      icon: UserCheck,
      accentColor: 'text-amber-400',
      borderActive: 'border-amber-500 bg-amber-950/50 text-white shadow-[0_0_20px_rgba(245,158,11,0.2)] ring-1 ring-amber-400',
      badge: t('Field Operations'),
    },
    {
      role: 'admin',
      label: t('Station Administrator'),
      description: t('Multi-farm cluster monitoring, IoT gateway diagnostics, and platform security'),
      icon: ShieldCheck,
      accentColor: 'text-purple-400',
      borderActive: 'border-purple-500 bg-purple-950/50 text-white shadow-[0_0_20px_rgba(168,85,247,0.2)] ring-1 ring-purple-400',
      badge: t('Full Access'),
    },
  ];

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    const res = await completeGoogleOnboarding({
      role: selectedRole,
      farmName: farmName.trim() || 'Green Meadows Dairy & Ranch',
      phone: phone.trim() || undefined,
    });

    setIsSubmitting(false);

    if (res.success) {
      audioAlerts.playChime('success');
      if (selectedRole === 'veterinarian') {
        navigateTo('vet-portal');
      } else {
        navigateTo('dashboard');
      }
    } else {
      setErrorMessage(res.error || t('Failed to complete station setup.'));
      audioAlerts.playChime('alert');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-plum-950/85 backdrop-blur-md animate-fadeIn">
      <div className="bg-plum-900 border border-mauve-500/30 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-[0_25px_70px_rgba(0,0,0,0.8)] space-y-6 relative max-h-[90vh] overflow-y-auto">
        {/* Header with Google User Info */}
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t('Google Authentication Verified')}</span>
          </div>

          <div className="flex items-center gap-3 pt-1">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full border-2 border-emerald-400/40 object-cover shadow-[0_0_15px_rgba(52,211,153,0.3)]"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-lg border border-emerald-400/40">
                {user.name.charAt(0)}
              </div>
            )}
            <div>
              <h2 className="text-xl font-heading font-black text-white">
                {t('Welcome,')} {user.name}!
              </h2>
              <p className="text-xs text-mauve-300 font-mono">
                {user.email}
              </p>
            </div>
          </div>

          <p className="text-xs text-mauve-300 leading-relaxed border-t border-mauve-500/20 pt-3">
            {t('Please designate your operational role and farm details to configure your personalized dashboard views and permissions in Supabase.')}
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center gap-2.5 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleConfirm} className="space-y-5" id="google-onboarding-form">
          {/* Role Selection Grid */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
              {t('Select Your Role & Permissions')}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {rolesConfig.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedRole === item.role;
                return (
                  <button
                    type="button"
                    key={item.role}
                    id={`onboarding-role-${item.role}`}
                    onClick={() => setSelectedRole(item.role)}
                    className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                      isSelected
                        ? item.borderActive
                        : 'bg-plum-950/80 border-mauve-500/20 text-mauve-400 hover:border-mauve-500/50 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <div className="flex items-center gap-2">
                        <Icon className={`w-4 h-4 ${item.accentColor}`} />
                        <span className="text-xs font-bold text-white">{item.label}</span>
                      </div>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </div>
                    <span className="text-[10px] text-mauve-400 leading-snug line-clamp-2">
                      {item.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Farm & Phone Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                {t('Farm or Facility Name')}
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-mauve-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  id="onboarding-farm-name"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder="Green Meadows Ranch"
                  className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-3 py-2.5 text-xs text-white placeholder-mauve-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                {t('Contact Phone')}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-mauve-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  id="onboarding-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 234-8900"
                  className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-3 py-2.5 text-xs text-white placeholder-mauve-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all font-mono"
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            id="onboarding-submit-btn"
            disabled={isSubmitting}
            className="w-full btn-primary-agri py-3.5 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(52,211,153,0.3)] disabled:opacity-50 transition-all"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-plum-950" />
                <span>{t('Saving Profile to Supabase...')}</span>
              </>
            ) : (
              <>
                <span>{t('Complete Station Setup & Launch Dashboard')}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
