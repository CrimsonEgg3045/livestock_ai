import React, { useState } from 'react';
import {
  X,
  Mail,
  Lock,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  Eye,
  EyeOff,
  Database,
  UploadCloud,
  ExternalLink,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const AccountSettingsModal: React.FC = () => {
  const { t } = useLanguage();
  const {
    currentUser,
    isAccountSettingsOpen,
    setIsAccountSettingsOpen,
    setIsLoginAuditModalOpen,
    updateEmail,
    verifyEmailOtp,
    updatePassword,
    loginHistory,
    importLoginsToSupabase,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'email' | 'password' | 'audit'>('email');
  const [isImporting, setIsImporting] = useState(false);
  const [auditMessage, setAuditMessage] = useState<string | null>(null);

  // Email state
  const [newEmail, setNewEmail] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [emailStep, setEmailStep] = useState<'request' | 'verify'>('request');
  const [emailSuccessMsg, setEmailSuccessMsg] = useState('');
  const [emailErrorMsg, setEmailErrorMsg] = useState('');

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordSuccessMsg, setPasswordSuccessMsg] = useState('');
  const [passwordErrorMsg, setPasswordErrorMsg] = useState('');

  if (!isAccountSettingsOpen) return null;

  const handleQuickImportLogins = async () => {
    setIsImporting(true);
    setAuditMessage(null);
    try {
      const res = await importLoginsToSupabase();
      if (res.successCount > 0) {
        setAuditMessage(t('Successfully synced {{count}} login credential records to Supabase!', { count: res.successCount }));
      } else if (res.error) {
        setAuditMessage(t('Sync note: {{error}}', { error: res.error }));
      }
    } catch (e: any) {
      setAuditMessage(e.message ? t(e.message) : t('Import failed'));
    } finally {
      setIsImporting(false);
    }
  };

  // Handle Email Update Request
  const handleRequestEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailErrorMsg('');
    setEmailSuccessMsg('');

    if (!newEmail.trim() || newEmail.trim() === currentUser.email) {
      setEmailErrorMsg(t('Please enter a new email address different from your current one.'));
      return;
    }

    setIsUpdatingEmail(true);
    try {
      const res = await updateEmail(newEmail.trim());
      if (res.success) {
        setEmailSuccessMsg(
          t('Confirmation code / link sent to {{email}}. Please enter the 6-digit OTP or click the email link.', { email: newEmail.trim() })
        );
        setEmailStep('verify');
      } else {
        setEmailErrorMsg(res.error ? t(res.error) : t('Failed to update email address.'));
      }
    } catch (err: any) {
      setEmailErrorMsg(err.message ? t(err.message) : t('An error occurred while updating email.'));
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  // Handle OTP Verification for Email Change
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailErrorMsg('');
    setEmailSuccessMsg('');

    if (!otpToken.trim()) {
      setEmailErrorMsg(t('Please enter the 6-digit OTP code received.'));
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const res = await verifyEmailOtp({
        email: newEmail.trim(),
        token: otpToken.trim(),
        type: 'email_change',
      });

      if (res.success) {
        setEmailSuccessMsg(t('Email address verified and updated successfully!'));
        setOtpToken('');
        setTimeout(() => {
          setEmailStep('request');
          setNewEmail('');
        }, 2000);
      } else {
        // Fallback check with generic email type if email_change token format varies
        const fallbackRes = await verifyEmailOtp({
          email: newEmail.trim(),
          token: otpToken.trim(),
          type: 'email',
        });

        if (fallbackRes.success) {
          setEmailSuccessMsg(t('Email address verified and updated successfully!'));
          setOtpToken('');
          setTimeout(() => {
            setEmailStep('request');
            setNewEmail('');
          }, 2000);
        } else {
          setEmailErrorMsg(res.error ? t(res.error) : t('Invalid or expired OTP token. Please check and try again.'));
        }
      }
    } catch (err: any) {
      setEmailErrorMsg(err.message ? t(err.message) : t('Verification failed. Please retry.'));
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // Handle Password Update
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordErrorMsg('');
    setPasswordSuccessMsg('');

    if (newPassword.length < 6) {
      setPasswordErrorMsg(t('Password must be at least 6 characters long.'));
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordErrorMsg(t('Passwords do not match.'));
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await updatePassword(newPassword);
      if (res.success) {
        setPasswordSuccessMsg(t('Your password has been securely updated in Supabase!'));
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPasswordErrorMsg(res.error ? t(res.error) : t('Failed to update password.'));
      }
    } catch (err: any) {
      setPasswordErrorMsg(err.message ? t(err.message) : t('An error occurred while updating password.'));
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-plum-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#181222] border border-mauve-500/30 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-mauve-500/20 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading font-extrabold text-lg text-white">{t('Account & Security')}</h3>
              <p className="text-xs text-mauve-400">{t('Supabase Auth credentials management')}</p>
            </div>
          </div>
          <button
            onClick={() => setIsAccountSettingsOpen(false)}
            className="p-2 rounded-xl text-mauve-400 hover:text-white hover:bg-plum-800 transition-colors"
            title={t('Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex rounded-2xl bg-plum-950/70 p-1 border border-mauve-500/20 mb-6">
          <button
            onClick={() => setActiveTab('email')}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'email'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{t('Update Email')}</span>
          </button>
          <button
            onClick={() => setActiveTab('password')}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'password'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{t('Change Password')}</span>
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'audit'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t('Supabase Logins')} ({loginHistory.length})</span>
          </button>
        </div>

        {/* TAB 1: Email Update */}
        {activeTab === 'email' && (
          <div className="space-y-5">
            {/* Current Email Info */}
            <div className="p-3.5 rounded-2xl bg-plum-950/60 border border-mauve-500/20 flex items-center justify-between">
              <div>
                <span className="block text-[10px] font-bold text-mauve-500 uppercase tracking-wider">
                  {t('Current Email Address')}
                </span>
                <span className="text-xs font-mono font-bold text-white">{currentUser.email || t('No email attached')}</span>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                {t('Active')}
              </span>
            </div>

            {/* Status alerts */}
            {emailErrorMsg && (
              <div className="p-3.5 rounded-xl bg-red-500/20 border border-red-500/30 text-red-300 text-xs flex items-start gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{emailErrorMsg}</span>
              </div>
            )}

            {emailSuccessMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{emailSuccessMsg}</span>
              </div>
            )}

            {emailStep === 'request' ? (
              <form onSubmit={handleRequestEmailChange} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-mauve-300 mb-1.5">
                    {t('New Email Address')}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-mauve-500 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder={t('e.g. valid.email@supabase.io')}
                      className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-mauve-600 focus:outline-none focus:border-emerald-400 font-mono"
                    />
                  </div>
                  <p className="text-[11px] text-mauve-400 mt-1.5 leading-relaxed">
                    {t('Supabase will trigger a confirmation link and a 6-digit verification OTP to the new email address.')}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3">
                  <button
                    type="submit"
                    disabled={isUpdatingEmail || !newEmail.trim()}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-plum-950 font-black text-xs tracking-wide flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    {isUpdatingEmail ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{t('Sending Request...')}</span>
                      </>
                    ) : (
                      <>
                        <span>{t('Send Confirmation')}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              /* OTP Verification Step */
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-mauve-300 mb-1.5">
                    {t('Enter 6-Digit OTP Code')}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-emerald-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      maxLength={8}
                      required
                      value={otpToken}
                      onChange={(e) => setOtpToken(e.target.value)}
                      placeholder={t('e.g. 123456')}
                      className="w-full bg-plum-950 border border-emerald-500/40 rounded-xl pl-10 pr-4 py-2.5 text-sm font-mono tracking-widest text-emerald-300 focus:outline-none focus:border-emerald-400 text-center"
                    />
                  </div>
                  <p className="text-[11px] text-mauve-400 mt-1.5">
                    {t('Sent to')} <strong className="text-white font-mono">{newEmail}</strong>{t('. You can also click the link in your inbox.')}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setEmailStep('request')}
                    className="text-xs text-mauve-400 hover:text-white flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t('Change Email Address')}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={isVerifyingOtp || !otpToken.trim()}
                    className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-plum-950 font-black text-xs tracking-wide flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    {isVerifyingOtp ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{t('Verifying...')}</span>
                      </>
                    ) : (
                      <>
                        <span>{t('Verify & Complete')}</span>
                        <CheckCircle2 className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* TAB 2: Password Update */}
        {activeTab === 'password' && (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            {passwordErrorMsg && (
              <div className="p-3.5 rounded-xl bg-red-500/20 border border-red-500/30 text-red-300 text-xs flex items-start gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{passwordErrorMsg}</span>
              </div>
            )}

            {passwordSuccessMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{passwordSuccessMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-mauve-300 mb-1.5">
                {t('New Password')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-mauve-500 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t('Enter new password (min. 6 chars)')}
                  className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-mauve-600 focus:outline-none focus:border-emerald-400 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-mauve-500 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-mauve-300 mb-1.5">
                {t('Confirm New Password')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-mauve-500 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('Confirm new password')}
                  className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-mauve-600 focus:outline-none focus:border-emerald-400 font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="submit"
                disabled={isUpdatingPassword || !newPassword || !confirmPassword}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-plum-950 font-black text-xs tracking-wide flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                {isUpdatingPassword ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t('Updating Password...')}</span>
                  </>
                ) : (
                  <>
                    <span>{t('Update Password')}</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: Supabase Login Credentials & Audit */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-plum-950/70 border border-mauve-500/20">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    {t('Supabase Login Credential Pipeline')}
                  </h4>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {loginHistory.filter((r) => r.syncedToSupabase).length} / {loginHistory.length} {t('Synced')}
                </span>
              </div>
              <p className="text-xs text-mauve-300 leading-relaxed">
                {t('All login attempts (Google OAuth, Email/Password, Sessions) record the authenticated email, timestamp, user persona, role, and client device specs directly to the Supabase database.')}
              </p>

              {auditMessage && (
                <div className="mt-3 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{auditMessage}</span>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={handleQuickImportLogins}
                  disabled={isImporting}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-plum-950 font-bold text-xs flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{t('Syncing...')}</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>{t('Share / Sync All to Supabase')}</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    setIsAccountSettingsOpen(false);
                    setIsLoginAuditModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-plum-800 hover:bg-plum-700 text-mauve-200 hover:text-white border border-mauve-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-mauve-300" />
                  <span>{t('Open Full Audit & Export Center')}</span>
                </button>
              </div>
            </div>

            {/* Recent Login List preview */}
            <div>
              <h5 className="text-[11px] font-bold uppercase tracking-wider text-mauve-400 mb-2">
                {t('Recent Authenticated Sessions')}
              </h5>
              <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1">
                {loginHistory.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-xl bg-plum-950/50 border border-mauve-500/20 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-plum-800 flex items-center justify-center font-bold text-emerald-400 text-xs">
                        {log.loginMethod === 'google_oauth' ? 'G' : 'U'}
                      </div>
                      <div>
                        <div className="font-semibold text-white">{log.email}</div>
                        <div className="text-[10px] text-mauve-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-mauve-500" />
                          <span>{new Date(log.loginTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                          <span>•</span>
                          <span className="capitalize">{t(log.loginMethod.replace(/_/g, ' '))}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[10px]">
                      {log.syncedToSupabase ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" /> {t('Synced')}
                        </span>
                      ) : (
                        <span className="text-amber-400 font-bold">{t('Local')}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
