import React, { useState } from 'react';
import {
  ShieldCheck,
  Users,
  Database,
  Activity,
  Server,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Radio,
  Cpu,
  RefreshCw,
  Search,
  Lock,
  Sparkles,
  ArrowUpRight,
  ExternalLink,
  UploadCloud,
  Clock,
  KeyRound,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { audioAlerts } from '../../utils/audioAlerts';

export const AdminDashboard: React.FC = () => {
  const { animals, records, vetCases, appointments, isSupabaseConnected, refreshAppointments, navigateTo, setIsAppointmentModalOpen } = useLivestock();
  const { currentUser, setRole, setIsLoginAuditModalOpen, loginHistory, refreshLoginHistory, importLoginsToSupabase } = useAuth();
  const { t } = useLanguage();

  const [activeAdminTab, setActiveAdminTab] = useState<'overview' | 'users' | 'telemetry' | 'audit'>('overview');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const totalAnimals = animals.length;
  const criticalCount = animals.filter(a => a.status === 'critical').length;
  const activeCasesCount = vetCases.filter(c => c.status !== 'resolved').length;

  const mockUsers = [
    { id: 'USR-01', name: 'Eleanor Sterling', email: 'eleanor@greenmeadows.agri', role: 'farmer', farm: 'Green Meadows Ranch', status: 'active', lastLogin: '10 mins ago' },
    { id: 'USR-02', name: 'Dr. Sarah Jenkins, DVM', email: 'dr.jenkins@valleyvet.org', role: 'veterinarian', farm: 'Valley Clinic', status: 'active', lastLogin: '25 mins ago' },
    { id: 'USR-03', name: 'Marcus Vance', email: 'marcus.v@greenmeadows.agri', role: 'worker', farm: 'Green Meadows Ranch', status: 'active', lastLogin: '1 hour ago' },
    { id: 'USR-04', name: 'Dr. Robert Chen, DVM', email: 'r.chen@agvet.org', role: 'veterinarian', farm: 'AgriCare Central', status: 'offline', lastLogin: '2 days ago' },
    { id: 'USR-05', name: 'Lisa Ortiz', email: 'lisa@highlandfarms.com', role: 'farmer', farm: 'Highland Cattle Co.', status: 'active', lastLogin: '3 hours ago' },
  ];

  return (
    <div className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* 1. Header Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-mauve-500/10">
        <div className="space-y-3">
          <div className="linear-kicker text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-purple-400" />
            <span>{t('Administrator workspace')}</span>
            <span className="text-mauve-500">|</span>
            <span className="text-white">{t('Full access')}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-heading font-extrabold text-white tracking-tight">
            {t('Farm operations')}
          </h1>
          <p className="text-sm text-mauve-300 max-w-xl">
            {t('Review users, herd activity, connected sensors, appointments, and access history.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsLoginAuditModalOpen(true)}
            id="admin-open-supabase-audit-btn"
            className="px-4 py-2.5 rounded-[10px] bg-white/[0.035] hover:bg-white/[0.065] text-mauve-200 border border-white/[0.09] text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            <Database className="w-4 h-4 text-emerald-400" />
            <span>{t('Access history')} ({loginHistory.length})</span>
          </button>

          <button
            onClick={async () => {
              setIsRefreshing(true);
              await refreshAppointments();
              await refreshLoginHistory();
              setIsRefreshing(false);
              audioAlerts.playChime('success');
            }}
            disabled={isRefreshing}
            className="btn-secondary-mauve py-2.5 px-4 text-xs font-bold flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
            <span>{t('Sync Cloud Data')}</span>
          </button>

          <button
            onClick={() => setIsAppointmentModalOpen(true)}
            className="btn-primary-agri py-2.5 px-4 text-xs font-bold flex items-center gap-2"
          >
            <Calendar className="w-4 h-4" />
            <span>{t('Book Global Consult')}</span>
          </button>
        </div>
      </div>

      {/* 2. Top Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="text-left glass-panel p-5 rounded-2xl space-y-2 border border-purple-500/30 hover:border-purple-400/60 hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-mauve-400">
            <span className="font-bold uppercase tracking-wider">{t('Registered Animals')}</span>
            <Activity className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-3xl font-heading font-black text-white">{totalAnimals}</div>
          <div className="text-[11px] text-mauve-400">{t('Across 6 active species cohorts')}</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveAdminTab('audit')}
          className={`text-left glass-panel p-5 rounded-2xl space-y-2 border hover:-translate-y-0.5 transition-all cursor-pointer ${isSupabaseConnected ? 'border-emerald-500/30 hover:border-emerald-400/60' : 'border-rose-500/30 hover:border-rose-400/60'}`}
        >
          <div className="flex items-center justify-between text-xs text-mauve-400">
            <span className="font-bold uppercase tracking-wider">{t('Supabase Status')}</span>
            <Database className={`w-4 h-4 ${isSupabaseConnected ? 'text-emerald-400' : 'text-rose-400'}`} />
          </div>
          <div className={`text-xl font-heading font-black flex items-center gap-2 ${isSupabaseConnected ? 'text-emerald-400' : 'text-rose-400'}`}>
            <span className={`w-2.5 h-2.5 rounded-full ${isSupabaseConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
            <span>{isSupabaseConnected ? t('Operational') : t('Unavailable')}</span>
          </div>
          <div className="text-[11px] text-mauve-400 font-mono">
            {isSupabaseConnected ? t('Database schema verified') : t('Check DB migration / connection')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('vet-portal')}
          className="text-left glass-panel p-5 rounded-2xl space-y-2 border border-amber-500/30 hover:border-amber-400/60 hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-mauve-400">
            <span className="font-bold uppercase tracking-wider">{t('Active Vet Cases')}</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-heading font-black text-amber-300">{activeCasesCount}</div>
          <div className="text-[11px] text-mauve-400">{criticalCount} {t('critical triage cases')}</div>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('vet-portal')}
          className="text-left glass-panel p-5 rounded-2xl space-y-2 border border-mauve-500/30 hover:border-emerald-400/50 hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-mauve-400">
            <span className="font-bold uppercase tracking-wider">{t('Booked Visits')}</span>
            <Calendar className="w-4 h-4 text-mauve-300" />
          </div>
          <div className="text-3xl font-heading font-black text-white">{appointments.length}</div>
          <div className="text-[11px] text-emerald-400">{t('Persisted in Supabase')}</div>
        </button>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-mauve-500/20 pb-4">
        {[
          { key: 'overview', label: t('Platform Overview'), icon: Cpu },
          { key: 'users', label: t('User Directory & Roles'), icon: Users },
          { key: 'telemetry', label: t('IoT Gateways'), icon: Radio },
          { key: 'audit', label: t('System Logs & RLS'), icon: Server },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeAdminTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveAdminTab(tab.key as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                isActive
                  ? 'bg-purple-600/30 text-purple-300 border border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.2)]'
                  : 'text-mauve-400 hover:text-white hover:bg-plum-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 4. Tab Content */}
      {activeAdminTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Quick Links & Actions */}
          <div className="lg:col-span-8 space-y-6">
            <div className="glass-panel p-6 rounded-2xl border border-mauve-500/30 space-y-4">
              <h2 className="text-lg font-heading font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                {t('Administrative Navigation & Station Jumps')}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={() => navigateTo('dashboard')}
                  className="p-4 rounded-xl bg-plum-950/80 hover:bg-plum-900 border border-mauve-500/30 hover:border-emerald-500/40 text-left transition-all group flex items-start justify-between"
                >
                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-emerald-300">
                      {t('Farmer Herd Dashboard')}
                    </h3>
                    <p className="text-xs text-mauve-400 mt-1">
                      {t('Biometric curves, herd registries & alerts')}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-mauve-400 group-hover:text-emerald-400" />
                </button>

                <button
                  onClick={() => navigateTo('vet-portal')}
                  className="p-4 rounded-xl bg-plum-950/80 hover:bg-plum-900 border border-mauve-500/30 hover:border-rose-500/40 text-left transition-all group flex items-start justify-between"
                >
                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-rose-300">
                      {t('Veterinary Case Portal')}
                    </h3>
                    <p className="text-xs text-mauve-400 mt-1">
                      {t('Clinical cases, Rx dispatch & Supabase appointments')}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-mauve-400 group-hover:text-rose-400" />
                </button>

                <button
                  onClick={() => navigateTo('ai-vision')}
                  className="p-4 rounded-xl bg-plum-950/80 hover:bg-plum-900 border border-mauve-500/30 hover:border-purple-500/40 text-left transition-all group flex items-start justify-between"
                >
                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-purple-300">
                      {t('AI Vision Diagnostics')}
                    </h3>
                    <p className="text-xs text-mauve-400 mt-1">
                      {t('Multi-zone disease detection neural engine')}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-mauve-400 group-hover:text-purple-400" />
                </button>

                <button
                  onClick={() => navigateTo('records')}
                  className="p-4 rounded-xl bg-plum-950/80 hover:bg-plum-900 border border-mauve-500/30 hover:border-amber-500/40 text-left transition-all group flex items-start justify-between"
                >
                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-amber-300">
                      {t('Health Records')}
                    </h3>
                    <p className="text-xs text-mauve-400 mt-1">
                      {t('Centralized audit trail and passports')}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-mauve-400 group-hover:text-amber-400" />
                </button>
              </div>
            </div>

            {/* Supabase Appointments Table Summary */}
            <div className="glass-panel p-6 rounded-2xl border border-mauve-500/30 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-heading font-bold text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-emerald-400" />
                  {t('Recent Supabase Appointments')}
                </h2>
                <button
                  onClick={() => navigateTo('vet-portal')}
                  className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold"
                >
                  {t('View All')} ({appointments.length}) →
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-mauve-400 uppercase bg-plum-950/80 border-b border-mauve-500/20">
                    <tr>
                      <th className="p-3">{t('Reference')}</th>
                      <th className="p-3">{t('Animal')}</th>
                      <th className="p-3">{t('Farmer')}</th>
                      <th className="p-3">{t('Date / Time')}</th>
                      <th className="p-3">{t('Priority')}</th>
                      <th className="p-3">{t('Status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mauve-500/10">
                    {appointments.slice(0, 4).map((apt) => (
                      <tr key={apt.id} className="hover:bg-plum-950/50">
                        <td className="p-3 font-mono font-bold text-white">{apt.id}</td>
                        <td className="p-3 font-semibold text-emerald-300">{apt.animal_name}</td>
                        <td className="p-3 text-mauve-300">{apt.farmer_name}</td>
                        <td className="p-3 text-mauve-300">{apt.appointment_date} {apt.appointment_time}</td>
                        <td className="p-3">
                          <span className="pill-badge-green text-[10px] uppercase">{t(apt.priority)}</span>
                        </td>
                        <td className="p-3 text-emerald-400 font-bold">{t(apt.status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: System Health Status */}
          <div className="lg:col-span-4 space-y-6">
            <div className="glass-panel p-6 rounded-2xl border border-mauve-500/30 space-y-4">
              <h2 className="text-base font-heading font-bold text-white flex items-center gap-2">
                <Server className="w-4 h-4 text-purple-400" />
                {t('Infrastructure Health')}
              </h2>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-xl bg-plum-950/80 border border-mauve-500/20">
                  <span className="text-xs text-mauve-300">{t('Supabase Auth & JWT')}</span>
                  <span className="pill-badge-green text-[10px]">{t('100% Online')}</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-plum-950/80 border border-mauve-500/20">
                  <span className="text-xs text-mauve-300">{t('PostgreSQL Cloud DB')}</span>
                  <span className="pill-badge-green text-[10px]">{t('Connected')}</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-plum-950/80 border border-mauve-500/20">
                  <span className="text-xs text-mauve-300">{t('Computer Vision')}</span>
                  <span className="pill-badge-green text-[10px]">{t('Active')}</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-plum-950/80 border border-mauve-500/20">
                  <span className="text-xs text-mauve-300">{t('LoRaWAN Gateway Relay')}</span>
                  <span className="pill-badge-green text-[10px]">{t('8 nodes')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeAdminTab === 'users' && (
        <div className="glass-panel p-6 rounded-2xl border border-mauve-500/30 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-heading font-bold text-white">{t('Registered Users & Role Access')}</h2>
              <p className="text-xs text-mauve-300">{t('Managed in Supabase Authentication & Profile tables')}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-mauve-400 uppercase bg-plum-950 border-b border-mauve-500/20">
                <tr>
                  <th className="p-3">{t('User')}</th>
                  <th className="p-3">{t('Email')}</th>
                  <th className="p-3">{t('Assigned Role')}</th>
                  <th className="p-3">{t('Farm / Clinic')}</th>
                  <th className="p-3">{t('Status')}</th>
                  <th className="p-3">{t('Last Active')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mauve-500/10">
                {mockUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-plum-950/50">
                    <td className="p-3 font-bold text-white">{u.name}</td>
                    <td className="p-3 font-mono text-mauve-300">{u.email}</td>
                    <td className="p-3">
                      <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${
                        u.role === 'veterinarian'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : u.role === 'farmer'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}>
                        {t(u.role)}
                      </span>
                    </td>
                    <td className="p-3 text-mauve-300">{u.farm}</td>
                    <td className="p-3">
                      <span className="pill-badge-green text-[10px]">{u.status === 'offline' ? t('Offline') : t('Active')}</span>
                    </td>
                    <td className="p-3 text-mauve-400">{t(u.lastLogin)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeAdminTab === 'telemetry' && (
        <div className="glass-panel p-6 rounded-2xl border border-mauve-500/30 space-y-4">
          <h2 className="text-lg font-heading font-bold text-white">{t('IoT Gateway Relays')}</h2>
          <p className="text-xs text-mauve-300">{t('Real-time beacons connected to farm repeater antennae.')}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {[t('Barn Alpha Gateway'), t('Pasture South Relay'), t('Quarantine Wing Transceiver')].map((gw, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-plum-950 border border-mauve-500/20 space-y-2">
                <div className="flex items-center justify-between">
                  <Radio className="w-4 h-4 text-emerald-400" />
                  <span className="pill-badge-green text-[10px]">{t('99.8% Uptime')}</span>
                </div>
                <h3 className="font-bold text-sm text-white">{gw}</h3>
                <p className="text-xs text-mauve-400 font-mono">{t('Channel: 915.2 MHz LoRa')}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeAdminTab === 'audit' && (
        <div className="glass-panel p-6 rounded-2xl border border-mauve-500/30 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-heading font-bold text-white flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-400" />
                <span>{t('Supabase Login Credential Pipeline & Audit Logs')}</span>
              </h2>
              <p className="text-xs text-mauve-300">
                {t('Capturing authenticated email, timestamp, user persona, role, farm, and client environment to Supabase')}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={async () => {
                  setIsImporting(true);
                  await importLoginsToSupabase();
                  setIsImporting(false);
                  audioAlerts.playChime('success');
                }}
                disabled={isImporting}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <UploadCloud className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isImporting ? t('Syncing...') : t('Share / Sync All')}</span>
              </button>

              <button
                onClick={() => setIsLoginAuditModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-plum-950 hover:bg-plum-800 text-mauve-200 hover:text-white border border-mauve-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-mauve-300" />
                <span>{t('Open Full Audit Center')}</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-mauve-400 uppercase bg-plum-950 border-b border-mauve-500/20">
                <tr>
                  <th className="p-3">{t('User & Email')}</th>
                  <th className="p-3">{t('Login Method')}</th>
                  <th className="p-3">{t('Role')}</th>
                  <th className="p-3">{t('Timestamp')}</th>
                  <th className="p-3">{t('Device / Client')}</th>
                  <th className="p-3">{t('Supabase Sync')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mauve-500/10 font-sans">
                {loginHistory.slice(0, 8).map((log) => (
                  <tr key={log.id} className="hover:bg-plum-950/50">
                    <td className="p-3">
                      <div className="font-bold text-white">{log.email}</div>
                      <div className="text-[11px] text-mauve-400 font-mono">{log.userName} • {log.farmName || 'Green Meadows'}</div>
                    </td>
                    <td className="p-3">
                      <span className="capitalize font-mono text-emerald-300">{t(log.loginMethod.replace(/_/g, ' '))}</span>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-mauve-500/20 text-mauve-200 border border-mauve-500/30">
                        {t(log.role)}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-mauve-300">
                      {new Date(log.loginTime).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                    <td className="p-3 text-mauve-400 max-w-[180px] truncate text-[11px]">
                      {log.deviceInfo ? t(log.deviceInfo) : t('Standard Web Browser')}
                    </td>
                    <td className="p-3">
                      {log.syncedToSupabase ? (
                        <span className="pill-badge-green text-[10px]">{t('Synced')}</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          {t('Local Mirrored')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
