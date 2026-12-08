import React, { useState } from 'react';
import {
  Activity,
  QrCode,
  Wifi,
  WifiOff,
  Bell,
  Sparkles,
  Menu,
  X,
  Stethoscope,
  Radio,
  FileText,
  Flame,
  LayoutDashboard,
  PlusCircle,
  Calendar,
  LogOut,
  LogIn,
  UserPlus,
  ShieldCheck,
  Wheat,
  UserCheck,
  ChevronDown,
  KeyRound,
  Database,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useLivestock, NavigationTab } from '../../context/LivestockContext';

interface NavbarProps {
  onOpenRoleModal: () => void;
  onOpenLogin?: () => void;
  onOpenSignUp?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenRoleModal, onOpenLogin, onOpenSignUp }) => {
  const { currentUser, isAuthenticated, logout, setIsAccountSettingsOpen, setIsLoginAuditModalOpen, loginHistory, isDemoSession, exitDemo } = useAuth();
  const { language, setLanguage, languages, currentLanguageOption, t } = useLanguage();
  const { activeTab, navigateTo, isOffline, toggleOffline, animals, setIsAppointmentModalOpen } = useLivestock();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);

  // Count active critical/warning alerts across herd
  const totalActiveAlerts = animals.reduce(
    (acc, a) => acc + a.recentAlerts.filter((alt) => alt.status === 'active').length,
    0
  );

  const navItems: { id: NavigationTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: t('Herd'), icon: LayoutDashboard },
    { id: 'ai-vision', label: t('Camera Check'), icon: Sparkles },
    { id: 'vet-portal', label: t('Vet'), icon: Stethoscope },
    { id: 'records', label: t('Records'), icon: FileText },
  ];

  const handleNav = (tab: NavigationTab) => {
    navigateTo(tab);
    setIsMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    setIsUserDropdownOpen(false);
    setIsMobileMenuOpen(false);
    await logout();
  };

  const getRoleBadge = () => {
    switch (currentUser.role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
            <ShieldCheck className="w-3 h-3" /> {t('Admin')}
          </span>
        );
      case 'veterinarian':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
            <Stethoscope className="w-3 h-3" /> {t('Veterinarian')}
          </span>
        );
      case 'worker':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
            <UserCheck className="w-3 h-3" /> {t('Worker')}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            <Wheat className="w-3 h-3" /> {t('Farmer')}
          </span>
        );
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0d120f]/92 backdrop-blur-xl border-b border-white/[0.07] shadow-[0_8px_30px_rgba(0,0,0,0.16)]">
      {/* ── Row 1: Logo + Utility Buttons + User Profile ── */}
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Brand Logo & Optional Demo Banner */}
          <div className="flex items-center gap-4">
            <div
              className="flex items-center gap-3 cursor-pointer shrink-0 group"
              onClick={() => handleNav('home')}
            >
              <div className="w-9 h-9 rounded-[10px] bg-[#83cf5b] flex items-center justify-center border border-[#a9e77e]/60 shrink-0 transition-colors group-hover:bg-[#9dde67] shadow-[0_8px_28px_rgba(80,160,65,0.2)]">
                <Activity className="w-5 h-5 text-[#10200f]" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-heading font-extrabold text-[1.3rem] text-[#fbf8ef] tracking-[-0.045em] whitespace-nowrap">
                  LiveStock
                </span>
                <span className="hidden sm:block text-[8px] font-semibold tracking-[0.15em] uppercase text-mauve-500 mt-1">{t('Operations')}</span>
              </div>
            </div>

            {isDemoSession && (
              <button
                onClick={exitDemo}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/40 hover:bg-amber-500/30 transition-colors shadow-[0_0_15px_rgba(245,158,11,0.2)] whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span className="text-xs font-bold uppercase tracking-wider">{t('Close Demo')}</span>
              </button>
            )}
          </div>

          {/* Middle: Tagline (only when not authenticated, desktop) */}
          {!isAuthenticated && (
            <div className="hidden lg:flex items-center gap-2 text-xs text-mauve-300 font-semibold">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{t('Field-ready herd health and records')}</span>
            </div>
          )}

          {/* Right: Action Buttons & Utilities */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isAuthenticated && (
              <>
                {/* Book Vet */}
                <button
                  onClick={() => setIsAppointmentModalOpen(true)}
                  id="navbar-book-vet-btn"
                  className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shrink-0 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500/30 hover:to-teal-500/30 text-emerald-300 border border-emerald-500/40"
                  title={t('Book Veterinary Appointment')}
                >
                  <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="hidden md:inline whitespace-nowrap">{t('Book Vet')}</span>
                </button>

                {/* QR Scanner */}
                <button
                  onClick={() => handleNav('qr-scanner')}
                  className={`hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shrink-0 ${
                    activeTab === 'qr-scanner'
                      ? 'bg-emerald-500 text-plum-950 shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                      : 'bg-[#16111D] border border-white/10 text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500/30'
                  }`}
                  title={t('Scan QR Code')}
                >
                  <QrCode className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline whitespace-nowrap">{t('scanQR')}</span>
                </button>
              </>
            )}

            {/* Offline/Online Toggle */}
            <button
              onClick={toggleOffline}
              className="hidden md:flex items-center justify-center w-9 h-9 rounded-xl bg-plum-950/50 border border-white/5 hover:bg-plum-900/80 transition-all shrink-0 hover:border-white/10 group"
              title={isOffline ? t('Offline Mode') : t('Live Sync')}
            >
              {isOffline ? (
                <WifiOff className="w-4 h-4 text-amber-500 shrink-0 group-hover:scale-110 transition-transform" />
              ) : (
                <Wifi className="w-4 h-4 text-emerald-400 shrink-0 group-hover:scale-110 transition-transform" />
              )}
            </button>

            {/* Language Selector */}
            <div className="relative hidden md:block">
              <button
                onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
                className="flex items-center gap-1.5 px-2.5 h-9 rounded-xl bg-plum-950/50 border border-white/5 hover:bg-plum-900/80 transition-all text-mauve-300 hover:text-white group hover:border-white/10"
                title={t('Language')}
              >
                <span className="text-xs font-bold tracking-wide">
                  {currentLanguageOption.nativeLabel}
                </span>
                <ChevronDown className="w-3 h-3 text-mauve-400" />
              </button>

              {isLangDropdownOpen && (
                <div className="absolute right-0 mt-3 w-64 max-h-[70vh] overflow-y-auto bg-[#16111D]/95 border border-white/10 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] py-2 z-50 backdrop-blur-2xl">
                  <div className="px-4 py-2 text-[10px] font-black text-mauve-500 uppercase tracking-widest border-b border-white/5 mb-1 sticky top-0 bg-[#16111D]/95">
                    {t('Language / Select')}
                  </div>
                  {languages.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => {
                        setLanguage(l.code);
                        setIsLangDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-xs text-left transition-all ${
                        language === l.code
                          ? 'bg-emerald-500/10 text-emerald-400 font-bold border-l-2 border-emerald-500'
                          : 'text-mauve-300 hover:bg-white/5 hover:text-white border-l-2 border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="text-sm">{l.flag}</span>
                        <span className="font-bold">{l.label}</span>
                      </span>
                      <span className="text-xs text-mauve-300 font-semibold">{l.nativeLabel}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {isAuthenticated ? (
              <>
                {/* Alerts Bell */}
                <div className="relative flex items-center justify-center">
                  <button
                    onClick={() => handleNav('dashboard')}
                    className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-plum-950/50 border border-white/5 hover:bg-plum-900/80 text-mauve-400 hover:text-white transition-all shrink-0 hover:border-white/10 group"
                  >
                    <Bell className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    {totalActiveAlerts > 0 && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 border-2 border-[#16111D] rounded-full shadow-[0_0_10px_rgba(244,63,94,0.8)] animate-pulse" />
                    )}
                  </button>
                </div>

                {/* User Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                    id="user-profile-menu-btn"
                    className="flex items-center gap-2 p-1 rounded-2xl bg-plum-950/60 hover:bg-plum-900 border border-white/10 hover:border-emerald-500/40 transition-all cursor-pointer group"
                  >
                    <img
                      src={currentUser.avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80'}
                      alt={currentUser.name}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-xl object-cover border border-emerald-400/40"
                    />
                    <div className="hidden sm:flex flex-col text-left pr-1">
                      <span className="text-xs font-bold text-white max-w-[110px] truncate leading-tight">
                        {currentUser.name}
                      </span>
                      <span className="text-[10px] text-emerald-400 font-semibold uppercase leading-tight">
                        {t(currentUser.role)}
                      </span>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-mauve-400 group-hover:text-white transition-transform" />
                  </button>

                  {/* Dropdown popup */}
                  {isUserDropdownOpen && (
                    <div className="absolute right-0 mt-3 w-64 bg-[#16111D] border border-mauve-500/30 rounded-2xl shadow-[0_15px_50px_rgba(0,0,0,0.7)] py-3 z-50 backdrop-blur-2xl divide-y divide-mauve-500/20 animate-fadeIn">
                      {/* User Info */}
                      <div className="px-4 pb-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-white">{currentUser.name}</p>
                          {getRoleBadge()}
                        </div>
                        <p className="text-[11px] text-mauve-400 font-mono truncate">{currentUser.email}</p>
                        <p className="text-[10px] text-mauve-500 truncate">{currentUser.farmName}</p>
                      </div>

                      {/* Menu Items */}
                      <div className="py-2 px-2 space-y-1">


                        <button
                          onClick={() => {
                            setIsUserDropdownOpen(false);
                            setIsAccountSettingsOpen(true);
                          }}
                          id="menu-account-security-btn"
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-mauve-300 hover:text-white hover:bg-plum-900 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{t('Account & Security')}</span>
                          </div>
                          <span className="text-[10px] text-emerald-400 font-bold">Supabase</span>
                        </button>

                        <button
                          onClick={() => {
                            setIsUserDropdownOpen(false);
                            onOpenRoleModal();
                          }}
                          id="menu-switch-role-btn"
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-mauve-300 hover:text-white hover:bg-plum-900 transition-colors"
                        >
                          <span>{t('Switch Active Role')}</span>
                          <span className="text-[10px] text-emerald-400 font-bold">{t('Presets →')}</span>
                        </button>

                        <button
                          onClick={() => {
                            setIsUserDropdownOpen(false);
                            navigateTo('onboarding');
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-mauve-300 hover:text-white hover:bg-plum-900 transition-colors"
                        >
                          <PlusCircle className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{t('Herd Setup Wizard')}</span>
                        </button>
                      </div>

                      {/* Logout */}
                      <div className="pt-2 px-2">
                        <button
                          onClick={handleLogout}
                          id="navbar-logout-btn"
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 transition-all"
                        >
                          <LogOut className="w-4 h-4 shrink-0 text-rose-400" />
                          <span>{t('Sign Out of Station')}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={onOpenLogin}
                  id="navbar-signin-btn"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] text-xs font-semibold text-mauve-300 hover:text-white bg-transparent hover:bg-white/[0.05] border border-transparent transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('Sign In')}</span>
                </button>

                <button
                  onClick={onOpenSignUp}
                  id="navbar-signup-btn"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-[9px] text-xs font-bold text-[#10200f] bg-[#83cf5b] hover:bg-[#9dde67] transition-colors shadow-[0_8px_24px_rgba(80,160,65,0.16)]"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t('Register')}</span>
                </button>
              </div>
            )}

            {/* Mobile Menu Hamburger Toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2.5 rounded-xl bg-plum-950/50 text-mauve-300 hover:text-white border border-white/5 hover:border-white/10 shrink-0 backdrop-blur-md"
              aria-label={t('Toggle navigation menu')}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Row 2: Navigation Tabs (Desktop — always visible when authenticated) ── */}
      {isAuthenticated && (
        <div className="hidden lg:block border-t border-white/[0.045] bg-[#0f1511]/80">
          <div className="w-full mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-1 py-1.5 overflow-x-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-[9px] text-xs font-semibold transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-emerald-300 bg-emerald-500/[0.09] border border-emerald-500/20'
                        : 'text-mauve-400 hover:text-white hover:bg-white/[0.035] border border-transparent'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400 drop-shadow-[0_0_5px_rgba(52,211,153,0.5)]' : 'opacity-70'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* ── Mobile Navigation Drawer ── */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-mauve-500/20 bg-plum-950/98 px-4 pt-3 pb-6 space-y-3 animate-fadeIn">
          {isAuthenticated ? (
            <div className="p-3 rounded-2xl bg-plum-900 border border-mauve-500/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={currentUser.avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80'}
                  alt="User"
                  className="w-10 h-10 rounded-full object-cover border border-emerald-400/50"
                />
                <div>
                  <p className="text-xs font-bold text-white">{currentUser.name}</p>
                  <p className="text-[11px] text-emerald-400 font-semibold capitalize">{t(currentUser.role)}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="text-xs px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40 font-semibold flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('Logout')}</span>
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (onOpenLogin) onOpenLogin();
                }}
                className="flex-1 btn-primary-agri py-2.5 text-xs font-bold"
              >
                {t('Sign In')}
              </button>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (onOpenSignUp) onOpenSignUp();
                }}
                className="flex-1 btn-secondary-mauve py-2.5 text-xs font-bold"
              >
                {t('Create Account')}
              </button>
            </div>
          )}

          {/* Navigation Links */}
          {isAuthenticated && (
            <div className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-plum-800 text-emerald-400 border border-emerald-500/40 font-bold'
                        : 'text-mauve-300 hover:bg-plum-900'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-mauve-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Language & Offline Controls in Mobile Drawer */}
          <div className="pt-3 border-t border-mauve-500/20 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-mauve-400 font-bold shrink-0">{t('Language:')}</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as any)}
                aria-label={t('Language / Select')}
                className="flex-1 bg-plum-900 border border-mauve-500/30 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} {l.label} ({l.nativeLabel})
                  </option>
                ))}
              </select>
            </div>

            {isAuthenticated && (
              <div className="space-y-2 pt-1">
                <button
                  onClick={() => {
                    setIsAppointmentModalOpen(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full btn-primary-agri py-2 text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  <span>{t('Book Vet Appointment')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
