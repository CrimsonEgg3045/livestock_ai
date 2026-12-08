import { VetCase } from '../types/livestock';

export const INITIAL_VET_CASES: VetCase[] = [
  {
    id: 'CASE-2026-081',
    animalId: 'LST-3291',
    animalName: 'Daisy',
    tagNumber: 'US-774-103',
    species: 'dairy',
    farmName: 'Green Meadows Dairy Farm',
    openedDate: '2026-08-22 08:30',
    priority: 'critical',
    status: 'in_treatment',
    chiefComplaint: 'Acute hyperthermia (40.6°C), severe rear-right quarter udder firmness, painful milking response',
    diagnosis: 'Severe Acute Clinical Coliform Mastitis with systemic endotoxemia risk',
    assignedVet: 'Dr. Sarah Jenkins, DVM',
    prescriptions: [
      {
        id: 'RX-101',
        medication: 'Spectramast LC (Ceftiofur hydrochloride)',
        dosage: '125 mg per affected quarter',
        frequency: 'Every 24 hours',
        durationDays: 5,
        startDate: '2026-08-22',
        endDate: '2026-08-27',
        quarantineRequired: true,
        notes: 'Strict sterile teat dip prior to and following intramammary infusion. Discard milk for 72h post-treatment.'
      },
      {
        id: 'RX-102',
        medication: 'Banamine (Flunixin Meglumine)',
        dosage: '2.2 mg/kg IV',
        frequency: 'Once daily',
        durationDays: 3,
        startDate: '2026-08-22',
        endDate: '2026-08-25',
        quarantineRequired: false,
        notes: 'Anti-pyretic and anti-inflammatory to control endotoxin surge.'
      }
    ],
    clinicalNotes: [
      {
        id: 'NOTE-1',
        timestamp: '2026-08-22 09:00',
        author: 'Dr. Sarah Jenkins, DVM',
        role: 'Veterinarian',
        note: 'High priority alert received via LiveStockAI Thermal Monitor showing +2.7°C focal hot spot. Direct palpation confirmed heat and edema. IV fluid support initiated.'
      },
      {
        id: 'NOTE-2',
        timestamp: '2026-08-22 13:45',
        author: 'Marcus Vance',
        role: 'Farm Worker',
        note: 'Animal separated into isolation stall 3. 25L oral electrolyte drench administered as directed. Temp dropped slightly to 39.9°C.'
      }
    ]
  },
  {
    id: 'CASE-2026-079',
    animalId: 'LST-8902',
    animalName: 'Bella',
    tagNumber: 'US-982-412',
    species: 'dairy',
    farmName: 'Green Meadows Dairy Farm',
    openedDate: '2026-08-21 15:00',
    priority: 'high',
    status: 'in_treatment',
    chiefComplaint: 'Left rear leg lameness (Locomotion Score 3/5), reduced rumination and mild fever (39.4°C)',
    diagnosis: 'Left Tarsal Joint Synovitis / Early Interdigital Phlegmon (Foot Rot)',
    assignedVet: 'Dr. Sarah Jenkins, DVM',
    prescriptions: [
      {
        id: 'RX-201',
        medication: 'Excede (Ceftiofur Crystalline Free Acid)',
        dosage: '6.6 mg/kg SQ at base of ear',
        frequency: 'Single therapeutic dose',
        durationDays: 7,
        startDate: '2026-08-21',
        endDate: '2026-08-28',
        quarantineRequired: false,
        notes: 'Sustained-release antimicrobial coverage for deep interdigital soft tissue.'
      },
      {
        id: 'RX-202',
        medication: 'Zinc Sulfate 10% Topical Footbath',
        dosage: 'Daily walk-through immersion',
        frequency: 'Twice daily post-milking',
        durationDays: 10,
        startDate: '2026-08-21',
        endDate: '2026-08-31',
        quarantineRequired: false,
      }
    ],
    clinicalNotes: [
      {
        id: 'NOTE-3',
        timestamp: '2026-08-21 16:00',
        author: 'Dr. Sarah Jenkins, DVM',
        role: 'Veterinarian',
        note: 'AI Vision scan flagged gait reluctance and left hock area swelling. Physical claw exam revealed necrotic fissure in interdigital cleft. Cleaned and medicated.'
      }
    ]
  },
  {
    id: 'CASE-2026-072',
    animalId: 'LST-6433',
    animalName: 'Penny',
    tagNumber: 'US-440-192',
    species: 'sheep',
    farmName: 'Green Meadows Dairy Farm',
    openedDate: '2026-08-21 09:30',
    priority: 'moderate',
    status: 'under_observation',
    chiefComplaint: 'Proliferative crusting lesions around mouth and muzzle with mild anorexia',
    diagnosis: 'Contagious Pustular Dermatitis (Orf / Sore Mouth)',
    assignedVet: 'Dr. Sarah Jenkins, DVM',
    prescriptions: [
      {
        id: 'RX-301',
        medication: 'Topical Iodine & Zinc Oxide Astringent Paste',
        dosage: 'Apply liberally over lesions',
        frequency: 'Once daily',
        durationDays: 14,
        startDate: '2026-08-21',
        endDate: '2026-09-04',
        quarantineRequired: true,
        notes: 'Zoonotic warning: Field handlers must wear disposable nitrile gloves during application.'
      }
    ],
    clinicalNotes: [
      {
        id: 'NOTE-4',
        timestamp: '2026-08-21 10:15',
        author: 'Dr. Sarah Jenkins, DVM',
        role: 'Veterinarian',
        note: 'Quarantine barn Q1 designated. Feed troughs and water buckets disinfected with Virkon S.'
      }
    ]
  }
];
