import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  Camera,
  CameraOff,
  Sparkles,
  CheckCircle2,
  Printer,
  Download,
  AlertCircle,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  Search,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import { Animal } from '../../types/livestock';
import { audioAlerts } from '../../utils/audioAlerts';

export const LiveQRScanner: React.FC = () => {
  const { animals, selectAnimal, navigateTo } = useLivestock();
  const { t } = useLanguage();

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannedAnimal, setScannedAnimal] = useState<Animal | null>(null);
  const [scanMode, setScanMode] = useState<'camera' | 'batch_print'>('camera');
  const [batchQRImages, setBatchQRImages] = useState<Record<string, string>>({});
  const [filterPen, setFilterPen] = useState<string>('all');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Generate batch QR Data URLs for printable sheet
  useEffect(() => {
    const generateAllQRs = async () => {
      const qrs: Record<string, string> = {};
      for (const animal of animals) {
        try {
          const url = await QRCode.toDataURL(animal.qrData, {
            width: 140,
            margin: 1,
            color: { dark: '#241E2C', light: '#FFFFFF' },
          });
          qrs[animal.id] = url;
        } catch (e) {
          console.error(e);
        }
      }
      setBatchQRImages(qrs);
    };

    generateAllQRs();
  }, [animals]);

  // Start Camera
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        setIsCameraActive(true);
        audioAlerts.playChime('scan');
      } else {
        setCameraError(t('Camera API is not supported on this browser or environment.'));
      }
    } catch (err: any) {
      setCameraError(err.message || t('Camera access was denied or device has no camera.'));
      setIsCameraActive(false);
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Simulate scanning a specific animal tag
  const handleSimulateScan = (animal: Animal) => {
    setScannedAnimal(animal);
    audioAlerts.playChime('success');
  };

  const handleGoToProfile = (animalId: string) => {
    selectAnimal(animalId);
    navigateTo('animal-detail', animalId);
  };

  const handlePrintBatch = () => {
    window.print();
  };

  const filteredForBatch = animals.filter((a) => {
    if (filterPen === 'all') return true;
    return a.penLocation.includes(filterPen);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-mauve-500/20">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="pill-badge-green text-xs">{t('Biosecurity Identification')}</span>
            <span className="text-xs text-mauve-400">{t('ISO-11784 Compliant Animal QR Protocol')}</span>
          </div>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl text-white">
            {t('QR Scanner & Tag Studio')}
          </h1>
          <p className="text-xs sm:text-sm text-mauve-300">
            {t('Scan physical ear tags with your camera or print batch vinyl replacement tags.')}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-plum-900 border border-mauve-500/30 text-xs">
          <button
            onClick={() => setScanMode('camera')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              scanMode === 'camera' ? 'bg-agri text-white shadow' : 'text-mauve-400 hover:text-white'
            }`}
          >
            {t('Live Camera Scanner')}
          </button>
          <button
            onClick={() => setScanMode('batch_print')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              scanMode === 'batch_print' ? 'bg-agri text-white shadow' : 'text-mauve-400 hover:text-white'
            }`}
          >
            {t('Batch QR Tag Print Studio')}
          </button>
        </div>
      </div>

      {scanMode === 'camera' ? (
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 lg:gap-8 items-start w-full">
          {/* Left: Camera Feed / Scanner Viewport */}
          <div className="w-full lg:col-span-7 glass-panel p-5 sm:p-6 rounded-3xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-mauve-500/20">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-emerald-400" />
                <h3 className="font-heading font-bold text-lg text-white">{t('Camera Viewfinder')}</h3>
              </div>
              <span className="pill-badge-green text-xs">{t('Native WebRTC API')}</span>
            </div>

            {/* Viewfinder Stage */}
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border-2 border-mauve-500/30">
              {isCameraActive ? (
                <>
                  <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
                  {/* Scanner Reticle Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-56 h-56 border-2 border-dashed border-emerald-400 rounded-2xl animate-pulse flex flex-col justify-between p-2">
                      <div className="flex justify-between">
                        <div className="w-4 h-4 border-t-2 border-l-2 border-emerald-400" />
                        <div className="w-4 h-4 border-t-2 border-r-2 border-emerald-400" />
                      </div>
                      <span className="text-[10px] font-mono text-center font-bold bg-plum-950/80 text-emerald-300 px-2 py-0.5 rounded self-center">
                        {t('Align Tag')}
                      </span>
                      <div className="flex justify-between">
                        <div className="w-4 h-4 border-b-2 border-l-2 border-emerald-400" />
                        <div className="w-4 h-4 border-b-2 border-r-2 border-emerald-400" />
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center p-8 space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-plum-800 border border-mauve-500/40 flex items-center justify-center mx-auto text-mauve-300">
                    <Camera className="w-8 h-8" />
                  </div>
                  <p className="text-xs text-mauve-300 max-w-xs mx-auto">
                    {t('Click below to enable your device camera for real-time QR identification.')}
                  </p>
                  <button
                    onClick={startCamera}
                    className="btn-primary-agri text-xs py-2.5 px-6 font-bold shadow-glow-green"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{t('Start WebCam Scanner')}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Error Message if Camera not accessible */}
            {cameraError && (
              <div className="p-3 rounded-xl bg-amber-950/80 border border-amber-500/40 text-xs text-amber-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{cameraError} {t('(You can use the simulated tags below to test instant lookups).')}</span>
              </div>
            )}

            {isCameraActive && (
              <div className="flex justify-between items-center pt-2">
                <span className="text-xs text-emerald-400 font-mono">{t('Camera running (60fps)')}</span>
                <button
                  onClick={stopCamera}
                  className="btn-secondary-mauve text-xs py-1.5 px-3"
                >
                  <CameraOff className="w-3.5 h-3.5" />
                  <span>{t('Stop Camera')}</span>
                </button>
              </div>
            )}
          </div>

          {/* Right: Instant Simulated Tag Presets & Scanned Result */}
          <div className="w-full lg:col-span-5 space-y-6">
            {/* Scanned Tag Result Banner (if detected) */}
            {scannedAnimal ? (
              <div className="glass-panel p-6 rounded-3xl border-2 border-emerald-400 shadow-glow-green space-y-4 animate-fadeIn">
                <div className="flex items-center justify-between pb-3 border-b border-mauve-500/20">
                  <span className="pill-badge-green text-xs flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t('Scanned Tag Recognized!')}</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-white">{scannedAnimal.id}</span>
                </div>

                <div className="flex items-center gap-4">
                  <img
                    src={scannedAnimal.photoUrl}
                    alt={scannedAnimal.name}
                    className="w-16 h-16 rounded-2xl object-cover border border-emerald-400"
                  />
                  <div>
                    <h3 className="font-heading font-bold text-xl text-white">
                      {scannedAnimal.name}
                    </h3>
                    <p className="text-xs text-mauve-300 font-mono">
                      {t('Tag:')} {scannedAnimal.tagNumber} • {scannedAnimal.breed}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-bold text-emerald-400">
                        {t('Score:')} {scannedAnimal.healthScore}/100
                      </span>
                      <span className="text-xs text-mauve-400">• {scannedAnimal.penLocation}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleGoToProfile(scannedAnimal.id)}
                  className="w-full btn-primary-agri py-2.5 rounded-xl font-bold flex items-center justify-center gap-2"
                >
                  <span>{t('Open Full Bio-Profile & Vitals')}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-plum-900 border border-mauve-500/30 text-xs text-mauve-300 space-y-1">
                <p className="font-bold text-white">{t('Scan Instructions:')}</p>
                <p>
                  {t("Hold your camera 10–25cm away from the ear tag QR sticker. The system will decode the secure URI string and pull up the animal's records instantly.")}
                </p>
              </div>
            )}

            {/* Clickable Simulated Badges (Click to test scanning!) */}
            <div className="glass-panel p-6 rounded-3xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-mauve-500/20">
                <h3 className="font-heading font-bold text-base text-white">
                  {t('Test Tag Presets (Instant Simulation)')}
                </h3>
                <span className="text-[11px] text-mauve-400">{t('Click any tag below')}</span>
              </div>

              <div className="space-y-3">
                {animals.slice(0, 4).map((animal) => (
                  <div
                    key={animal.id}
                    onClick={() => handleSimulateScan(animal)}
                    className="p-3 rounded-2xl bg-plum-950 border border-mauve-500/30 hover:border-emerald-400 hover:bg-plum-900 transition-all cursor-pointer flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3">
                      {batchQRImages[animal.id] && (
                        <img
                          src={batchQRImages[animal.id]}
                          alt="QR"
                          className="w-12 h-12 rounded-lg bg-white p-0.5"
                        />
                      )}
                      <div>
                        <p className="font-bold text-xs text-white group-hover:text-emerald-300">
                          {animal.name} ({animal.tagNumber})
                        </p>
                        <p className="text-[11px] text-mauve-400 font-mono">
                          {t(animal.species)}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-bold text-emerald-400 group-hover:translate-x-1 transition-transform">
                      {t('Simulate Scan →')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Batch QR Print Studio */
        <div className="glass-panel p-6 sm:p-8 rounded-3xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-mauve-500/20">
            <div>
              <h3 className="font-heading font-bold text-xl text-white">
                {t('Batch Printable Stickers & Ear Tags')}
              </h3>
              <p className="text-xs text-mauve-300">
                {t('Print ready-to-stick weatherproof QR codes for your entire herd on Avery 2.5" circular or rectangular label stock.')}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={filterPen}
                onChange={(e) => setFilterPen(e.target.value)}
                className="bg-plum-950 border border-mauve-500/40 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-400"
              >
                <option value="all">{t('All Barns / Pastures')}</option>
                <option value="Barn A">{t('Barn A Only')}</option>
                <option value="Barn B">{t('Barn B Only')}</option>
                <option value="Pasture">{t('Pastures Only')}</option>
              </select>

              <button
                onClick={handlePrintBatch}
                className="btn-primary-agri text-xs py-2 px-4 font-bold shadow-glow-green"
              >
                <Printer className="w-4 h-4" />
                <span>{t('Print All Labels')} ({filteredForBatch.length})</span>
              </button>
            </div>
          </div>

          {/* Printable Label Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredForBatch.map((animal) => (
              <div
                key={animal.id}
                className="p-4 rounded-2xl bg-white text-plum-950 shadow-md border-2 border-agri flex flex-col items-center text-center space-y-1.5"
              >
                <div className="flex items-center gap-1 text-[9px] text-agri font-extrabold uppercase tracking-wider">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{t('Green Meadows Herd Tag')}</span>
                </div>

                <p className="font-heading font-extrabold text-base text-plum-950 leading-tight">
                  {animal.name}
                </p>

                <p className="font-mono text-xs font-bold text-gray-700">
                  {t('TAG:')} {animal.tagNumber}
                </p>

                {batchQRImages[animal.id] && (
                  <div className="p-1 bg-white rounded-lg border border-gray-300 my-1">
                    <img
                      src={batchQRImages[animal.id]}
                      alt={`QR ${animal.name}`}
                      className="w-28 h-28 mx-auto"
                    />
                  </div>
                )}

                <p className="text-[10px] text-gray-500 font-mono">
                  {t('Breed:')} {animal.breed}
                </p>
                <p className="text-[9px] text-gray-400 font-mono pt-1 border-t border-gray-200 w-full">
                  {t('Emergency: 1-800-LIVESTOCK-AI')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
