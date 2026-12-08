import React, { useState, useEffect } from 'react';
import {
  X,
  Database,
  Cloud,
  CheckCircle2,
  AlertCircle,
  Download,
  UploadCloud,
  RefreshCw,
  Clock,
  User,
  Globe,
  Check,
  Search,
  KeyRound,
  Laptop,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/livestock';
import { exportLoginCredentialsToCSV } from '../../lib/supabase';
import { audioAlerts } from '../../utils/audioAlerts';
import { useLanguage } from '../../context/LanguageContext';

export const LoginAuditModal: React.FC = () => {
  const { t, language } = useLanguage();
  const {
    currentUser,
    isLoginAuditModalOpen,
    setIsLoginAuditModalOpen,
    loginHistory,
    refreshLoginHistory,
    importLoginsToSupabase,
    recordLoginEvent,
  } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | 'google_oauth' | 'email_password' | 'demo_quick_access'>('all');
  const [importResult, setImportResult] = useState<{ successCount?: number; failedCount?: number; error?: string } | null>(null);
  const [isTestingPush, setIsTestingPush] = useState(false);

  useEffect(() => {
    if (isLoginAuditModalOpen) {
      refreshLoginHistory();
    }
  }, [isLoginAuditModalOpen, refreshLoginHistory]);

  if (!isLoginAuditModalOpen) return null;

  const handleRefresh = async () => {
    setIsLoading(true);
    setImportResult(null);
    try {
      await refreshLoginHistory();
      audioAlerts.playChime('success');
    } catch (e) {
      console.warn(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImportToSupabase = async () => {
    setIsImporting(true);
    setImportResult(null);
    try {
      const res = await importLoginsToSupabase();
      setImportResult(res);
      if (res.successCount > 0) {
        audioAlerts.playChime('success');
      } else {
        audioAlerts.playChime('alert');
      }
    } catch (err: any) {
      setImportResult({ successCount: 0, failedCount: loginHistory.length, error: err.message ? t(err.message) : t('Import failed') });
      audioAlerts.playChime('alert');
    } finally {
      setIsImporting(false);
    }
  };

  const handleExportCSV = () => {
    exportLoginCredentialsToCSV(filteredRecords, `livestock_login_audit_${new Date().toISOString().split('T')[0]}.csv`);
    audioAlerts.playChime('success');
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredRecords, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `livestock_login_audit_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    audioAlerts.playChime('success');
  };

  const handleTestLoginPush = async () => {
    setIsTestingPush(true);
    try {
      await recordLoginEvent({
        userId: currentUser.id,
        email: currentUser.email || 'techuser831@gmail.com',
        userName: currentUser.name,
        role: currentUser.role,
        farmName: currentUser.farmName,
        phone: currentUser.phone,
        loginMethod: 'google_oauth',
        status: 'success',
        metadata: { manualAuditCheck: true, testTimestamp: new Date().toISOString() },
      });
      await refreshLoginHistory();
      audioAlerts.playChime('success');
    } catch (e) {
      console.error(e);
    } finally {
      setIsTestingPush(false);
    }
  };

  const filteredRecords = loginHistory.filter((rec) => {
    const matchesSearch =
      rec.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (rec.farmName && rec.farmName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      rec.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = roleFilter === 'all' || rec.role === roleFilter;
    const matchesMethod = methodFilter === 'all' || rec.loginMethod === methodFilter;

    return matchesSearch && matchesRole && matchesMethod;
  });

  const syncedCount = loginHistory.filter((r) => r.syncedToSupabase).length;
  const pendingCount = loginHistory.length - syncedCount;

  return (
    <div
      id="login-audit-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-plum-950/80 backdrop-blur-md animate-fade-in"
      onClick={() => setIsLoginAuditModalOpen(false)}
    >
      <div
        id="login-audit-modal-container"
        className="relative w-full max-w-5xl max-h-[92vh] flex flex-col bg-plum-900 border border-mauve-500/30 rounded-3xl shadow-2xl overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-mauve-500/20 bg-plum-950/60">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.2)]">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-white">
                  {t('Supabase Login Credentials & Audit Center')}
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <Cloud className="w-3 h-3" />
                  {t('Live Sync')}
                </span>
              </div>
              <p className="text-xs text-mauve-300 mt-0.5">
                {t('Real-time tracking, batch importing, and persistent export of all user login credentials to Supabase')}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsLoginAuditModalOpen(false)}
            id="close-login-audit-modal-btn"
            className="p-2 rounded-xl text-mauve-400 hover:text-white hover:bg-plum-800 transition-colors"
            title={t('Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-plum-950/40 border-b border-mauve-500/20">
          <div className="p-3 rounded-xl bg-plum-900/60 border border-mauve-500/20 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-mauve-400 uppercase font-bold tracking-wider">{t('Total Logins')}</p>
              <p className="text-xl font-black text-white">{loginHistory.length}</p>
            </div>
            <KeyRound className="w-5 h-5 text-emerald-400 opacity-60" />
          </div>

          <div className="p-3 rounded-xl bg-plum-900/60 border border-mauve-500/20 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-mauve-400 uppercase font-bold tracking-wider">{t('Synced to Supabase')}</p>
              <p className="text-xl font-black text-emerald-400">{syncedCount}</p>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-400 opacity-60" />
          </div>

          <div className="p-3 rounded-xl bg-plum-900/60 border border-mauve-500/20 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-mauve-400 uppercase font-bold tracking-wider">{t('Pending Push')}</p>
              <p className="text-xl font-black text-amber-400">{pendingCount}</p>
            </div>
            <Cloud className="w-5 h-5 text-amber-400 opacity-60" />
          </div>

          <div className="p-3 rounded-xl bg-plum-900/60 border border-mauve-500/20 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-mauve-400 uppercase font-bold tracking-wider">{t('Current Target')}</p>
              <p className="text-xs font-mono font-bold text-mauve-200 truncate max-w-[120px]">
                {currentUser.email || 'techuser831@gmail.com'}
              </p>
            </div>
            <User className="w-5 h-5 text-mauve-300 opacity-60" />
          </div>
        </div>

        {/* Action Controls & Filters */}
        <div className="p-4 bg-plum-900/80 border-b border-mauve-500/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mauve-400" />
              <input
                type="text"
                placeholder={t('Search email, name, farm, log ID...')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-plum-950 border border-mauve-500/30 rounded-xl text-white placeholder-mauve-400 focus:outline-none focus:border-emerald-400 transition-colors"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as any)}
              className="py-2 px-3 text-xs bg-plum-950 border border-mauve-500/30 rounded-xl text-mauve-200 focus:outline-none focus:border-emerald-400"
            >
              <option value="all">{t('All Roles')}</option>
              <option value="admin">{t('Admin')}</option>
              <option value="farmer">{t('Farmer')}</option>
              <option value="veterinarian">{t('Veterinarian')}</option>
              <option value="worker">{t('Worker')}</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as any)}
              className="py-2 px-3 text-xs bg-plum-950 border border-mauve-500/30 rounded-xl text-mauve-200 focus:outline-none focus:border-emerald-400"
            >
              <option value="all">{t('All Methods')}</option>
              <option value="google_oauth">{t('Google OAuth')}</option>
              <option value="email_password">{t('Email / Password')}</option>
              <option value="demo_quick_access">{t('Demo / Preset')}</option>
            </select>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleImportToSupabase}
              disabled={isImporting || loginHistory.length === 0}
              id="import-all-credentials-to-supabase-btn"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-plum-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 transition-all shadow-[0_0_15px_rgba(52,211,153,0.3)]"
            >
              {isImporting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{t('Importing...')}</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>{t('Share / Import All to Supabase')}</span>
                </>
              )}
            </button>

            <button
              onClick={handleTestLoginPush}
              disabled={isTestingPush}
              id="test-login-push-btn"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-mauve-200 bg-plum-800 hover:bg-plum-700 border border-mauve-500/30 transition-colors"
              title={t('Record a test login event and push directly to Supabase')}
            >
              {isTestingPush ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              ) : (
                <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span className="hidden sm:inline">{t('Log Active Credential')}</span>
            </button>

            <button
              onClick={handleExportCSV}
              id="export-logins-csv-btn"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-mauve-200 bg-plum-800 hover:bg-plum-700 border border-mauve-500/30 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-mauve-300" />
              <span>{t('CSV')}</span>
            </button>

            <button
              onClick={handleExportJSON}
              id="export-logins-json-btn"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-mauve-200 bg-plum-800 hover:bg-plum-700 border border-mauve-500/30 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-mauve-300" />
              <span>{t('JSON')}</span>
            </button>

            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="p-2 rounded-xl text-mauve-300 hover:text-white bg-plum-800 hover:bg-plum-700 border border-mauve-500/30 transition-colors"
              title={t('Refresh from Supabase')}
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Feedback Alert */}
        {importResult && (
          <div
            className={`p-3 mx-4 mt-3 rounded-xl border flex items-center justify-between text-xs animate-fade-in ${
              importResult.error
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {importResult.error ? (
                <AlertCircle className="w-4 h-4 text-rose-400" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              )}
              <span>
                {importResult.error
                  ? t('Supabase Import Note: {{error}}', { error: importResult.error })
                  : t('Successfully imported and synced {{count}} login credential records to Supabase!', { count: importResult.successCount || 0 })}
              </span>
            </div>
            <button
              onClick={() => setImportResult(null)}
              className="text-xs underline hover:opacity-80"
            >
              {t('Dismiss')}
            </button>
          </div>
        )}

        {/* Scrollable Records Table */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filteredRecords.length === 0 ? (
            <div className="py-16 text-center text-mauve-400">
              <Database className="w-12 h-12 mx-auto mb-3 opacity-30 text-mauve-300" />
              <p className="text-sm font-semibold text-white">{t('No login credential records matching criteria')}</p>
              <p className="text-xs text-mauve-400 mt-1 max-w-sm mx-auto">
                {t('Sign in with Google, Email & Password, or Demo Personas to populate Supabase credential logs.')}
              </p>
            </div>
          ) : (
            filteredRecords.map((record) => {
              const formattedDate = new Date(record.loginTime).toLocaleString(
                language === 'en' ? 'en-US' : language === 'bho' ? 'hi-IN' : `${language}-IN`,
                {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                }
              );

              return (
                <div
                  key={record.id}
                  className="p-4 rounded-2xl bg-plum-950/70 border border-mauve-500/20 hover:border-emerald-400/40 transition-all hover:bg-plum-950/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  {/* User & Email */}
                  <div className="flex items-start gap-3 min-w-[260px]">
                    <div className="w-10 h-10 rounded-xl bg-plum-800 border border-mauve-500/30 flex items-center justify-center text-emerald-400 shrink-0 font-bold text-sm">
                      {record.loginMethod === 'google_oauth' ? (
                        <span className="font-sans text-base">G</span>
                      ) : (
                        <User className="w-5 h-5 text-mauve-300" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-white">{record.email}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {t(record.role)}
                        </span>
                      </div>
                      <p className="text-xs text-mauve-300 mt-0.5">
                        {record.userName} • {record.farmName || 'Green Meadows Ranch'}
                      </p>
                    </div>
                  </div>

                  {/* Method & Timestamp */}
                  <div className="flex flex-col sm:items-center text-left sm:text-center">
                    <div className="flex items-center gap-1.5 text-xs text-mauve-200">
                      <Clock className="w-3.5 h-3.5 text-mauve-400" />
                      <span>{formattedDate}</span>
                    </div>
                    <span className="text-[11px] font-mono text-mauve-400 mt-0.5 capitalize">
                      {t('Method:')} {t(record.loginMethod.replace(/_/g, ' '))}
                    </span>
                  </div>

                  {/* Device & Location */}
                  <div className="hidden md:flex flex-col items-end text-right">
                    <div className="flex items-center gap-1.5 text-xs text-mauve-300">
                      <Laptop className="w-3.5 h-3.5 text-mauve-400" />
                      <span className="max-w-[180px] truncate">{record.deviceInfo ? t(record.deviceInfo) : t('Standard Web Browser')}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-mauve-400 mt-0.5">
                      <Globe className="w-3 h-3 text-mauve-400" />
                      <span>{record.locationHint ? t(record.locationHint) : t('UTC Local Time')}</span>
                    </div>
                  </div>

                  {/* Supabase Status Pill */}
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    {record.syncedToSupabase ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        <Check className="w-3 h-3 text-emerald-400" />
                        {t('Supabase Synced')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                        <Cloud className="w-3 h-3 text-amber-400 animate-pulse" />
                        {t('Local Mirrored')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-plum-950/80 border-t border-mauve-500/20 flex flex-wrap items-center justify-between text-xs text-mauve-400 gap-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            <span>
              {t('Login audit data is visible only to the signed-in account.')}
            </span>
          </div>
          <p className="text-[11px] text-mauve-400">
            {t('Every authentication event automatically captures email, timestamp, user attributes, and client architecture.')}
          </p>
        </div>
      </div>
    </div>
  );
};
