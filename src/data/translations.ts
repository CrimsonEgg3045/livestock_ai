import { hi } from './locales/hi';
import { ur } from './locales/ur';
import { pa } from './locales/pa';
import { kn } from './locales/kn';
import { ta } from './locales/ta';
import { te } from './locales/te';
import { ml } from './locales/ml';
import { mr } from './locales/mr';
import { bn } from './locales/bn';
import { gu } from './locales/gu';
import { or } from './locales/or';
import { asLang } from './locales/as';
import { bho } from './locales/bho';

export type LanguageCode =
  | 'en'
  | 'hi'
  | 'ur'
  | 'pa'
  | 'kn'
  | 'ta'
  | 'te'
  | 'ml'
  | 'mr'
  | 'bn'
  | 'gu'
  | 'or'
  | 'as'
  | 'bho';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  flag: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', flag: '🇮🇳' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', flag: '🇮🇳' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', flag: '🇮🇳' },
  { code: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', flag: '🇮🇳' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', flag: '🇮🇳' },
  { code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം', flag: '🇮🇳' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', flag: '🇮🇳' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', flag: '🇮🇳' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', flag: '🇮🇳' },
  { code: 'or', label: 'Odia', nativeLabel: 'ଓଡ଼ିଆ', flag: '🇮🇳' },
  { code: 'as', label: 'Assamese', nativeLabel: 'অসমীয়া', flag: '🇮🇳' },
  { code: 'bho', label: 'Bhojpuri', nativeLabel: 'भोजपुरी', flag: '🇮🇳' },
];

export const EN_BASE: Record<string, string> = {
  brandName: 'LiveStockAI',
  tagline: 'AI-Powered Livestock Health & Identification',
  startMonitoring: 'Start Monitoring',
  watchDemo: 'Watch Demo',
  heroHeadline: 'Smart Livestock Health Monitoring for Rural & Industrial Herds',
  heroSubheadline:
    'Empowering farmers, veterinarians, and field staff with QR digital identity, AI vision diagnostic scans, thermal fever telemetry, and smart IoT sensors.',
  scanQR: 'Scan QR',
  dashboard: 'Herd Dashboard',
  animalProfiles: 'Animal Profiles',
  aiVision: 'AI Health Vision',
  thermalHub: 'Thermal Imaging',
  iotSensors: 'IoT Telemetry',
  vetPortal: 'Vet Portal',
  records: 'Health Records',
  offlineMode: 'Offline Low-Bandwidth',
  online: 'Connected',
  offline: 'Offline Mode Active',
  syncQueue: 'Pending Sync',
  totalHerd: 'Total Herd Size',
  healthyRate: 'Healthy Herd %',
  observation: 'Under Observation',
  criticalAlerts: 'Critical Alerts',
  filterBySpecies: 'Filter Species',
  allSpecies: 'All Animals',
  cattle: 'Beef Cattle',
  dairy: 'Dairy Cows',
  sheep: 'Sheep',
  goat: 'Goats',
  swine: 'Swine',
  equine: 'Horse',
  searchPlaceholder: 'Search ID, Tag, Pen or Name...',
  bcsScore: 'Body Condition Score',
  heartRate: 'Heart Rate',
  temperature: 'Body Temp',
  rumination: 'Rumination',
  respiration: 'Respiration',
  activity: 'Activity Index',
  lastCheckup: 'Last Checkup',
  actions: 'Quick Actions',
  generatePassport: 'Export Health Passport (PDF)',
  runAIScan: 'Run AI Diagnostic Scan',
  viewDetails: 'View Full Profile',
  roleFarmer: 'Livestock Farmer',
  roleVet: 'Chief Veterinarian',
  roleWorker: 'Field Farm Worker',
  switchRole: 'Switch Role / Profile',
  newPrescription: 'Write Prescription',
  clinicalNotes: 'Clinical Notes',
  treatmentPlan: 'Active Treatment Plan',
};

export const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  en: EN_BASE,
  hi,
  ur,
  pa,
  kn,
  ta,
  te,
  ml,
  mr,
  bn,
  gu,
  or,
  as: asLang,
  bho,
};
