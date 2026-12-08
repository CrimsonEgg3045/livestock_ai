import React, { useState } from 'react';
import {
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Database,
  Activity,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Wheat,
  Stethoscope,
  UserCheck,
  Building,
  Phone,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserRole } from '../../types/livestock';
import { audioAlerts } from '../../utils/audioAlerts';
import { GoogleSignInButton } from './GoogleSignInButton';

interface Props {
  onSwitchToLogin: () => void;
}

export const SignUpPage: React.FC<Props> = ({ onSwitchToLogin }) => {
  const { signUp, isLoading: authLoading, oauthError, clearOAuthError } = useAuth();
  const { navigateTo } = useLivestock();
  const { t } = useLanguage();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [farmName, setFarmName] = useState('Green Meadows Dairy & Ranch');
  const [role, setRole] = useState<UserRole>('farmer');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successConfirmation, setSuccessConfirmation] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessConfirmation(null);
    clearOAuthError();

    if (!fullName.trim()) {
      setErrorMessage(t('Please enter your full name.'));
      return;
    }

    if (!email || !email.includes('@')) {
      setErrorMessage(t('Please provide a valid email address.'));
      return;
    }

    if (password.length < 6) {
      setErrorMessage(t('Password must be at least 6 characters in length.'));
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage(t('Passwords do not match. Please verify.'));
      return;
    }

    setIsSubmitting(true);

    const result = await signUp({
      email: email.trim(),
      password,
      fullName: fullName.trim(),
      role,
      farmName: farmName.trim(),
      phone: phone.trim() || undefined,
    });

    setIsSubmitting(false);

    if (!result.success) {
      setErrorMessage(result.error || t('Registration could not be completed.'));
      audioAlerts.playChime('alert');
    } else {
      audioAlerts.playChime('success');
      if (result.confirmationRequired) {
        setSuccessConfirmation(
          t('Account successfully registered in Supabase! A verification email has been dispatched to {{email}}. You may sign in once verified.', { email })
        );
      } else {
        // Automatically logged in by Supabase session
        if (role === 'veterinarian') navigateTo('vet-portal');
        else navigateTo('dashboard');
      }
    }
  };

  const rolesConfig: Array<{
    role: UserRole;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    accentColor: string;
    borderActive: string;
  }> = [
    {
      role: 'farmer',
      label: t('Farmer / Herd Owner'),
      description: t('Full herd oversight, biometrics, milk yields, sensor thresholds & appointments'),
      icon: Wheat,
      accentColor: 'text-emerald-400',
      borderActive: 'border-emerald-500 bg-emerald-950/40 text-white',
    },
    {
      role: 'veterinarian',
      label: t('Veterinarian (DVM)'),
      description: t('Clinical triage, differential diagnostics, digital prescriptions & lab reviews'),
      icon: Stethoscope,
      accentColor: 'text-rose-400',
      borderActive: 'border-rose-500 bg-rose-950/40 text-white',
    },
    {
      role: 'worker',
      label: t('Farm Worker'),
      description: t('Daily chore logging, QR ear tag scanning, barn inspection & quick alert flags'),
      icon: UserCheck,
      accentColor: 'text-amber-400',
      borderActive: 'border-amber-500 bg-amber-950/40 text-white',
    },
  ];

  const activeError = errorMessage || oauthError;

  return (
    <div className="auth-shell min-h-[90vh] flex items-center justify-center px-4 py-14 relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-0 right-0 w-1/3 h-[560px] bg-[#5f875f]/5 pointer-events-none" />

      <div className="w-full max-w-xl relative z-10 space-y-8 animate-fadeIn">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="linear-kicker text-xs font-semibold">
            <Database className="w-3.5 h-3.5" />
            <span>{t('Secure account setup')}</span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#83cf5b] flex items-center justify-center border border-[#a9e77e]/60 shadow-[0_12px_35px_rgba(80,160,65,0.2)]">
              <Activity className="w-7 h-7 text-[#10200f] stroke-[2.5]" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-heading font-black text-white tracking-tight">
              {t('Create your workspace')}
            </h1>
          </div>

          <p className="text-sm text-mauve-300 max-w-md mx-auto">
            {t('Start with Google or create an account using your farm email.')}
          </p>
        </div>

        {/* Main Card */}
        <div className="auth-card rounded-2xl p-6 sm:p-9 space-y-6 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />
          {/* Error Banner */}
          {activeError && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-start gap-3 text-xs text-rose-300 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <div className="space-y-1">
                <strong className="block text-rose-200 font-bold">{t('Registration Alert')}</strong>
                <p>{activeError}</p>
              </div>
            </div>
          )}

          {/* Success Confirmation Banner */}
          {successConfirmation ? (
            <div className="space-y-6 animate-fadeIn text-center p-6 rounded-2xl bg-emerald-950/40 border border-emerald-500/40">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/40 shadow-[0_0_30px_rgba(52,211,153,0.3)]">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-heading font-black text-white">{t('Account Created!')}</h3>
                <p className="text-sm text-mauve-300 leading-relaxed">{successConfirmation}</p>
              </div>
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="w-full btn-primary-agri py-3.5 text-xs font-black uppercase tracking-widest"
              >
                {t('Proceed to Login')}
              </button>
            </div>
          ) : (
            <>
              {/* Prominent Google OAuth Registration Button */}
              <div className="space-y-3">
                <GoogleSignInButton
                  variant="prominent"
                  text={t('Register with Google')}
                  onSuccess={() => {
                    // Handled by AuthContext session listener
                  }}
                />

                {/* Divider */}
                <div className="relative flex items-center justify-center my-4">
                  <div className="border-t border-mauve-500/25 w-full" />
                  <span className="bg-plum-900 px-3 text-[10px] font-bold uppercase tracking-widest text-mauve-400 absolute">
                    {t('Or Sign Up with Email')}
                  </span>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5" id="signup-form">
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                    {t('Full Name')}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-mauve-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      id="signup-fullname-input"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Eleanor Sterling"
                      className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-mauve-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all font-mono"
                    />
                  </div>
                </div>

                {/* Email & Phone Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                      {t('Email Address')}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-mauve-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        id="signup-email-input"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="eleanor@farm.ag"
                        className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-mauve-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                      {t('Phone (Optional)')}
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-mauve-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        id="signup-phone-input"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (555) 234-8900"
                        className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-mauve-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Farm / Facility Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                    {t('Farm or Clinical Facility Name')}
                  </label>
                  <div className="relative">
                    <Building className="w-4 h-4 text-mauve-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      id="signup-farmname-input"
                      value={farmName}
                      onChange={(e) => setFarmName(e.target.value)}
                      placeholder="e.g. Green Meadows Dairy & Ranch"
                      className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-mauve-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all font-mono"
                    />
                  </div>
                </div>

                {/* Role Selection */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                    {t('Account Role & Responsibilities')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {rolesConfig.map((item) => {
                      const Icon = item.icon;
                      const isSelected = role === item.role;
                      return (
                        <button
                          type="button"
                          key={item.role}
                          id={`signup-role-${item.role}`}
                          onClick={() => setRole(item.role)}
                          className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                            isSelected
                              ? item.borderActive + ' shadow-[0_0_20px_rgba(52,211,153,0.15)] ring-1 ring-emerald-400'
                              : 'bg-plum-950/80 border-mauve-500/30 text-mauve-400 hover:border-mauve-500/60 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full mb-2">
                            <Icon className={`w-5 h-5 ${item.accentColor}`} />
                            {isSelected && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />}
                          </div>
                          <div>
                            <span className="block text-xs font-bold text-white">{item.label}</span>
                            <span className="text-[10px] text-mauve-400 leading-tight block mt-0.5 line-clamp-2">
                              {item.description}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Password & Confirm Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Password */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                      {t('Password (min 6 chars)')}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-mauve-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        id="signup-password-input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-10 py-3 text-sm text-white placeholder-mauve-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="p-1.5 text-mauve-400 hover:text-white absolute right-3 top-1/2 -translate-y-1/2"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                      {t('Confirm Password')}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-mauve-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        id="signup-confirmpassword-input"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-10 py-3 text-sm text-white placeholder-mauve-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="p-1.5 text-mauve-400 hover:text-white absolute right-3 top-1/2 -translate-y-1/2"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  id="signup-submit-btn"
                  disabled={isSubmitting || authLoading}
                  className="w-full btn-primary-agri py-3.5 text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(52,211,153,0.3)] disabled:opacity-50 transition-all"
                >
                  {isSubmitting || authLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-plum-950" />
                      <span>{t('Creating your account...')}</span>
                    </>
                  ) : (
                    <>
                      <span>{t('Create account')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          {/* Switch to Login */}
          {!successConfirmation && (
            <div className="pt-2 text-center border-t border-mauve-500/20">
              <p className="text-xs text-mauve-300">
                {t('Already have an account?')}{' '}
                <button
                  type="button"
                  id="goto-login-btn"
                  onClick={onSwitchToLogin}
                  className="text-emerald-400 hover:text-emerald-300 font-bold underline underline-offset-4 ml-1 transition-colors"
                >
                  {t('Sign In (Login)')}
                </button>
              </p>
            </div>
          )}
        </div>

        {/* Supabase status footer */}
        <div className="text-center text-xs text-mauve-400 flex items-center justify-center gap-2">
          <Database className="w-3.5 h-3.5 text-emerald-400" />
          <span>{t('Your account and farm data are securely protected')}</span>
        </div>
      </div>
    </div>
  );
};
