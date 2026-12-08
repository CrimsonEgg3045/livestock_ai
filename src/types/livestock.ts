export type UserRole = 'admin' | 'farmer' | 'veterinarian' | 'worker';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  farmName?: string;
  avatar?: string;
  licenseNumber?: string; // For vet
  assignedBarns?: string[]; // For worker
  createdAt?: string;
}

export type AnimalSpecies = 'cattle' | 'dairy' | 'sheep' | 'goat' | 'swine' | 'equine';
export type HealthStatus = 'healthy' | 'observation' | 'critical' | 'quarantine';

export interface AlertItem {
  id: string;
  animalId: string;
  animalName: string;
  tagNumber: string;
  timestamp: string;
  severity: 'critical' | 'warning' | 'info';
  type: 'fever' | 'lameness' | 'rumination_drop' | 'inactivity' | 'respiratory' | 'sensor_low_battery';
  message: string;
  status: 'active' | 'acknowledged' | 'resolved';
  metricValue: string;
  threshold: string;
}

export interface VitalsSummary {
  heartRateBpm: number;
  bodyTempC: number;
  ruminationMinutesPerDay: number;
  respirationRateBpm: number;
  spo2Percent: number;
  activityIndex: number; // 0-100
  dailyFeedIntakeKg: number;
  waterIntakeLiters: number;
  lastUpdated: string;
}

export interface WeightHistoryPoint {
  date: string;
  weightKg: number;
  targetKg: number;
}

export interface VitalsTimeSeriesPoint {
  time: string;
  heartRate: number;
  temp: number;
  rumination: number;
  activity: number;
  respiration: number;
}

export interface DetectedAnomaly {
  id: string;
  label: string;
  confidence: number;
  severity: 'mild' | 'moderate' | 'severe';
  bbox: [number, number, number, number]; // [x%, y%, w%, h%]
  description: string;
}

export interface AIScanResult {
  id: string;
  animalId: string;
  timestamp: string;
  imageUrl: string;
  bcsScore: number; // 1.0 to 9.0
  overallHealthScore: number; // 0 to 100
  lamenessRisk: 'low' | 'moderate' | 'high';
  detectedAnomalies: DetectedAnomaly[];
  recommendations: string[];
  vetActionRequired: boolean;
}


export interface Prescription {
  id: string;
  medication: string;
  dosage: string;
  frequency: string;
  durationDays: number;
  startDate: string;
  endDate: string;
  quarantineRequired: boolean;
  notes?: string;
}

export interface ClinicalNote {
  id: string;
  timestamp: string;
  author: string;
  role: string;
  note: string;
}

export interface VetCase {
  id: string;
  animalId: string;
  animalName: string;
  tagNumber: string;
  species: AnimalSpecies;
  farmName: string;
  openedDate: string;
  priority: 'critical' | 'high' | 'moderate' | 'routine';
  status: 'open' | 'in_treatment' | 'under_observation' | 'resolved';
  chiefComplaint: string;
  diagnosis: string;
  assignedVet: string;
  prescriptions: Prescription[];
  clinicalNotes: ClinicalNote[];
}

export interface HealthRecord {
  id: string;
  animalId: string;
  animalName: string;
  tagNumber: string;
  date: string;
  category: 'vaccination' | 'ai_diagnosis' | 'vet_treatment' | 'lab_test' | 'routine_check';
  title: string;
  description: string;
  veterinarian: string;
  status: 'completed' | 'pending' | 'scheduled';
  attachments?: string[];
}

export interface Animal {
  id: string;
  tagNumber: string;
  name: string;
  species: AnimalSpecies;
  breed: string;
  gender: 'female' | 'male';
  dob: string;
  ageMonths: number;
  weightKg: number;
  idealWeightKg: number;
  penLocation: string;
  status: HealthStatus;
  healthScore: number; // 0-100
  photoUrl: string;
  bcsScore: number;
  lastCheckup: string;
  assignedVet: string;
  qrData: string;
  vitals?: VitalsSummary;
  weightHistory: WeightHistoryPoint[];
  recentAlerts: AlertItem[];
  recentScans?: AIScanResult[];
}

export interface SensorAlertThresholds {
  tempMaxC: number;
  tempMinC: number;
  hrMaxBpm: number;
  hrMinBpm: number;
  ruminationMinMinutes: number;
  respirationMaxBpm: number;
  notificationChannels: {
    dashboard: boolean;
    sms: boolean;
    email: boolean;
    push: boolean;
  };
}

export interface SyncQueueItem {
  id: string;
  timestamp: string;
  actionType: 'log_vital' | 'add_note' | 'ai_scan' | 'status_update';
  payload: any;
  status: 'pending' | 'synced' | 'failed';
}

export interface VetAppointment {
  id: string;
  animal_id?: string | null;
  animal_name: string;
  tag_number?: string | null;
  species?: string | null;
  farmer_name: string;
  farmer_email: string;
  farmer_phone: string;
  farm_name?: string | null;
  veterinarian: string;
  appointment_date: string;
  appointment_time: string;
  reason: string;
  priority: 'routine' | 'urgent' | 'emergency';
  notes?: string | null;
  location?: string | null;
  status: 'confirmed' | 'pending' | 'completed' | 'cancelled';
  created_at?: string | null;
}

export type LoginAuthMethod =
  | 'google_oauth'
  | 'email_password'
  | 'demo_quick_access'
  | 'session_restore'
  | 'signup'
  | 'role_switch'
  | 'token_refresh';

export interface LoginCredentialRecord {
  id: string;
  userId: string;
  email: string;
  userName: string;
  role: UserRole;
  farmName?: string;
  phone?: string;
  loginTime: string;
  loginMethod: LoginAuthMethod;
  status: 'success' | 'failed' | 'logged_out';
  ipAddress?: string;
  userAgent?: string;
  deviceInfo?: string;
  sessionId?: string;
  locationHint?: string;
  metadata?: Record<string, any>;
  syncedToSupabase?: boolean;
}
