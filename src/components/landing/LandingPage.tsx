import React, { useState } from 'react';
import {
  Activity,
  Sparkles,
  Flame,
  Radio,
  Stethoscope,
  QrCode,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
  Play,
  DollarSign,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { audioAlerts } from '../../utils/audioAlerts';
import { GoogleSignInButton } from '../auth/GoogleSignInButton';

export const LandingPage: React.FC = () => {
  const { navigateTo, selectAnimal } = useLivestock();
  const { isAuthenticated, loginAs } = useAuth();
  const { t } = useLanguage();

  // ROI Calculator State
  const [herdSize, setHerdSize] = useState<number>(250);
  const [lossRate, setLossRate] = useState<number>(6.5); // % annual disease loss without AI
  const [avgAnimalValue, setAvgAnimalValue] = useState<number>(1800); // $ per head

  // Calculate annual savings
  const annualMortalityLoss = Math.round(herdSize * (lossRate / 100) * avgAnimalValue);
  const projectedLossWithAI = Math.round(herdSize * (1.8 / 100) * avgAnimalValue);
  const netEstimatedSavings = annualMortalityLoss - projectedLossWithAI;
  const milkYieldImprovement = Math.round(herdSize * 420); // estimated $ in milk/growth boost

  // Interactive Live Demo Simulator State
  const [demoStep, setDemoStep] = useState<'scan' | 'report'>('scan');

  return (
    <div className="linear-surface relative overflow-x-hidden text-white min-h-screen w-full">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-6xl h-px bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent pointer-events-none" />

      {/* 1. HERO SECTION */}
      <section className="relative pt-12 pb-16 sm:pt-20 sm:pb-24 lg:pt-28 lg:pb-32 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-12 lg:gap-16 items-center w-full">
          {/* Left Column: Headline & Action Triggers */}
          <div className="w-full lg:col-span-6 space-y-6 sm:space-y-8">
            <div className="linear-kicker text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8ab981]" />
              <span>{t('Built for everyday farm decisions')}</span>
            </div>

            <h1 className="font-heading font-extrabold text-5xl sm:text-6xl lg:text-[4.6rem] text-white tracking-[-0.055em] leading-[0.98] text-balance">
              {t('Know your herd.')}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#95d968] via-[#bce895] to-[#c8c1ff]">{t('Act earlier.')}</span>
            </h1>

            <p className="text-base sm:text-lg text-mauve-300 max-w-xl leading-7">
              {t('Keep animal records, camera checks, thermal readings, collar data, and veterinary follow-ups together—so the right person can act before a small concern becomes a costly one.')}
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-4 pt-2">
              <button
                onClick={() => navigateTo('dashboard')}
                className="btn-primary-agri text-sm sm:text-base px-8 py-3.5"
              >
                <span>{t('startMonitoring')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {!isAuthenticated && (
                <GoogleSignInButton
                  variant="hero"
                  text={t('Sign in with Google')}
                />
              )}

              <button
                onClick={() => navigateTo('ai-vision')}
                className="flex items-center justify-center gap-2 bg-transparent hover:bg-plum-800 text-white border border-mauve-500/30 text-sm sm:text-base font-semibold px-8 py-3.5 rounded-[11px] transition-colors"
              >
                <Play className="w-4 h-4 text-emerald-400" />
                <span>{t('Try a camera check')}</span>
              </button>

              <div className="relative group">
                <button
                  onClick={() => {
                    loginAs('farmer');
                    navigateTo('dashboard');
                  }}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#302b1f] hover:bg-[#3a3425] text-[#f0ce8b] border border-[#8d713b]/60 text-sm sm:text-base font-bold px-8 py-3.5 rounded-[11px] transition-colors"
                >
                  <Activity className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                  <span>{t('Interactive Demo')}</span>
                </button>
              </div>
            </div>

            {/* Micro Highlights */}
            <div className="flex items-center gap-8 pt-8 border-t border-mauve-500/20">
              <div>
                <span className="block font-mono font-bold text-2xl text-emerald-400">99.2%</span>
                <span className="text-xs text-mauve-400 font-medium">{t('Tag Accuracy')}</span>
              </div>
              <div className="w-px h-10 bg-mauve-500/20" />
              <div>
                <span className="block font-mono font-bold text-2xl text-white">48<span className="text-lg text-mauve-400 ml-1">{t('hrs')}</span></span>
                <span className="text-xs text-mauve-400 font-medium">{t('Early Detection')}</span>
              </div>
              <div className="w-px h-10 bg-mauve-500/20" />
              <div>
                <span className="block font-mono font-bold text-2xl text-white">100%</span>
                <span className="text-xs text-mauve-400 font-medium">{t('Offline Sync')}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Clean, Polished Product Imagery */}
          <div className="w-full lg:col-span-6 relative mt-8 lg:mt-0 perspective-1000">
            {/* Main Clean Image Card */}
            <div className="linear-card relative rounded-2xl overflow-hidden w-full">
              <img
                src="https://images.unsplash.com/photo-1546445317-29f4545e9d53?auto=format&fit=crop&w=1200&q=80"
                alt={t('Cow being monitored in a farm health workspace')}
                className="w-full h-[400px] sm:h-[500px] object-cover object-center brightness-105 contrast-100"
              />
              
              {/* Subtle elegant gradient at the bottom */}
              <div className="absolute inset-0 bg-gradient-to-t from-plum-950/80 via-transparent to-transparent" />

              {/* Animal record marker */}
              <div className="absolute top-1/4 left-10 right-10 bottom-1/3 border border-emerald-400/50 rounded-lg pointer-events-none flex flex-col justify-between p-3 bg-emerald-500/5">
                <div className="flex items-center justify-between">
                  <span className="bg-emerald-500/90 backdrop-blur text-plum-950 px-2.5 py-1 rounded-md text-[10px] font-bold font-mono tracking-wider shadow-sm">
                    {t('ID:')} LST-8902
                  </span>
                  <span className="bg-plum-900/80 backdrop-blur text-emerald-400 px-2 py-1 rounded-md text-[10px] font-mono border border-emerald-500/20">
                    {t('CONF:')} 94%
                  </span>
                </div>
              </div>

              {/* Clean Bottom Info Bar (no overlaps!) */}
              <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-[#0e1411]/88 backdrop-blur-md border border-white/10 flex items-center justify-between shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-agri/20 border border-emerald-400/30 flex items-center justify-center">
                    <Activity className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-sm text-white">{t('Holstein Cow #8902')}</h3>
                    <p className="text-[11px] text-mauve-300 font-medium">{t('Real-time biometrics active')}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    selectAnimal('LST-8902');
                    navigateTo('animal-detail');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors text-xs font-bold"
                >
                  <span>{t('View Vitals')}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Single Floating Indicator (Cleanly positioned) */}
            <div className="absolute -top-4 -right-2 sm:-right-6 p-3 rounded-xl bg-[#18201b]/95 backdrop-blur-xl border border-white/10 shadow-2xl flex items-center gap-3">
              <div className="relative">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <Activity className="w-4 h-4 text-emerald-400" />
                </div>
                <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-plum-900 rounded-full" />
              </div>
              <div className="pr-2">
                <p className="text-[10px] text-mauve-400 font-bold uppercase tracking-wider">{t('Vitals Scan')}</p>
                <p className="font-mono text-xs font-bold text-white">{t('Normal Range')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE 4 PILLARS */}
      <section className="py-16 sm:py-24 bg-[#0d120f]/80 w-full relative border-y border-white/[0.055]">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-mauve-500/20 to-transparent" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-20">
            <div className="max-w-2xl">
              <h2 className="font-heading font-bold text-4xl sm:text-5xl text-white tracking-tight leading-tight">
                {t('The daily tools your herd team needs')}
              </h2>
            </div>
            <p className="text-sm sm:text-base text-mauve-300 max-w-sm md:text-right">
              {t('From the barn floor to the vet desk, every reading stays connected to the animal record.')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12 sm:gap-y-16">
            {/* Pillar 01 */}
            <div
              onClick={() => navigateTo('ai-vision')}
              className="flex flex-col group cursor-pointer"
            >
              <div className="flex items-center gap-4 mb-5">
                <span className="font-mono text-3xl font-light text-mauve-500/50 group-hover:text-emerald-400/50 transition-colors">01</span>
                <div className="w-12 h-12 rounded-2xl bg-plum-900 border border-mauve-500/20 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/10 group-hover:border-emerald-500/30 transition-all">
                  <Sparkles className="w-5 h-5" />
                </div>
              </div>
              <h3 className="font-heading font-bold text-xl text-white mb-3 group-hover:text-emerald-300 transition-colors">
                {t('Camera health checks')}
              </h3>
              <p className="text-sm text-mauve-300 leading-relaxed mb-6 flex-grow">
                {t('Review body condition, locomotion, wounds, and visible symptoms from mobile photos or barn video feeds.')}
              </p>
              <div className="flex items-center text-sm font-bold text-emerald-400 group-hover:text-emerald-300">
                <span>{t('Explore Vision Scanner')}</span>
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Pillar 02 */}
            <div
              onClick={() => navigateTo('vet-portal')}
              className="flex flex-col group cursor-pointer"
            >
              <div className="flex items-center gap-4 mb-5">
                <span className="font-mono text-3xl font-light text-mauve-500/50 group-hover:text-emerald-400/50 transition-colors">02</span>
                <div className="w-12 h-12 rounded-2xl bg-plum-900 border border-mauve-500/20 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/10 group-hover:border-emerald-500/30 transition-all">
                  <Stethoscope className="w-5 h-5" />
                </div>
              </div>
              <h3 className="font-heading font-bold text-xl text-white mb-3 group-hover:text-emerald-300 transition-colors">
                {t('Vet E-Prescribe')}
              </h3>
              <p className="text-sm text-mauve-300 leading-relaxed mb-6 flex-grow">
                {t('Clinical case triage, digital prescription authoring, dosage calculators, and quarantine biosecurity tracking.')}
              </p>
              <div className="flex items-center text-sm font-bold text-emerald-400 group-hover:text-emerald-300">
                <span>{t('Open Vet Portal')}</span>
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE SIMULATOR WORKBENCH */}
      <section className="py-20 sm:py-32 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12 sm:mb-16">
          <div className="max-w-2xl">
            <div className="linear-kicker text-xs font-semibold mb-4">
              <Activity className="w-3.5 h-3.5" />
              <span>{t('Guided product walkthrough')}</span>
            </div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-tight">
              {t('Follow a health concern from first check to vet action')}
            </h2>
          </div>

          {/* Segmented Control Tabs */}
          <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-plum-900/50 border border-mauve-500/20 backdrop-blur-md overflow-x-auto scrollbar-none shrink-0 w-full md:w-auto">
            {[
              { id: 'scan', label: t('1. Camera check') },
              { id: 'report', label: t('2. Vet Triage') }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setDemoStep(tab.id as any);
                  audioAlerts.playChime('click');
                }}
                className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-300 ${
                  demoStep === tab.id
                    ? 'bg-plum-800 text-white shadow-lg border border-mauve-500/30'
                    : 'text-mauve-400 hover:text-white hover:bg-plum-800/30 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Content */}
        <div className="relative w-full transition-all duration-500 ease-in-out">
          <div className="flex flex-col lg:grid lg:grid-cols-12 gap-8 lg:gap-12 items-center w-full">
            {demoStep === 'scan' && (
              <>
                <div className="w-full lg:col-span-7 relative rounded-3xl overflow-hidden border border-mauve-500/20 bg-plum-900 shadow-2xl">
                  <img
                    src="https://images.unsplash.com/photo-1546445317-29f4545e9d53?auto=format&fit=crop&w=1000&q=80"
                    alt={t('AI Vision Scanning')}
                    className="w-full h-64 sm:h-96 object-cover brightness-105 contrast-100"
                  />
                  {/* Refined Overlays */}
                  <div className="absolute top-1/4 left-1/4 w-32 sm:w-40 h-28 sm:h-32 border border-emerald-400/50 bg-emerald-500/10 backdrop-blur-[2px] rounded-xl flex items-start justify-start p-2 shadow-lg">
                    <span className="text-[10px] uppercase tracking-widest bg-emerald-500/90 backdrop-blur text-plum-950 font-bold px-2 py-1 rounded-md shadow-sm">
                      {t('BCS:')} 3.25
                    </span>
                  </div>
                  <div className="absolute bottom-8 right-12 w-28 sm:w-36 h-20 sm:h-24 border border-coral-fever/60 bg-coral-fever/10 backdrop-blur-[2px] rounded-xl flex items-end justify-end p-2 shadow-lg">
                    <span className="text-[10px] uppercase tracking-widest bg-coral-fever/90 backdrop-blur text-white font-bold px-2 py-1 rounded-md shadow-sm">
                      {t('Hock Swelling 91%')}
                    </span>
                  </div>
                </div>
                <div className="w-full lg:col-span-5 space-y-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>{t('Image review complete in 0.18s')}</span>
                  </div>
                  <h3 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
                    {t('Holstein Dairy Cow #LST-8902')}
                  </h3>
                  <p className="text-base text-mauve-300 leading-relaxed">
                    {t('The image check flags moderate left tarsal joint swelling and uneven weight bearing. Body condition score is estimated at 3.25 on a 9-point scale.')}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                      onClick={() => navigateTo('ai-vision')}
                      className="flex justify-center items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-plum-950 text-sm font-bold px-6 py-3 rounded-xl transition-all shadow-[0_0_15px_rgba(52,211,153,0.2)]"
                    >
                      {t('Open camera check')}
                    </button>
                    <button
                      onClick={() => setDemoStep('report')}
                      className="flex justify-center items-center gap-2 bg-plum-800/50 hover:bg-plum-800 text-white border border-mauve-500/30 text-sm font-medium px-6 py-3 rounded-xl transition-all"
                    >
                      {t('Next: Vet Triage →')}
                    </button>
                  </div>
                </div>
              </>
            )}

            {demoStep === 'report' && (
              <>
                <div className="w-full lg:col-span-7 relative rounded-3xl overflow-hidden border border-mauve-500/20 bg-plum-900 shadow-2xl p-6 sm:p-8">
                  <div className="flex items-center justify-between pb-4 border-b border-mauve-500/20 mb-6">
                    <div className="flex items-center gap-3">
                      <Stethoscope className="w-6 h-6 text-rose-400" />
                      <h3 className="font-heading font-bold text-xl text-white">{t('Vet Triage Report')}</h3>
                    </div>
                    <span className="pill-badge-red">{t('High Priority')}</span>
                  </div>
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-plum-950 border border-mauve-500/30">
                      <p className="text-xs text-mauve-400 font-bold uppercase tracking-wider mb-1">{t('Diagnosis')}</p>
                      <p className="text-sm text-white font-medium">{t('Suspected Digital Dermatitis (Hairy Heel Wart)')}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-plum-950 border border-mauve-500/30">
                      <p className="text-xs text-mauve-400 font-bold uppercase tracking-wider mb-1">{t('Recommended Action')}</p>
                      <p className="text-sm text-white font-medium">{t('Isolate animal. Administer topical antibiotic spray. Schedule vet visit for hoof trimming and further assessment.')}</p>
                    </div>
                  </div>
                </div>
                <div className="w-full lg:col-span-5 space-y-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-500/10 text-rose-400 text-xs font-semibold border border-rose-500/20">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{t('Action Required')}</span>
                  </div>
                  <h3 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
                    {t('Clear next steps')}
                  </h3>
                  <p className="text-base text-mauve-300 leading-relaxed">
                    {t('The system automatically generates a triage report based on the camera check, providing actionable recommendations for the farm team and veterinarian.')}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                      onClick={() => navigateTo('vet-portal')}
                      className="flex justify-center items-center gap-2 bg-rose-500 hover:bg-rose-400 text-white text-sm font-bold px-6 py-3 rounded-xl transition-all shadow-[0_0_15px_rgba(244,63,94,0.2)]"
                    >
                      {t('Open Vet Portal')}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

