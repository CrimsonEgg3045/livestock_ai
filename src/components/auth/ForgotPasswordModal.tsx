import React, { useState } from 'react';
import { Mail, ArrowRight, CheckCircle2, AlertCircle, RefreshCw, Sparkles, Database } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { audioAlerts } from '../../utils/audioAlerts';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const ForgotPasswordModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { resetPassword } = useAuth();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setErrorMessage(t('Please enter a valid email address.'));
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const res = await resetPassword(email);
    setIsSubmitting(false);

    if (res.error) {
      setErrorMessage(res.error);
      audioAlerts.playChime('alert');
    } else {
      setSuccessMessage(t('Password recovery link has been dispatched to {{email}}. Please check your inbox or spam folder.', { email }));
      audioAlerts.playChime('success');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-plum-950/80 backdrop-blur-md animate-fadeIn">
      <div
        className="w-full max-w-md bg-plum-900 border border-mauve-500/30 rounded-3xl p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.6)] space-y-6 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Glow Accent */}
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="pill-badge-green text-[10px]">Supabase Auth</span>
              <span className="text-xs text-mauve-400 font-mono">{t('Recovery')}</span>
            </div>
            <h3 className="text-xl font-heading font-black text-white">{t('Reset Account Password')}</h3>
            <p className="text-xs text-mauve-300">
              {t('Enter your registered LiveStockAI account email to receive recovery instructions.')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-mauve-400 hover:text-white hover:bg-plum-800 transition-colors"
          >
            ✕
          </button>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3 text-xs text-emerald-300">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
              <div className="space-y-1">
                <strong className="block text-white font-bold">{t('Email Dispatched!')}</strong>
                <p>{successMessage}</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full btn-primary-agri py-3 text-xs font-bold"
            >
              {t('Return to Login')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-mauve-300">
                {t('Registered Email Address')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-mauve-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. farmer@greenmeadows.agri"
                  className="w-full bg-plum-950/80 border border-mauve-500/30 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-mauve-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all font-mono"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-mauve-400 hover:text-white transition-colors"
              >
                {t('Cancel')}
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary-agri py-2.5 px-5 text-xs font-bold flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>{t('Transmitting...')}</span>
                  </>
                ) : (
                  <>
                    <span>{t('Send Reset Instructions')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        <div className="pt-3 border-t border-mauve-500/20 flex items-center justify-between text-[11px] text-mauve-400">
          <span className="flex items-center gap-1">
            <Database className="w-3 h-3 text-emerald-400" />
            {t('A password-reset link will be sent to your verified email address.')}
          </span>
          <span className="flex items-center gap-1 text-emerald-400">
            <Sparkles className="w-3 h-3" />
            {t('TLS 1.3 Encrypted')}
          </span>
        </div>
      </div>
    </div>
  );
};
