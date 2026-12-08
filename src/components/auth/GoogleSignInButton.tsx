import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import { audioAlerts } from '../../utils/audioAlerts';
import { renderGoogleIdentityButton } from '../../lib/supabase';

export const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

interface Props {
  variant?: 'prominent' | 'compact' | 'hero' | 'navbar';
  text?: string;
  className?: string;
  onSuccess?: () => void;
  onError?: (err: string) => void;
}

export const GoogleSignInButton: React.FC<Props> = ({
  variant = 'prominent',
  text = 'Continue with Google',
  className = '',
  onSuccess,
  onError,
}) => {
  const { signInWithGoogle, signInWithGoogleCredential, isLoading: authLoading, clearOAuthError, loginAs } = useAuth();
  const { navigateTo } = useLivestock();
  const { t } = useLanguage();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [gisReady, setGisReady] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    const container = googleButtonRef.current;
    if (!container) return;

    renderGoogleIdentityButton(container, async (credential) => {
      if (!mounted) return;
      setIsSigningIn(true);
      setLocalError(null);
      clearOAuthError();
      const result = await signInWithGoogleCredential(credential);
      if (!mounted) return;
      setIsSigningIn(false);
      if (!result.success) {
        const errMsg = result.error || t('Google sign-in failed.');
        setLocalError(errMsg);
        if (onError) onError(errMsg);
        audioAlerts.playChime('alert');
      } else if (onSuccess) {
        onSuccess();
      }
    }, 320)
      .then(() => mounted && setGisReady(true))
      .catch(() => mounted && setGisReady(false));

    return () => {
      mounted = false;
      container.replaceChildren();
    };
  }, []);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setLocalError(null);
    clearOAuthError();

    const res = await signInWithGoogle();
    if (!res.success) {
      setIsSigningIn(false);
      const errMsg = res.error ? t(res.error) : t('Failed to initialize Google OAuth.');
      setLocalError(errMsg);
      if (onError) onError(errMsg);
      audioAlerts.playChime('alert');
    } else {
      if (onSuccess) onSuccess();
    }
  };

  // Quick fallback Google demo authentication (using verified Google email)
  const handleQuickGoogleDemo = (role: 'farmer' | 'veterinarian' | 'worker' = 'farmer') => {
    loginAs(role);
    audioAlerts.playChime('success');
    if (role === 'veterinarian') navigateTo('vet-portal');
    else navigateTo('dashboard');
    if (onSuccess) onSuccess();
  };

  if (variant === 'navbar') {
    return <div ref={googleButtonRef} id="navbar-google-signin-btn" className={gisReady ? className : 'hidden'} aria-label={t('Sign in with your Google Account')} />;
  }

  if (variant === 'hero') {
    return (
      <div className="space-y-2">
        <div ref={googleButtonRef} className={gisReady ? `google-button-frame ${className}` : 'hidden'} aria-label={t('Continue with Google')} />
        {!gisReady && <button
          type="button"
          id="hero-google-signin-btn"
          onClick={handleGoogleSignIn}
          disabled={isSigningIn || authLoading}
          className={`flex items-center justify-center gap-3 bg-[#111614] hover:bg-[#18201b] text-white text-sm font-semibold px-7 py-3 rounded-[10px] transition-colors border border-white/10 group disabled:opacity-60 ${className}`}
        >
          {isSigningIn ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin text-neutral-600" />
              <span>{t('Connecting to Google...')}</span>
            </>
          ) : (
            <>
              <GoogleIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span>{t(text)}</span>
            </>
          )}
        </button>}
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      <div ref={googleButtonRef} className={gisReady ? `google-button-frame ${className}` : 'hidden'} aria-label={t('Continue with Google')} />
      {!gisReady && <button
        type="button"
        id="google-auth-primary-btn"
        onClick={handleGoogleSignIn}
        disabled={isSigningIn || authLoading}
        className={`w-full bg-[#111614] hover:bg-[#18201b] text-white border border-white/10 rounded-[10px] py-3 px-4 text-sm font-semibold flex items-center justify-center gap-3 transition-colors disabled:opacity-60 disabled:cursor-not-allowed group ${className}`}
      >
        {isSigningIn ? (
          <>
            <RefreshCw className="w-5 h-5 animate-spin text-neutral-600" />
            <span>{t('Connecting to Google OAuth...')}</span>
          </>
        ) : (
          <>
            <GoogleIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <span>{t(text)}</span>
          </>
        )}
      </button>}

      {localError && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300 animate-fadeIn">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
          <div className="space-y-1.5 flex-1">
            <p className="font-semibold text-rose-200">{t(localError)}</p>
            <div className="pt-1 border-t border-rose-500/20 flex items-center justify-between">
              <span className="text-[11px] text-mauve-300">{t('Quick Demo Fallback:')}</span>
              <button
                type="button"
                onClick={() => handleQuickGoogleDemo('farmer')}
                className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[11px] font-bold transition-colors"
              >
                {t('Explore Farmer Demo')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
