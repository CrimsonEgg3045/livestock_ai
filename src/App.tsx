import React, { lazy, Suspense, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { LivestockProvider, useLivestock } from './context/LivestockContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { OfflineBanner } from './components/common/OfflineBanner';
import { RoleSwitcherModal } from './components/common/RoleSwitcherModal';
import { VetChatbotWidget } from './components/common/VetChatbotWidget';
import { LoginPage } from './components/auth/LoginPage';
import { Activity, RefreshCw } from 'lucide-react';

const Dashboard = lazy(() => import('./components/dashboard/Dashboard').then((module) => ({ default: module.Dashboard })));
const LandingPage = lazy(() => import('./components/landing/LandingPage').then((module) => ({ default: module.LandingPage })));
const SignUpPage = lazy(() => import('./components/auth/SignUpPage').then((module) => ({ default: module.SignUpPage })));
const AdminDashboard = lazy(() => import('./components/dashboard/AdminDashboard').then((module) => ({ default: module.AdminDashboard })));
const WorkerDashboard = lazy(() => import('./components/dashboard/WorkerDashboard').then((module) => ({ default: module.WorkerDashboard })));
const AnimalProfile = lazy(() => import('./components/animal/AnimalProfile').then((module) => ({ default: module.AnimalProfile })));
const VisionScanner = lazy(() => import('./components/ai-vision/VisionScanner').then((module) => ({ default: module.VisionScanner })));
const VetCaseManager = lazy(() => import('./components/vet/VetCaseManager').then((module) => ({ default: module.VetCaseManager })));
const HealthRecordsTable = lazy(() => import('./components/records/HealthRecordsTable').then((module) => ({ default: module.HealthRecordsTable })));
const LiveQRScanner = lazy(() => import('./components/qr/LiveQRScanner').then((module) => ({ default: module.LiveQRScanner })));
const HerdSetupWizard = lazy(() => import('./components/onboarding/HerdSetupWizard').then((module) => ({ default: module.HerdSetupWizard })));
const AppointmentBookingModal = lazy(() => import('./components/appointments/AppointmentBookingModal').then((module) => ({ default: module.AppointmentBookingModal })));
const GoogleOnboardingModal = lazy(() => import('./components/auth/GoogleOnboardingModal').then((module) => ({ default: module.GoogleOnboardingModal })));
const AccountSettingsModal = lazy(() => import('./components/auth/AccountSettingsModal').then((module) => ({ default: module.AccountSettingsModal })));
const LoginAuditModal = lazy(() => import('./components/auth/LoginAuditModal').then((module) => ({ default: module.LoginAuditModal })));

const ScreenFallback: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div className="min-h-[55vh] flex items-center justify-center px-6">
      <div className="flex items-center gap-3 text-sm text-mauve-300" role="status" aria-live="polite">
        <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
        <span>{t('Opening workspace…')}</span>
      </div>
    </div>
  );
};

const MainApp: React.FC = () => {
  const { t } = useLanguage();
  const {
    currentUser,
    isAuthenticated,
    isLoading: isAuthLoading,
    isGoogleOnboardingOpen,
    isAccountSettingsOpen,
    isLoginAuditModalOpen,
  } = useAuth();
  const { navigateTo, isAppointmentModalOpen, setIsAppointmentModalOpen, selectedAnimalId } = useLivestock();
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [authView, setAuthView] = useState<'login' | 'signup' | 'landing'>('login');

  // Handle role-based primary dashboard rendering
  const renderRoleDashboard = () => {
    switch (currentUser?.role) {
      case 'admin':
        return <AdminDashboard />;
      case 'worker':
        return <WorkerDashboard />;
      case 'veterinarian':
        return <VetCaseManager />;
      case 'farmer':
      default:
        return <Dashboard />;
    }
  };

  const renderActiveView = () => {
    // 1. If not authenticated, enforce login / signup / public landing page
    if (!isAuthenticated) {
      if (authView === 'signup') {
        return <SignUpPage onSwitchToLogin={() => setAuthView('login')} />;
      }
      if (authView === 'landing') {
        return <LandingPage />;
      }
      return (
        <LoginPage
          onSwitchToSignUp={() => setAuthView('signup')}
          onExplorePreview={() => setAuthView('landing')}
        />
      );
    }

    // 2. If authenticated, route to the requested protected view
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={renderRoleDashboard()} />
        <Route path="/animal-detail" element={<AnimalProfile />} />
        <Route path="/ai-vision" element={<VisionScanner />} />
        <Route path="/vet-portal" element={<VetCaseManager />} />
        <Route path="/records" element={<HealthRecordsTable />} />
        <Route path="/qr-scanner" element={<LiveQRScanner />} />
        <Route path="/onboarding" element={<HerdSetupWizard />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    );
  };

  // Loading Splash Screen while Supabase initializes session
  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-plum-950 text-white space-y-4">
        <div className="w-14 h-14 rounded-xl bg-[#d7e4c8] flex items-center justify-center border border-white/30">
          <Activity className="w-8 h-8 text-[#294b30] stroke-[2.5]" />
        </div>
        <div className="text-center space-y-2">
          <h2 className="text-xl font-heading font-black tracking-tight text-white">
            LiveStock
          </h2>
          <p className="text-xs text-mauve-300 flex items-center justify-center gap-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
            <span>{t('Opening your herd workspace...')}</span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-plum-950 text-white selection:bg-agri selection:text-white">
      {/* Top Navbar */}
      <Navbar
        onOpenRoleModal={() => setIsRoleModalOpen(true)}
        onOpenLogin={() => setAuthView('login')}
        onOpenSignUp={() => setAuthView('signup')}
      />

      {/* Offline Alert Ribbon */}
      <OfflineBanner />

      {/* Main Dynamic View */}
      <main className="flex-1">
        <Suspense fallback={<ScreenFallback />}>
          {renderActiveView()}
        </Suspense>
      </main>

      {/* Footer */}
      <Footer />

      {/* Role Switcher & Persona Modal */}
      <RoleSwitcherModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
      />

      {/* Supabase Appointment Booking Modal */}
      {isAppointmentModalOpen ? (
        <Suspense fallback={null}>
          <AppointmentBookingModal
            isOpen
            onClose={() => setIsAppointmentModalOpen(false)}
            initialAnimalId={selectedAnimalId}
          />
        </Suspense>
      ) : null}

      {/* Google OAuth Role Selection & Station Onboarding Modal */}
      {isGoogleOnboardingOpen ? <Suspense fallback={null}><GoogleOnboardingModal /></Suspense> : null}

      {/* Supabase Account & Security Credentials Modal (Email Update, OTP Verification, Password Change) */}
      {isAccountSettingsOpen ? <Suspense fallback={null}><AccountSettingsModal /></Suspense> : null}

      {/* Supabase Login Credentials & Audit Center Modal */}
      {isLoginAuditModalOpen ? <Suspense fallback={null}><LoginAuditModal /></Suspense> : null}

      {/* Always-available Multilingual Veterinary Consultant Chatbot */}
      <VetChatbotWidget />
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <LivestockProvider>
          <MainApp />
        </LivestockProvider>
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;

