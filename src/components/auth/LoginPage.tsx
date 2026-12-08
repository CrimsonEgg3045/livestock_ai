import React, { useState } from 'react';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  Activity,
  AlertCircle,
  RefreshCw,
  UserCheck,
  Stethoscope,
  Wheat,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserRole } from '../../types/livestock';
import { audioAlerts } from '../../utils/audioAlerts';
import { ForgotPasswordModal } from './ForgotPasswordModal';
import { GoogleSignInButton } from './GoogleSignInButton';

interface Props {
  onSwitchToSignUp: () => void;
  onExplorePreview?: () => void;
}

export const LoginPage: React.FC<Props> = ({ onSwitchToSignUp, onExplorePreview }) => {
  const { login, loginAs, isLoading: authLoading, oauthError, clearOAuthError } = useAuth();
  const { isSupabaseConnected, navigateTo } = useLivestock();
  const { t } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage(t('Please provide both email and password.'));
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    clearOAuthError();

    const result = await login(email.trim(), password);
    setIsSubmitting(false);

    if (!result.success) {
      setErrorMessage(result.error || t('Invalid credentials or user does not exist.'));
      audioAlerts.playChime('alert');
    } else {
      audioAlerts.playChime('success');
      // Role-based redirect
      const userRole = result.user?.role || 'farmer';
      if (userRole === 'admin') navigateTo('dashboard');
      else if (userRole === 'veterinarian') navigateTo('vet-portal');
      else if (userRole === 'worker') navigateTo('dashboard');
      else navigateTo('dashboard');
    }
  };

  // Demo Quick-Login Presets (convenient for instant testing with pre-mapped roles)
  const handleQuickDemoLogin = (role: UserRole, demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('DemoPass123!');
    loginAs(role);
    audioAlerts.playChime('success');
    if (role === 'veterinarian') navigateTo('vet-portal');
    else navigateTo('dashboard');
  };

  const activeError = errorMessage || oauthError;

  return (
    <div className="auth-shell min-h-[90vh] flex items-center justify-center px-4 py-14 relative overflow-hidden">

      <div className="w-full max-w-lg relative z-10 space-y-8 animate-fadeIn">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="linear-kicker text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#8ab981]" />
            <span>{t('Secure herd workspace')}</span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#83cf5b] flex items-center justify-center border border-[#a9e77e]/60 shadow-[0_12px_35px_rgba(80,160,65,0.2)]">
              <Activity className="w-7 h-7 text-[#10200f] stroke-[2.5]" />
            </div>
            <h1 className="text-4xl sm:text-5xl font-heading font-bold text-white tracking-tight">
              LiveStock
            </h1>
          </div>

          <p className="text-sm text-mauve-300 max-w-sm mx-auto">
            {t('One place for herd health, field checks, records, and vet coordination.')}
          </p>
        </div>

        {/* Main Authentication Card */}
        <div className="auth-card rounded-2xl p-6 sm:p-9 space-y-6 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />
          <div className="border-b border-mauve-500/20 pb-4">
            <h2 className="text-2xl font-heading font-bold text-white">{t('Welcome back')}</h2>
            <p className="text-xs text-mauve-300 mt-1">
              {t('Continue with Google or use the email registered to your farm.')}
            </p>
          </div>

          {/* Error Banner */}
          {activeError && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-start gap-3 text-xs text-rose-300 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <div className="space-y-1">
                <strong className="block text-rose-200 font-bold">{t('Authentication Alert')}</strong>
                <p>{activeError}</p>
              </div>
            </div>
          )}

          {/* Prominent Google OAuth Button */}
          <div className="space-y-3">
            <GoogleSignInButton
              variant="prominent"
              text={t('Continue with Google')}
              onSuccess={() => {
                // On successful sign in, navigate if role established
              }}
            />

            {/* Divider */}
            <div className="relative flex items-center justify-center my-4">
              <div className="border-t border-mauve-500/25 w-full" />
              <span className="bg-plum-900 px-3 text-[10px] font-bold uppercase tracking-widest text-mauve-400 absolute">
                  {t('Or use email')}
              </span>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5" id="login-form">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                {t('Email Address')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-mauve-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  id="login-email-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="farmer@greenmeadows.agri"
                  className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-mauve-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all font-mono"
                />
              </div>
            </div>

            {/* Password Field with Show/Hide */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                  {t('Account Password')}
                </label>
                <button
                  type="button"
                  id="forgot-password-link"
                  onClick={() => setIsForgotModalOpen(true)}
                  className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors font-semibold"
                >
                  {t('Forgot password?')}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-mauve-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  id="login-password-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-11 py-3 text-sm text-white placeholder-mauve-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all font-mono"
                />
                <button
                  type="button"
                  id="toggle-password-visibility-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1.5 rounded-lg text-mauve-400 hover:text-white absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                  title={showPassword ? t('Hide password') : t('Show password')}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              id="login-submit-btn"
              disabled={isSubmitting || authLoading}
              className="w-full btn-primary-agri py-3.5 text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(52,211,153,0.3)] disabled:opacity-50 transition-all"
            >
              {isSubmitting || authLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-plum-950" />
                  <span>{t('Signing you in...')}</span>
                </>
              ) : (
                <>
                  <span>{t('Sign in')}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Switch to Sign Up */}
          <div className="pt-2 text-center border-t border-mauve-500/20">
            <p className="text-xs text-mauve-300">
              {t("Don't have an account on this station?")}{' '}
              <button
                type="button"
                id="goto-signup-btn"
                onClick={onSwitchToSignUp}
                className="text-emerald-400 hover:text-emerald-300 font-bold underline underline-offset-4 ml-1 transition-colors"
              >
                {t('Create Account (Sign Up)')}
              </button>
            </p>
          </div>

          {/* Quick Role Simulation / Fast Test Presets */}
          <div className="pt-4 border-t border-mauve-500/20 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider font-bold text-mauve-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                {t('Explore a demo role')}
              </span>
              <span className="text-[10px] text-mauve-500">{t('No account needed')}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                id="quick-login-farmer"
                onClick={() => handleQuickDemoLogin('farmer', 'eleanor@greenmeadows.agri')}
                className="p-2 rounded-xl bg-plum-950/80 hover:bg-emerald-950/40 border border-mauve-500/20 hover:border-emerald-500/40 flex flex-col items-center gap-1 text-center transition-all group"
              >
                <Wheat className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                <span className="text-[11px] font-bold text-white">{t('Farmer')}</span>
                <span className="text-[9px] text-mauve-400">{t('Herd Ops')}</span>
              </button>

              <button
                type="button"
                id="quick-login-vet"
                onClick={() => handleQuickDemoLogin('veterinarian', 'dr.jenkins@valleyvet.org')}
                className="p-2 rounded-xl bg-plum-950/80 hover:bg-rose-950/40 border border-mauve-500/20 hover:border-rose-500/40 flex flex-col items-center gap-1 text-center transition-all group"
              >
                <Stethoscope className="w-4 h-4 text-rose-400 group-hover:scale-110 transition-transform" />
                <span className="text-[11px] font-bold text-white">{t('Veterinarian')}</span>
                <span className="text-[9px] text-mauve-400">{t('Clinical Rx')}</span>
              </button>

              <button
                type="button"
                id="quick-login-worker"
                onClick={() => handleQuickDemoLogin('worker', 'marcus.v@greenmeadows.agri')}
                className="p-2 rounded-xl bg-plum-950/80 hover:bg-amber-950/40 border border-mauve-500/20 hover:border-amber-500/40 flex flex-col items-center gap-1 text-center transition-all group"
              >
                <UserCheck className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                <span className="text-[11px] font-bold text-white">{t('Farm Worker')}</span>
                <span className="text-[9px] text-mauve-400">{t('QR & Barns')}</span>
              </button>

              <button
                type="button"
                id="quick-login-admin"
                onClick={() => handleQuickDemoLogin('admin', 'admin@livestockai.ag')}
                className="p-2 rounded-xl bg-plum-950/80 hover:bg-purple-950/40 border border-mauve-500/20 hover:border-purple-500/40 flex flex-col items-center gap-1 text-center transition-all group"
              >
                <ShieldCheck className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                <span className="text-[11px] font-bold text-white">{t('Admin')}</span>
                <span className="text-[9px] text-mauve-400">{t('Full Access')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Supabase Integration Details Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-mauve-400">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isSupabaseConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
            <span>{t('Service status:')} <strong className="text-white">{isSupabaseConnected ? t('Online') : t('Unavailable')}</strong></span>
          </div>

          {onExplorePreview && (
            <button
              onClick={onExplorePreview}
              className="text-xs text-mauve-300 hover:text-white underline underline-offset-2 transition-colors"
            >
              {t('Explore the product →')}
            </button>
          )}
        </div>
      </div>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={isForgotModalOpen}
        onClose={() => setIsForgotModalOpen(false)}
      />
    </div>
  );
};
