import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Activity,
  Plus,
  QrCode,
  Radio,
  Sparkles,
  Printer,
  ShieldCheck,
  Building,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import { AnimalSpecies } from '../../types/livestock';
import { audioAlerts } from '../../utils/audioAlerts';

export const HerdSetupWizard: React.FC = () => {
  const { addAnimal, navigateTo } = useLivestock();
  const { t } = useLanguage();
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Step 1 State: Farm Setup
  const [farmName, setFarmName] = useState('Green Meadows Dairy & Ranch');
  const [farmLocation, setFarmLocation] = useState('Central Valley, Zone 4');
  const [barnCount, setBarnCount] = useState(4);

  // Step 2 State: Animal Info
  const [animalForm, setAnimalForm] = useState({
    name: 'Luna',
    tagNumber: 'US-554-921',
    species: 'dairy' as AnimalSpecies,
    breed: 'Holstein Friesian',
    gender: 'female' as 'female' | 'male',
    dob: '2023-04-10',
    ageMonths: 16,
    weightKg: 490,
    idealWeightKg: 510,
    penLocation: 'Barn A - Stall 8',
    photoUrl: 'https://images.unsplash.com/photo-1546445317-29f4545e9d53?auto=format&fit=crop&w=800&q=80',
    assignedVet: 'Dr. Sarah Jenkins, DVM',
  });

  // Step 3: Final Animal Created ID
  const [createdAnimalId, setCreatedAnimalId] = useState<string | null>(null);

  const handleFinishWizard = () => {
    // Add animal to livestock store
    const newId = addAnimal({
      tagNumber: animalForm.tagNumber,
      name: animalForm.name,
      species: animalForm.species,
      breed: animalForm.breed,
      gender: animalForm.gender,
      dob: animalForm.dob,
      ageMonths: animalForm.ageMonths,
      weightKg: animalForm.weightKg,
      idealWeightKg: animalForm.idealWeightKg,
      penLocation: animalForm.penLocation,
      status: 'healthy',
      healthScore: 95,
      photoUrl: animalForm.photoUrl,
      bcsScore: 3.5,
      lastCheckup: new Date().toISOString().slice(0, 10),
      assignedVet: animalForm.assignedVet,
    });

    setCreatedAnimalId(newId);
    setCurrentStep(3);

    // Fire Confetti!
    try {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#1F5F4A', '#2E7D5B', '#9C7C8C', '#DECAD7', '#4ADE80'],
      });
    } catch (e) {}

    audioAlerts.playChime('success');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-fadeIn">
      {/* 1. Wizard Header */}
      <div className="text-center space-y-2">
        <span className="pill-badge mb-1">{t('Onboarding Wizard')}</span>
        <h1 className="font-heading font-extrabold text-3xl sm:text-4xl text-white">
          {t('Herd Setup & Activation')}
        </h1>
        <p className="text-xs sm:text-sm text-mauve-300 max-w-lg mx-auto">
          {t('Register new livestock and generate printable digital QR identity badges in 3 simple steps.')}
        </p>
      </div>

      {/* 2. Step Indicator */}
      <div className="flex items-center justify-between relative px-4">
        <div className="absolute top-1/2 left-10 right-10 -translate-y-1/2 h-0.5 bg-plum-800 -z-0" />
        {[
          { step: 1, title: t('Farm Bio') },
          { step: 2, title: t('Animal Profile') },
          { step: 3, title: t('QR Activation') },
        ].map((s) => (
          <div key={s.step} className="flex flex-col items-center gap-1.5 z-10">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                currentStep > s.step
                  ? 'bg-emerald-500 text-plum-950 shadow-glow-green'
                  : currentStep === s.step
                  ? 'bg-agri text-white ring-4 ring-emerald-500/20'
                  : 'bg-plum-900 text-mauve-400 border border-mauve-500/30'
              }`}
            >
              {currentStep > s.step ? <Check className="w-4 h-4" /> : s.step}
            </div>
            <span className="text-[11px] font-semibold text-mauve-300">{s.title}</span>
          </div>
        ))}
      </div>

      {/* 3. Wizard Card Stage */}
      <div className="glass-panel p-6 sm:p-10 rounded-3xl space-y-6">
        {/* Step 1: Farm Layout */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex items-center gap-2 pb-3 border-b border-mauve-500/20">
              <Building className="w-5 h-5 text-emerald-400" />
              <h3 className="font-heading font-bold text-xl text-white">
                {t('Step 1: Farm Bio & Pasture Infrastructure')}
              </h3>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Ranch / Farm Legal Name:')}</label>
                <input
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Geographic Region / County:')}</label>
                <input
                  type="text"
                  value={farmLocation}
                  onChange={(e) => setFarmLocation(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Number of Dedicated Barns / Enclosures:')}</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={barnCount}
                  onChange={(e) => setBarnCount(parseInt(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={() => {
                  setCurrentStep(2);
                  audioAlerts.playChime('click');
                }}
                className="btn-primary-agri text-xs py-2.5 px-6 font-bold"
              >
                <span>{t('Next: Register Animal Profile')}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Animal Bio */}
        {currentStep === 2 && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex items-center gap-2 pb-3 border-b border-mauve-500/20">
              <Activity className="w-5 h-5 text-emerald-400" />
              <h3 className="font-heading font-bold text-xl text-white">
                {t('Step 2: Animal Bio-Identity & Genetics')}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Animal Name:')}</label>
                <input
                  type="text"
                  value={animalForm.name}
                  onChange={(e) => setAnimalForm({ ...animalForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Ear Tag Number (National ID):')}</label>
                <input
                  type="text"
                  value={animalForm.tagNumber}
                  onChange={(e) => setAnimalForm({ ...animalForm, tagNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400 font-mono"
                />
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Species Type:')}</label>
                <select
                  value={animalForm.species}
                  onChange={(e) =>
                    setAnimalForm({ ...animalForm, species: e.target.value as AnimalSpecies })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400 capitalize"
                >
                  <option value="dairy">{t('Dairy Cow')}</option>
                  <option value="cattle">{t('Beef Cattle')}</option>
                  <option value="sheep">{t('Sheep')}</option>
                  <option value="goat">{t('Goat')}</option>
                </select>
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Breed:')}</label>
                <input
                  type="text"
                  value={animalForm.breed}
                  onChange={(e) => setAnimalForm({ ...animalForm, breed: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Live Weight (kg):')}</label>
                <input
                  type="number"
                  value={animalForm.weightKg}
                  onChange={(e) => setAnimalForm({ ...animalForm, weightKg: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400 font-mono"
                />
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Pen / Stall Assignment:')}</label>
                <input
                  type="text"
                  value={animalForm.penLocation}
                  onChange={(e) => setAnimalForm({ ...animalForm, penLocation: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <div className="flex justify-between pt-4">
              <button
                onClick={() => setCurrentStep(1)}
                className="btn-secondary-mauve text-xs py-2 px-4"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{t('Back')}</span>
              </button>
              <button
                onClick={handleFinishWizard}
                className="btn-primary-agri text-xs py-2.5 px-6 font-bold shadow-glow-green"
              >
                <span>{t('Activate Animal & Generate QR Tag')}</span>
                <Sparkles className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Completion & Printable Badge */}
        {currentStep === 3 && (
          <div className="text-center space-y-6 py-4 animate-fadeIn">
            <div className="w-16 h-16 rounded-full bg-emerald-500 text-plum-950 flex items-center justify-center mx-auto shadow-glow-green">
              <Check className="w-8 h-8 stroke-[3]" />
            </div>

            <div>
              <h3 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
                {animalForm.name} {t('Successfully Registered!')}
              </h3>
              <p className="text-xs text-mauve-300 mt-1 font-mono">
                {t('Assigned Unique ID:')} <strong className="text-emerald-400">{createdAnimalId}</strong> • {t('Tag:')} {animalForm.tagNumber}
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-plum-950 border border-mauve-500/30 max-w-sm mx-auto space-y-3">
              <p className="text-xs text-mauve-300 font-bold">{t('QR Code Activated')}</p>
              <div className="p-4 bg-white rounded-xl w-36 h-36 mx-auto flex items-center justify-center">
                <QrCode className="w-28 h-28 text-plum-950" />
              </div>
              <p className="text-[11px] text-mauve-400">
                {animalForm.penLocation}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => navigateTo('animal-detail', createdAnimalId || undefined)}
                className="btn-primary-agri text-xs py-2.5 px-6 font-bold"
              >
                <span>{t('View Animal Bio-Profile')}</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => navigateTo('qr-scanner')}
                className="btn-secondary-mauve text-xs py-2.5 px-6 font-semibold"
              >
                <Printer className="w-4 h-4" />
                <span>{t('Print QR Badge')}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
