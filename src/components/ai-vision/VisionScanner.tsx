import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Upload,
  Camera,
  Play,
  CheckCircle,
  AlertTriangle,
  FileCheck,
  Stethoscope,
  Info,
  Layers,
  Activity,
  Maximize2,
  RefreshCw,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import { DetectedAnomaly } from '../../types/livestock';
import { audioAlerts } from '../../utils/audioAlerts';
import { supabase } from '../../lib/supabase';

interface SamplePreset {
  id: string;
  name: string;
  species: string;
  targetAnimalId: string;
  imageUrl: string;
  bcsScore: number;
  overallScore: number;
  lamenessRisk: 'low' | 'moderate' | 'high';
  anomalies: DetectedAnomaly[];
  recommendations: string[];
}

const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'PRESET-1',
    name: 'Holstein Dairy Cow - Left Hock Joint Swelling & Lameness',
    species: 'Dairy Cattle',
    targetAnimalId: 'LST-8902',
    imageUrl: 'https://images.unsplash.com/photo-1546445317-29f4545e9d53?auto=format&fit=crop&w=1000&q=80',
    bcsScore: 3.25,
    overallScore: 68,
    lamenessRisk: 'moderate',
    anomalies: [
      {
        id: 'ANO-1',
        label: 'Left Hock Swelling & Locomotion Asymmetry',
        confidence: 0.93,
        severity: 'moderate',
        bbox: [52, 65, 24, 25],
        description: 'Tarsal joint circumference enlarged by approx. 18% with weight-shift hesitation.',
      },
      {
        id: 'ANO-2',
        label: 'Depressed Left Paralumber Fossa (Rumen Fill)',
        confidence: 0.86,
        severity: 'mild',
        bbox: [32, 42, 22, 24],
        description: 'Reduced abdominal fill score indicating ~15% drop in roughage intake.',
      },
    ],
    recommendations: [
      'Perform hoof claw trimming and palpate interdigital space for necrotic pododermatitis (foot rot)',
      'Administer NSAID anti-inflammatory (Banamine / Flunixin Meglumine)',
      'Provide soft straw bedding in convalescent recovery pen for 48h',
    ],
  },
  {
    id: 'PRESET-2',
    name: 'Black Angus Bull - Prime Muscular Frame & BCS 6.0',
    species: 'Beef Cattle',
    targetAnimalId: 'LST-1044',
    imageUrl: 'https://images.unsplash.com/photo-1570042225831-d98fa7577f1e?auto=format&fit=crop&w=1000&q=80',
    bcsScore: 6.0,
    overallScore: 96,
    lamenessRisk: 'low',
    anomalies: [
      {
        id: 'ANO-3',
        label: 'Symmetric Locomotion & Spinal Alignment',
        confidence: 0.98,
        severity: 'mild',
        bbox: [20, 25, 60, 55],
        description: 'Optimal muscling over ribcage, brisket, and hindquarters. No gait abnormalities.',
      },
    ],
    recommendations: [
      'Maintain current total mixed ration (TMR) nutritional plane',
      'Schedule routine biometric growth weighing in 30 days',
    ],
  },
  {
    id: 'PRESET-3',
    name: 'Jersey Cow - Acute Mammary Edema & Severe Dehydration',
    species: 'Dairy Cattle',
    targetAnimalId: 'LST-3291',
    imageUrl: '/assets/jersey-cow-field.webp',
    bcsScore: 2.75,
    overallScore: 48,
    lamenessRisk: 'moderate',
    anomalies: [
      {
        id: 'ANO-4',
        label: 'Rear-Right Udder Mammary Swelling (Clinical Mastitis)',
        confidence: 0.96,
        severity: 'severe',
        bbox: [46, 60, 30, 30],
        description: 'Severe acute inflammatory quadrant with visible vascular congestion and teat firmness.',
      },
      {
        id: 'ANO-5',
        label: 'Orbital Sinking / Dehydration Enophthalmos',
        confidence: 0.89,
        severity: 'moderate',
        bbox: [16, 20, 18, 20],
        description: 'Eye socket depression > 3mm consistent with systemic fluid deficit.',
      },
    ],
    recommendations: [
      'Immediate sterile intramammary antibiotic infusion (Ceftiofur) and milk segregation',
      'IV fluid resuscitation: 7.2% hypertonic saline followed by fresh oral water electrolyte drench',
      'Immediate triage case escalation to Dr. Jenkins',
    ],
  },
  {
    id: 'PRESET-4',
    name: 'Boer Goat - Ocular Discharge & Labored Breathing',
    species: 'Caprine',
    targetAnimalId: 'LST-7714',
    imageUrl: 'https://images.unsplash.com/photo-1524024973431-2ad916746881?auto=format&fit=crop&w=1000&q=80',
    bcsScore: 3.0,
    overallScore: 74,
    lamenessRisk: 'low',
    anomalies: [
      {
        id: 'ANO-6',
        label: 'Bilateral Serous Ocular / Nasal Discharge',
        confidence: 0.88,
        severity: 'moderate',
        bbox: [24, 28, 26, 26],
        description: 'Early signs of upper respiratory congestion or contagious caprine pleuropneumonia.',
      },
    ],
    recommendations: [
      'Auscultate lung fields for rales or wheezing',
      'Isolate from flock to prevent airborne transmission in Barn C',
      'Check rectal temperature every 6 hours',
    ],
  },
];

export const VisionScanner: React.FC = () => {
  const { animals, addAIScanResult, navigateTo, selectAnimal, addVetCase } = useLivestock();
  const { t } = useLanguage();

  const [selectedPreset, setSelectedPreset] = useState<SamplePreset>(SAMPLE_PRESETS[2]);
  const [targetAnimalId, setTargetAnimalId] = useState<string>(SAMPLE_PRESETS[2].targetAnimalId);
  const [isScanning, setIsScanning] = useState(false);
  const [scanCompleted, setScanCompleted] = useState(false);
  const [hoveredAnomaly, setHoveredAnomaly] = useState<DetectedAnomaly | null>(null);
  const [customImage, setCustomImage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectPreset = (preset: SamplePreset) => {
    setSelectedPreset(preset);
    setTargetAnimalId(preset.targetAnimalId);
    setCustomImage(null);
    setScanCompleted(false);
    audioAlerts.playChime('click');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCustomImage(event.target?.result as string);
        setScanCompleted(false);
        audioAlerts.playChime('scan');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTriggerScan = async () => {
    setIsScanning(true);
    setScanCompleted(false);
    audioAlerts.playChime('scan');

    if (customImage) {
      try {
        const base64Data = customImage.split(',')[1];
        const mimeType = customImage.split(';')[0].split(':')[1];
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) {
          throw new Error(t('Sign in before analyzing an image.'));
        }

        const response = await fetch('/api/analyze-livestock-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            imageData: base64Data,
            mimeType,
          })
        });

        const result = await response.json();
        if (!response.ok || result.error) {
          throw new Error(
            typeof result.error === 'string'
              ? t(result.error)
              : result.error?.message ? t(result.error.message) : t('Image analysis failed.'),
          );
        }

        const parsed = result.data;

        addAIScanResult(targetAnimalId, {
          animalId: targetAnimalId,
          imageUrl: customImage,
          bcsScore: parsed.bcsScore || 3.0,
          overallHealthScore: parsed.overallScore || 80,
          lamenessRisk: parsed.lamenessRisk || 'low',
          detectedAnomalies: parsed.anomalies || [],
          recommendations: parsed.recommendations || [],
          vetActionRequired: (parsed.overallScore || 80) < 75,
        });

        setIsScanning(false);
        setScanCompleted(true);
      } catch (err) {
        console.error('Image analysis error:', err);
        alert(t('Image analysis is unavailable. Falling back to demo mode.'));
        runPresetSimulation();
      }
    } else {
      runPresetSimulation();
    }
  };

  const runPresetSimulation = () => {
    setTimeout(() => {
      setIsScanning(false);
      setScanCompleted(true);

      // Auto commit scan to context
      addAIScanResult(targetAnimalId, {
        animalId: targetAnimalId,
        imageUrl: customImage || selectedPreset.imageUrl,
        bcsScore: selectedPreset.bcsScore,
        overallHealthScore: selectedPreset.overallScore,
        lamenessRisk: selectedPreset.lamenessRisk,
        detectedAnomalies: selectedPreset.anomalies,
        recommendations: selectedPreset.recommendations,
        vetActionRequired: selectedPreset.overallScore < 75,
      });
    }, 2200);
  };

  const handleEscalateToVet = () => {
    const targetAnimal = animals.find((a) => a.id === targetAnimalId) || animals[0];
    addVetCase({
      animalId: targetAnimal.id,
      animalName: targetAnimal.name,
      tagNumber: targetAnimal.tagNumber,
      species: targetAnimal.species,
      farmName: 'Green Meadows Dairy Farm',
      priority: selectedPreset.overallScore < 60 ? 'critical' : 'high',
      status: 'open',
      chiefComplaint: t('AI Vision flagged: {{items}}', { items: selectedPreset.anomalies.map((a) => t(a.label)).join(', ') }),
      diagnosis: t('Suspected {{name}} (AI Confidence: 92%)', { name: t(selectedPreset.name) }),
      assignedVet: targetAnimal.assignedVet || 'Dr. Sarah Jenkins, DVM',
      prescriptions: [],
      clinicalNotes: [
        {
          id: `NOTE-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16),
          author: 'LiveStockAI Vision System',
          role: 'AI Computer Vision',
          note: t('Computer vision scan detected {{count}} anomaly regions. Recommended prompt clinical exam.', { count: selectedPreset.anomalies.length }),
        },
      ],
    });

    selectAnimal(targetAnimal.id);
    navigateTo('vet-portal');
  };

  const currentImage = customImage || selectedPreset.imageUrl;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* 1. Header */}
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-mauve-500/10">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 shadow-[0_0_15px_rgba(52,211,153,0.1)]">
            <span className="text-xs font-bold text-emerald-400 tracking-wider uppercase">{t('Computer Vision Engine v2.4')}</span>
            <span className="text-mauve-500/50">|</span>
            <span className="text-[10px] font-semibold text-mauve-300 font-mono">{t('YOLOv8 + ResNet Biometric')}</span>
          </div>
          <h1 className="font-heading font-black text-4xl sm:text-5xl text-white tracking-tight">
            {t('AI Health & Gait')} <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-emerald-200">{t('Analysis')}</span>
          </h1>
          <p className="text-sm text-mauve-400 max-w-xl leading-relaxed">
            {t('Upload a photo or live video frame to assess Body Condition Score (BCS 1–9), detect joint swelling, lesions, and gait asymmetry.')}
          </p>
        </div>

        {/* Target Animal Selector */}
        <div className="flex items-center gap-3 bg-plum-900/50 p-2 rounded-2xl border border-mauve-500/20 backdrop-blur-sm shadow-sm">
          <label className="text-xs text-mauve-300 font-bold uppercase tracking-widest pl-2">{t('Assign:')}</label>
          <select
            value={targetAnimalId}
            onChange={(e) => setTargetAnimalId(e.target.value)}
            className="bg-plum-950 border border-mauve-500/30 text-white rounded-xl px-4 py-2.5 text-xs font-bold tracking-wide focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 cursor-pointer appearance-none min-w-[220px]"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2334d399'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 12px center',
              backgroundSize: '16px',
            }}
          >
            {animals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.tagNumber})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. Sample Case Presets Bar (Instant Click-to-Test) */}
      <div className="space-y-4">
        <p className="text-xs font-bold text-mauve-400 uppercase tracking-widest flex items-center gap-2">
          <Layers className="w-4 h-4 text-emerald-400" />
          {t('Click a Clinical Sample Case or Upload Your Own Photo')}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => handleSelectPreset(preset)}
              className={`p-3 rounded-2xl text-left border transition-all flex items-center gap-3 backdrop-blur-md group ${
                selectedPreset.id === preset.id && !customImage
                  ? 'bg-gradient-to-br from-emerald-900/30 to-plum-900/80 border-emerald-500/50 shadow-[0_0_20px_rgba(52,211,153,0.15)]'
                  : 'bg-plum-900/40 border-mauve-500/20 hover:border-emerald-500/30 hover:bg-plum-900/60'
              }`}
            >
              <img
                src={preset.imageUrl}
                alt={t(preset.name)}
                className="w-12 h-12 rounded-xl object-cover border border-mauve-500/30 shadow-md group-hover:scale-105 transition-transform"
              />
              <div className="overflow-hidden flex-1">
                <p className="font-bold text-xs text-white truncate group-hover:text-emerald-300 transition-colors">{t(preset.name)}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-mauve-400 bg-plum-950 px-1.5 py-0.5 rounded border border-mauve-500/20">
                    {t('BCS')} {preset.bcsScore}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border ${
                      preset.overallScore >= 80 
                        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' 
                        : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                    }`}
                  >
                    {preset.overallScore}/100
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 3. Main Scanning Workbench (Canvas & Image Frame) */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 lg:gap-8 w-full">
        {/* Left: Interactive Media Stage */}
        <div className="w-full lg:col-span-7 space-y-4">
          <div className="relative rounded-3xl overflow-hidden bg-plum-950 border-2 border-mauve-500/30 shadow-2xl aspect-[4/3] flex items-center justify-center group">
            <img
              src={currentImage}
              alt={t('Livestock Subject for Vision Analysis')}
              className="w-full h-full object-cover select-none"
            />

            {/* Scanning Laser Animation Overlay */}
            {isScanning && (
              <div className="absolute inset-0 bg-agri/15 pointer-events-none">
                <div className="w-full h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-glow-green animate-scan-line" />
                <div className="absolute top-4 left-4 p-2 rounded-lg bg-plum-950/90 text-emerald-400 font-mono text-xs font-bold border border-emerald-500/40 flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>{t('Extracting Biometric Landmarks & Neural Masks...')}</span>
                </div>
              </div>
            )}

            {/* Neural Bounding Boxes (Visible after scan or for presets) */}
            {(scanCompleted || !isScanning) &&
              selectedPreset.anomalies.map((ano) => (
                <div
                  key={ano.id}
                  onMouseEnter={() => setHoveredAnomaly(ano)}
                  onMouseLeave={() => setHoveredAnomaly(null)}
                  style={{
                    left: `${ano.bbox[0]}%`,
                    top: `${ano.bbox[1]}%`,
                    width: `${ano.bbox[2]}%`,
                    height: `${ano.bbox[3]}%`,
                  }}
                  className={`absolute rounded-xl border-2 transition-all cursor-pointer flex items-start justify-start p-1.5 ${
                    ano.severity === 'severe'
                      ? 'border-coral-fever bg-coral-fever/20 shadow-glow-red'
                      : ano.severity === 'moderate'
                      ? 'border-amber-400 bg-amber-400/20'
                      : 'border-emerald-400 bg-emerald-400/20'
                  } ${hoveredAnomaly?.id === ano.id ? 'scale-105 z-20 ring-4 ring-white/50' : 'z-10'}`}
                >
                  <span
                    className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shadow ${
                      ano.severity === 'severe'
                        ? 'bg-coral-fever text-white'
                        : ano.severity === 'moderate'
                        ? 'bg-amber-500 text-plum-950'
                        : 'bg-emerald-500 text-plum-950'
                    }`}
                  >
                    {t(ano.label)} ({Math.round(ano.confidence * 100)}%)
                  </span>
                </div>
              ))}

            {/* Hover Tooltip Box */}
            {hoveredAnomaly && (
              <div className="absolute bottom-4 left-4 right-4 p-3.5 rounded-xl bg-plum-900/95 border border-mauve-400 backdrop-blur-md z-30 text-xs shadow-2xl animate-fadeIn">
                <div className="flex items-center justify-between font-bold text-white mb-1">
                  <span>{t(hoveredAnomaly.label)}</span>
                  <span className="font-mono text-emerald-400">
                    {t('Confidence:')} {Math.round(hoveredAnomaly.confidence * 100)}%
                  </span>
                </div>
                <p className="text-mauve-300">{t(hoveredAnomaly.description)}</p>
              </div>
            )}
          </div>

          {/* Upload & Action Triggers */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-3xl bg-gradient-to-r from-plum-900/60 to-plum-950/60 border border-mauve-500/10 backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 bg-plum-800/80 hover:bg-plum-800 text-mauve-200 border border-mauve-500/20 hover:border-mauve-500/40 py-2.5 px-4 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                <Upload className="w-4 h-4 text-emerald-400" />
                <span>{t('Upload Custom Photo')}</span>
              </button>

              <button
                onClick={() => {
                  fileInputRef.current?.click();
                }}
                className="flex items-center gap-2 bg-plum-800/80 hover:bg-plum-800 text-mauve-200 border border-mauve-500/20 hover:border-mauve-500/40 py-2.5 px-4 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                <Camera className="w-4 h-4 text-emerald-400" />
                <span>{t('Camera Snap')}</span>
              </button>
            </div>

            <button
              onClick={handleTriggerScan}
              disabled={isScanning}
              className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-plum-950 py-3 px-6 rounded-xl text-sm font-black uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(52,211,153,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>{t('Processing Inference...')}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>{t('Run AI Vision Inference')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Real-time Diagnostic Report Card */}
        <div className="w-full lg:col-span-5 space-y-6 relative">
          <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-emerald-950/20 to-plum-950 border border-emerald-500/20 backdrop-blur-2xl shadow-[0_0_40px_rgba(52,211,153,0.1)] relative overflow-hidden flex flex-col h-full">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 blur-[80px] pointer-events-none" />
            
            <div className="flex items-center justify-between pb-6 border-b border-emerald-500/10 mb-6 relative z-10">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-2">
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest">{t('Automated Diagnostic Output')}</span>
                </div>
                <h3 className="font-heading font-black text-2xl text-white tracking-tight">
                  {t('Vision Health Assessment')}
                </h3>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-bold text-mauve-500 uppercase tracking-widest mb-1">{t('Latency')}</span>
                <span className="font-mono text-sm text-emerald-400 font-bold bg-plum-900/50 px-3 py-1 rounded-lg border border-emerald-500/20 shadow-inner">
                  180ms
                </span>
              </div>
            </div>

            {/* Top Score Dials */}
            <div className="grid grid-cols-2 gap-4 mb-8 relative z-10">
              {/* BCS Score */}
              <div className="p-5 rounded-3xl bg-plum-900/40 border border-mauve-500/10 backdrop-blur-md flex flex-col items-center justify-center text-center shadow-sm">
                <span className="text-[10px] font-bold text-mauve-400 uppercase tracking-widest mb-2">
                  {t('Body Condition Score (BCS)')}
                </span>
                <p className="font-heading font-black text-4xl text-emerald-300 mb-1">
                  {selectedPreset.bcsScore}
                  <span className="text-sm text-emerald-500/50 font-bold uppercase tracking-widest ml-1">/ 9.0</span>
                </p>
                <span className="inline-flex items-center text-[10px] font-bold text-emerald-200 bg-emerald-500/20 px-2 py-0.5 rounded-md border border-emerald-500/20">
                  {selectedPreset.bcsScore >= 5.5
                    ? t('Optimal Muscling')
                    : selectedPreset.bcsScore >= 3.0
                    ? t('Moderate / Lactation Frame')
                    : t('Under-conditioned / Thin')}
                </span>
              </div>

              {/* Overall Health Score */}
              <div className="p-5 rounded-3xl bg-plum-900/40 border border-mauve-500/10 backdrop-blur-md flex flex-col items-center justify-center text-center shadow-sm">
                <span className="text-[10px] font-bold text-mauve-400 uppercase tracking-widest mb-2">
                  {t('Overall Health Score')}
                </span>
                <p
                  className={`font-heading font-black text-4xl mb-1 ${
                    selectedPreset.overallScore >= 80
                      ? 'text-emerald-400'
                      : selectedPreset.overallScore >= 60
                      ? 'text-amber-400'
                      : 'text-rose-400'
                  }`}
                >
                  {selectedPreset.overallScore}
                  <span className="text-sm text-emerald-500/50 font-bold uppercase tracking-widest ml-1">/ 100</span>
                </p>
                <p className="text-[10px] text-mauve-300 font-medium">
                  {t('Locomotion Risk:')} <strong className={`uppercase ${
                    selectedPreset.lamenessRisk === 'high' ? 'text-rose-400' : selectedPreset.lamenessRisk === 'moderate' ? 'text-amber-400' : 'text-emerald-400'
                  }`}>{t(selectedPreset.lamenessRisk)}</strong>
                </p>
              </div>
            </div>

            {/* Detected Anomalies List */}
            <div className="space-y-4 mb-8 relative z-10">
              <p className="text-[11px] font-bold text-mauve-400 uppercase tracking-widest flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-emerald-400 opacity-70" />
                {t('Detected Anatomical Findings')} ({selectedPreset.anomalies.length})
              </p>
              <div className="space-y-3">
                {selectedPreset.anomalies.map((ano) => (
                  <div
                    key={ano.id}
                    className="p-4 rounded-2xl bg-plum-900/50 border border-mauve-500/10 flex flex-col gap-2 relative overflow-hidden"
                  >
                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                      ano.severity === 'severe' ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.8)]' 
                      : ano.severity === 'moderate' ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]' 
                      : 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]'
                    }`} />
                    <div className="flex items-center justify-between pl-2">
                      <span className="font-bold text-sm text-white">{t(ano.label)}</span>
                      <span className="font-mono text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        {Math.round(ano.confidence * 100)}% {t('Conf')}
                      </span>
                    </div>
                    <p className="text-mauve-300 text-xs leading-relaxed pl-2 opacity-90">{t(ano.description)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommendations */}
            <div className="space-y-4 mb-8 relative z-10 flex-grow">
              <p className="text-[11px] font-bold text-mauve-400 uppercase tracking-widest flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-400 opacity-70" />
                {t('Veterinary Action Protocol')}
              </p>
              <ul className="space-y-2.5">
                {selectedPreset.recommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/10 text-sm font-medium text-emerald-100/90 shadow-sm">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5 drop-shadow-[0_0_5px_rgba(52,211,153,0.5)]" />
                    <span className="leading-relaxed">{t(rec)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="pt-6 border-t border-emerald-500/10 flex flex-col gap-3 relative z-10 mt-auto">
              <button
                onClick={handleEscalateToVet}
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-plum-950 py-3.5 px-6 rounded-xl text-sm font-black uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(52,211,153,0.2)]"
              >
                <Stethoscope className="w-4 h-4" />
                <span>{t('Create Clinical Case & Notify Vet')}</span>
              </button>

              <button
                onClick={() => {
                  selectAnimal(targetAnimalId);
                  navigateTo('animal-detail', targetAnimalId);
                }}
                className="w-full flex items-center justify-center gap-2 bg-plum-800/80 hover:bg-plum-800 text-emerald-400 border border-emerald-500/20 hover:border-emerald-500/40 py-3 px-6 rounded-xl text-xs font-bold transition-all"
              >
                <Maximize2 className="w-4 h-4" />
                <span>{t('View Full Animal Profile')} ({targetAnimalId})</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
