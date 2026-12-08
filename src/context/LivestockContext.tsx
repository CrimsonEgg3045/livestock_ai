import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Animal,
  HealthRecord,
  VetCase,
  AIScanResult,
  Prescription,
  ClinicalNote,
  SensorAlertThresholds,
  SyncQueueItem,
  VitalsSummary,
  VetAppointment,
} from '../types/livestock';
import {
  saveAppointmentToSupabase,
  fetchAppointmentsFromSupabase,
  testSupabaseConnection,
  saveAnimalToSupabase,
  fetchAnimalsFromSupabase,
  updateAnimalInSupabase,
  deleteAnimalFromSupabase,
  importAllAnimalsToSupabase,
} from '../lib/supabase';
import { INITIAL_ANIMALS, INITIAL_HEALTH_RECORDS } from '../data/mockLivestock';
import { INITIAL_VET_CASES } from '../data/mockVetCases';
import { INITIAL_APPOINTMENTS } from '../data/mockAppointments';
import { audioAlerts } from '../utils/audioAlerts';
import { useAuth } from './AuthContext';

export type NavigationTab =
  | 'home'
  | 'dashboard'
  | 'animal-detail'
  | 'ai-vision'
  | 'vet-portal'
  | 'records'
  | 'qr-scanner'
  | 'onboarding';

interface LivestockContextType {
  animals: Animal[];
  records: HealthRecord[];
  vetCases: VetCase[];
  appointments: VetAppointment[];
  isAppointmentModalOpen: boolean;
  isSupabaseConnected: boolean;
  isAnimalsLoading: boolean;
  lastSyncTimestamp: string;
  selectedAnimalId: string;
  selectedAnimal: Animal | undefined;
  activeTab: NavigationTab;
  isOffline: boolean;
  syncQueue: SyncQueueItem[];
  alertThresholds: SensorAlertThresholds;
  selectAnimal: (id: string) => void;
  navigateTo: (tab: NavigationTab, animalId?: string) => void;
  setIsAppointmentModalOpen: (open: boolean) => void;
  bookAppointment: (
    appointment: Omit<VetAppointment, 'id' | 'created_at'>
  ) => Promise<{ success: boolean; data?: VetAppointment; error?: string; isBackendSaved: boolean }>;
  addAnimal: (animal: Omit<Animal, 'id' | 'qrData' | 'weightHistory' | 'recentAlerts'>) => string;
  updateAnimal: (animalId: string, updates: Partial<Animal>) => Promise<{ success: boolean; error?: string }>;
  deleteAnimal: (animalId: string) => Promise<{ success: boolean; error?: string }>;
  updateAnimalVitals: (animalId: string, vitals: Partial<VitalsSummary>) => void;
  addAIScanResult: (animalId: string, scan: Omit<AIScanResult, 'id' | 'timestamp'>) => void;
  addHealthRecord: (record: Omit<HealthRecord, 'id'>) => void;
  addVetCase: (caseData: Omit<VetCase, 'id' | 'openedDate'>) => void;
  addPrescription: (caseId: string, rx: Omit<Prescription, 'id'>) => void;
  addClinicalNote: (caseId: string, noteText: string, author: string, role: string) => void;
  updateCaseStatus: (caseId: string, status: VetCase['status']) => void;
  resolveAlert: (alertId: string) => void;
  toggleOffline: () => void;
  syncNow: () => void;
  updateThresholds: (thresholds: Partial<SensorAlertThresholds>) => void;
  getAnimalById: (id: string) => Animal | undefined;
  refreshAppointments: () => Promise<void>;
  refreshAnimals: () => Promise<void>;
  importAllAnimals: () => Promise<{
    successCount: number;
    failedCount: number;
    error?: string;
    mappedFields?: string[];
    unmappedNotes?: string[];
  }>;
}

const DEFAULT_THRESHOLDS: SensorAlertThresholds = {
  tempMaxC: 39.5,
  tempMinC: 37.8,
  hrMaxBpm: 85,
  hrMinBpm: 48,
  ruminationMinMinutes: 420,
  respirationMaxBpm: 35,
  notificationChannels: {
    dashboard: true,
    sms: true,
    email: true,
    push: true,
  },
};

const LivestockContext = createContext<LivestockContextType | undefined>(undefined);

export const LivestockProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isDemoSession } = useAuth();

  // Dynamic storage keys based on user ID
  const storagePrefix = user && !isDemoSession ? `livestock_user_${user.id}_` : 'livestock_';

  const [animals, setAnimals] = useState<Animal[]>(() => {
    const saved = localStorage.getItem(`${storagePrefix}animals`);
    if (isDemoSession) return [];
    return saved ? JSON.parse(saved) : [];
  });

  const [records, setRecords] = useState<HealthRecord[]>(() => {
    const saved = localStorage.getItem(`${storagePrefix}records`);
    if (isDemoSession) return [];
    return saved ? JSON.parse(saved) : [];
  });

  const [vetCases, setVetCases] = useState<VetCase[]>(() => {
    const saved = localStorage.getItem(`${storagePrefix}cases`);
    if (isDemoSession) return [];
    return saved ? JSON.parse(saved) : [];
  });

  const [appointments, setAppointments] = useState<VetAppointment[]>(() => {
    const saved = localStorage.getItem(`${storagePrefix}appointments`);
    if (isDemoSession) return [];
    return saved ? JSON.parse(saved) : [];
  });

  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState<boolean>(false);
  const [isSupabaseConnected, setIsSupabaseConnected] = useState<boolean>(false);
  const [isAnimalsLoading, setIsAnimalsLoading] = useState<boolean>(false);
  const [lastSyncTimestamp, setLastSyncTimestamp] = useState<string>('Just now');

  const [selectedAnimalId, setSelectedAnimalId] = useState<string>(() => {
    return animals[0]?.id || 'LST-8902';
  });

  const navigate = useNavigate();
  const location = useLocation();

  // Derive activeTab from location.pathname
  const activeTab = useMemo(() => {
    const path = location.pathname.split('/')[1];
    return (path || 'home') as NavigationTab;
  }, [location.pathname]);

  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>([]);
  const [alertThresholds, setAlertThresholds] = useState<SensorAlertThresholds>(DEFAULT_THRESHOLDS);

  // Read animals from Supabase directly
  const refreshAnimals = useCallback(async () => {
    if (isDemoSession) {
      setAnimals(INITIAL_ANIMALS);
      return;
    }
    if (!user) return;

    setIsAnimalsLoading(true);
    try {
      const res = await fetchAnimalsFromSupabase();
      if (res.error) {
        console.warn('Could not fetch animals from Supabase:', res.error);
        setIsSupabaseConnected(false);
        return;
      }
      setAnimals(res.data || []);
      setIsSupabaseConnected(true);
      setLastSyncTimestamp(new Date().toLocaleTimeString());
    } catch (e) {
      console.warn('Could not fetch animals from Supabase:', e);
      setIsSupabaseConnected(false);
    } finally {
      setIsAnimalsLoading(false);
    }
  }, [user, isDemoSession]);

  // Initial Supabase fetch & status check
  const refreshAppointments = useCallback(async () => {
    if (isDemoSession || !user) return;

    try {
      const res = await fetchAppointmentsFromSupabase();
      if (res.data && res.data.length > 0) {
        setAppointments((prev) => {
          // Merge remote with local unique by id
          const existingIds = new Set(res.data.map((item) => item.id));
          const localOnly = prev.filter((item) => !existingIds.has(item.id));
          return [...res.data, ...localOnly];
        });
        setIsSupabaseConnected(true);
      } else {
        const testRes = await testSupabaseConnection();
        setIsSupabaseConnected(testRes.ok);
      }
    } catch {
      setIsSupabaseConnected(false);
    }
  }, [isDemoSession, user]);

  useEffect(() => {
    let active = true;
    testSupabaseConnection().then((res) => {
      if (active) setIsSupabaseConnected(res.ok);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isDemoSession && user) {
      refreshAnimals();
      refreshAppointments();
    }
  }, [refreshAnimals, refreshAppointments, user, isDemoSession]);

  // Handle re-initialization when user changes
  useEffect(() => {
    if (isDemoSession) {
      setAnimals(INITIAL_ANIMALS);
      setRecords(INITIAL_HEALTH_RECORDS);
      setVetCases(INITIAL_VET_CASES);
      setAppointments(INITIAL_APPOINTMENTS);
    } else if (user) {
      const savedA = localStorage.getItem(`${storagePrefix}animals`);
      setAnimals(savedA ? JSON.parse(savedA) : []);
      const savedR = localStorage.getItem(`${storagePrefix}records`);
      setRecords(savedR ? JSON.parse(savedR) : []);
      const savedC = localStorage.getItem(`${storagePrefix}cases`);
      setVetCases(savedC ? JSON.parse(savedC) : []);
      const savedAp = localStorage.getItem(`${storagePrefix}appointments`);
      setAppointments(savedAp ? JSON.parse(savedAp) : []);
    } else {
      setAnimals([]);
      setRecords([]);
      setVetCases([]);
      setAppointments([]);
    }
  }, [user, isDemoSession, storagePrefix]);

  // Persistence (skip demo mode so fake demo data is never saved to user storage)
  useEffect(() => {
    if (!isDemoSession && user) {
      localStorage.setItem(`${storagePrefix}animals`, JSON.stringify(animals));
    }
  }, [animals, storagePrefix, isDemoSession, user]);

  useEffect(() => {
    if (!isDemoSession && user) {
      localStorage.setItem(`${storagePrefix}records`, JSON.stringify(records));
    }
  }, [records, storagePrefix, isDemoSession, user]);

  useEffect(() => {
    if (!isDemoSession && user) {
      localStorage.setItem(`${storagePrefix}cases`, JSON.stringify(vetCases));
    }
  }, [vetCases, storagePrefix, isDemoSession, user]);

  useEffect(() => {
    if (!isDemoSession && user) {
      localStorage.setItem(`${storagePrefix}appointments`, JSON.stringify(appointments));
    }
  }, [appointments, storagePrefix, isDemoSession, user]);

  const selectedAnimal = animals.find((a) => a.id === selectedAnimalId) || animals[0];

  const getAnimalById = useCallback(
    (id: string) => animals.find((a) => a.id === id || a.tagNumber.toLowerCase() === id.toLowerCase()),
    [animals]
  );

  const selectAnimal = (id: string) => {
    setSelectedAnimalId(id);
  };

  const navigateTo = (tab: NavigationTab, animalId?: string) => {
    if (animalId) {
      setSelectedAnimalId(animalId);
    }
    navigate(`/${tab === 'home' ? '' : tab}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    audioAlerts.playChime('click');
  };

  const selectAnimalAndNavigate = (id: string, tab: NavigationTab = 'animal-detail') => {
    setSelectedAnimalId(id);
    navigate(`/${tab}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleOffline = () => {
    setIsOffline((prev) => !prev);
    audioAlerts.playChime('alert');
  };

  const syncNow = () => {
    if (syncQueue.length === 0) return;
    setSyncQueue([]);
    audioAlerts.playChime('success');
  };

  const updateAnimalVitals = (animalId: string, vitals: Partial<VitalsSummary>) => {
    if (isOffline) {
      setSyncQueue((prev) => [
        ...prev,
        {
          id: `SYNC-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString(),
          actionType: 'log_vital',
          payload: { animalId, vitals },
          status: 'pending',
        },
      ]);
    }

    setAnimals((prev) =>
      prev.map((a) => {
        if (a.id !== animalId || !a.vitals) return a;
        return {
          ...a,
          vitals: {
            ...a.vitals,
            ...vitals,
            lastUpdated: 'Just now',
          },
        };
      })
    );
  };

  const addAIScanResult = (animalId: string, scanData: Omit<AIScanResult, 'id' | 'timestamp'>) => {
    const newScan: AIScanResult = {
      ...scanData,
      id: `SCN-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
    };

    if (isOffline) {
      setSyncQueue((prev) => [
        ...prev,
        {
          id: `SYNC-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString(),
          actionType: 'ai_scan',
          payload: { animalId, newScan },
          status: 'pending',
        },
      ]);
    }

    setAnimals((prev) =>
      prev.map((a) => {
        if (a.id !== animalId) return a;
        const scans = a.recentScans ? [newScan, ...a.recentScans] : [newScan];
        const newStatus =
          newScan.overallHealthScore < 50
            ? 'critical'
            : newScan.overallHealthScore < 75
            ? 'observation'
            : a.status;

        return {
          ...a,
          bcsScore: newScan.bcsScore,
          healthScore: newScan.overallHealthScore,
          status: newStatus,
          recentScans: scans,
        };
      })
    );

    // Auto add record
    addHealthRecord({
      animalId,
      animalName: getAnimalById(animalId)?.name || 'Animal',
      tagNumber: getAnimalById(animalId)?.tagNumber || 'TAG',
      date: new Date().toISOString().slice(0, 10),
      category: 'ai_diagnosis',
      title: `AI Vision Scan (Health Score: ${newScan.overallHealthScore}/100)`,
      description: `Automated vision detection identified BCS ${newScan.bcsScore}, Lameness Risk: ${newScan.lamenessRisk.toUpperCase()}. ${newScan.detectedAnomalies.map((x) => x.label).join(', ')}`,
      veterinarian: 'LiveStockAI Vision System v2.4',
      status: 'completed',
    });

    if (newScan.overallHealthScore < 60) {
      audioAlerts.playChime('critical');
    } else {
      audioAlerts.playChime('success');
    }
  };

  const addHealthRecord = (recordData: Omit<HealthRecord, 'id'>) => {
    const newRec: HealthRecord = {
      ...recordData,
      id: `REC-${Date.now().toString().slice(-4)}`,
    };
    setRecords((prev) => [newRec, ...prev]);
  };

  const addVetCase = (caseData: Omit<VetCase, 'id' | 'openedDate'>) => {
    const newCase: VetCase = {
      ...caseData,
      id: `CASE-2026-${Date.now().toString().slice(-3)}`,
      openedDate: new Date().toISOString().replace('T', ' ').slice(0, 16),
    };
    setVetCases((prev) => [newCase, ...prev]);
    audioAlerts.playChime('success');
  };

  const addPrescription = (caseId: string, rxData: Omit<Prescription, 'id'>) => {
    const newRx: Prescription = {
      ...rxData,
      id: `RX-${Date.now().toString().slice(-3)}`,
    };
    setVetCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          prescriptions: [...c.prescriptions, newRx],
        };
      })
    );
    audioAlerts.playChime('success');
  };

  const addClinicalNote = (caseId: string, noteText: string, author: string, role: string) => {
    const newNote: ClinicalNote = {
      id: `NOTE-${Date.now().toString().slice(-3)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
      author,
      role,
      note: noteText,
    };

    setVetCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          clinicalNotes: [...c.clinicalNotes, newNote],
        };
      })
    );
  };

  const updateCaseStatus = (caseId: string, status: VetCase['status']) => {
    setVetCases((prev) =>
      prev.map((c) => (c.id === caseId ? { ...c, status } : c))
    );
  };

  const resolveAlert = (alertId: string) => {
    setAnimals((prev) =>
      prev.map((a) => ({
        ...a,
        recentAlerts: a.recentAlerts.map((alt) =>
          alt.id === alertId ? { ...alt, status: 'resolved' as const } : alt
        ),
      }))
    );
  };

  const updateAnimal = async (
    animalId: string,
    updates: Partial<Animal>
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const currentAnimal = animals.find((a) => a.id === animalId || a.tagNumber === animalId);
      const targetTag = currentAnimal?.tagNumber || animalId;

      // Update in state
      setAnimals((prev) =>
        prev.map((a) => (a.id === animalId || a.tagNumber === animalId ? { ...a, ...updates } : a))
      );

      // Update in Supabase
      const res = await updateAnimalInSupabase(targetTag, updates);
      if (res.error) {
        console.warn('Supabase update animal notice:', res.error);
      }
      audioAlerts.playChime('success');
      return { success: !res.error, error: res.error || undefined };
    } catch (err: any) {
      console.error('Error updating animal:', err);
      return { success: false, error: err.message || 'Failed to update animal' };
    }
  };

  const deleteAnimal = async (animalId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const currentAnimal = animals.find((a) => a.id === animalId || a.tagNumber === animalId);
      const targetTag = currentAnimal?.tagNumber || animalId;

      // Remove from state
      setAnimals((prev) => prev.filter((a) => a.id !== animalId && a.tagNumber !== animalId));
      if (selectedAnimalId === animalId) {
        const remaining = animals.filter((a) => a.id !== animalId);
        if (remaining.length > 0) setSelectedAnimalId(remaining[0].id);
      }

      // Delete from Supabase
      const res = await deleteAnimalFromSupabase(targetTag);
      audioAlerts.playChime('success');
      return { success: res.success, error: res.error || undefined };
    } catch (err: any) {
      console.error('Error deleting animal:', err);
      return { success: false, error: err.message || 'Failed to delete animal' };
    }
  };

  const addAnimal = (animalData: Omit<Animal, 'id' | 'qrData' | 'weightHistory' | 'recentAlerts'>): string => {
    const newId = `LST-${Math.floor(1000 + Math.random() * 9000)}`;
    const newAnimal: Animal = {
      ...animalData,
      id: newId,
      qrData: `LIVESTOCKAI://ANIMAL/${newId}?tag=${animalData.tagNumber}&farm=GreenMeadows`,
      weightHistory: [
        {
          date: '2026-08',
          weightKg: animalData.weightKg,
          targetKg: animalData.idealWeightKg,
        },
      ],
      recentAlerts: [],
    };

    setAnimals((prev) => [newAnimal, ...prev]);
    setSelectedAnimalId(newId);
    audioAlerts.playChime('success');

    // Sync to Supabase 'animals' table
    saveAnimalToSupabase({
      name: animalData.name,
      tag_number: animalData.tagNumber,
      species: animalData.species,
      breed: animalData.breed,
      gender: animalData.gender,
      dob: animalData.dob,
      age: animalData.ageMonths,
      weight: animalData.weightKg,
      ideal_weight: animalData.idealWeightKg,
      pen_location: animalData.penLocation,
      health_status: animalData.status,
      health_score: animalData.healthScore,
      photo_url: animalData.photoUrl,
      bcs_score: animalData.bcsScore,
      assigned_vet: animalData.assignedVet,
      last_checkup: animalData.lastCheckup,
    }).catch((err) => {
      console.warn('Supabase animal background sync warning:', err);
    });

    return newId;
  };

  const updateThresholds = (newThresholds: Partial<SensorAlertThresholds>) => {
    setAlertThresholds((prev) => ({
      ...prev,
      ...newThresholds,
    }));
  };

  const bookAppointment = async (
    appointmentData: Omit<VetAppointment, 'id' | 'created_at'>
  ): Promise<{ success: boolean; data?: VetAppointment; error?: string; isBackendSaved: boolean }> => {
    try {
      const result = await saveAppointmentToSupabase(appointmentData);

      if (result.isBackendSaved && result.data && !result.error) {
        // Add to local context state immediately
        setAppointments((prev) => [result.data!, ...prev.filter((a) => a.id !== result.data!.id)]);

        // Also log a health record for this animal if linked
        if (appointmentData.animal_id) {
          addHealthRecord({
            animalId: appointmentData.animal_id,
            animalName: appointmentData.animal_name,
            tagNumber: appointmentData.tag_number || 'TAG',
            date: appointmentData.appointment_date,
            category: 'routine_check',
            title: `Vet Appointment: ${appointmentData.reason}`,
            description: `Scheduled with ${appointmentData.veterinarian} for ${appointmentData.appointment_date} at ${appointmentData.appointment_time}. Priority: ${appointmentData.priority.toUpperCase()}. Notes: ${appointmentData.notes || 'None'}. (Supabase synced: YES)`,
            veterinarian: appointmentData.veterinarian,
            status: 'pending',
          });
        }

        audioAlerts.playChime('success');
        return {
          success: true,
          data: result.data,
          error: undefined,
          isBackendSaved: true,
        };
      } else {
        return {
          success: false,
          error: result.error || 'Failed to save appointment in Supabase database table.',
          isBackendSaved: false,
        };
      }
    } catch (err: any) {
      console.error('Error booking appointment:', err);
      return {
        success: false,
        error: err.message || 'Unexpected booking error',
        isBackendSaved: false,
      };
    }
  };

  const importAllAnimals = async () => {
    try {
      const result = await importAllAnimalsToSupabase(animals);
      if (result.successCount > 0) {
        audioAlerts.playChime('success');
        await refreshAnimals();
      } else {
        audioAlerts.playChime('alert');
      }
      return result;
    } catch (err: any) {
      console.error('Error importing all animals to Supabase:', err);
      audioAlerts.playChime('alert');
      return {
        successCount: 0,
        failedCount: animals.length,
        error: err.message || 'Import failed',
        mappedFields: [],
        unmappedNotes: [],
      };
    }
  };

  return (
    <LivestockContext.Provider
      value={{
        animals,
        records,
        vetCases,
        appointments,
        isAppointmentModalOpen,
        isSupabaseConnected,
        isAnimalsLoading,
        lastSyncTimestamp,
        selectedAnimalId,
        selectedAnimal,
        activeTab,
        isOffline,
        syncQueue,
        alertThresholds,
        selectAnimal,
        navigateTo,
        setIsAppointmentModalOpen,
        bookAppointment,
        addAnimal,
        updateAnimal,
        deleteAnimal,
        updateAnimalVitals,
        addAIScanResult,
        addHealthRecord,
        addVetCase,
        addPrescription,
        addClinicalNote,
        updateCaseStatus,
        resolveAlert,
        toggleOffline,
        syncNow,
        updateThresholds,
        getAnimalById,
        refreshAppointments,
        refreshAnimals,
        importAllAnimals,
      }}
    >
      {children}
    </LivestockContext.Provider>
  );
};

export const useLivestock = () => {
  const context = useContext(LivestockContext);
  if (!context) {
    throw new Error('useLivestock must be used within a LivestockProvider');
  }
  return context;
};
