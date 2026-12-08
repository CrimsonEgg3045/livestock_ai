import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, Copy, Check, QrCode as QrIcon, ShieldCheck } from 'lucide-react';
import { Animal } from '../../types/livestock';
import { useLanguage } from '../../context/LanguageContext';
import { audioAlerts } from '../../utils/audioAlerts';

interface QRCodeBadgeProps {
  animal: Animal;
}

export const QRCodeBadge: React.FC<QRCodeBadgeProps> = ({ animal }) => {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  useEffect(() => {
    if (canvasRef.current) {
      QRCode.toCanvas(
        canvasRef.current,
        animal.qrData,
        {
          width: 180,
          margin: 2,
          color: {
            dark: '#241E2C', // Deep plum dark dots
            light: '#FFFFFF', // Clean white background
          },
        },
        (error) => {
          if (error) console.error('QR generation error:', error);
        }
      );
    }
  }, [animal.qrData]);

  const handleDownloadPNG = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `LiveStockAI_QR_${animal.id}_${animal.tagNumber}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
    audioAlerts.playChime('success');
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(animal.qrData);
    setCopied(true);
    audioAlerts.playChime('click');
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrintBadge = () => {
    window.print();
  };

  return (
    <div className="glass-panel p-6 rounded-2xl space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-mauve-500/20">
        <div className="flex items-center gap-2">
          <QrIcon className="w-5 h-5 text-emerald-400" />
          <h3 className="font-heading font-bold text-base text-white">
            {t('Digital QR Identity Tag')}
          </h3>
        </div>
        <span className="pill-badge-green text-[11px]">{t('Scannable via Mobile Camera')}</span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6 justify-center">
        {/* Printable Physical Tag Card Preview */}
        <div className="p-4 rounded-2xl bg-white text-plum-950 shadow-2xl border-4 border-agri flex flex-col items-center w-full max-w-[260px] text-center select-none shrink-0">
          <div className="flex items-center gap-1.5 mb-1 text-agri font-bold text-xs">
            <ShieldCheck className="w-4 h-4" />
            <span>{t('LIVESTOCKAI SMART TAG')}</span>
          </div>

          <p className="font-mono text-[10px] text-gray-500 font-bold tracking-widest">
            {t('ID:')} {animal.id}
          </p>

          {/* QR Code Canvas */}
          <div className="p-2 bg-white rounded-xl shadow-inner border border-gray-200 my-2">
            <canvas ref={canvasRef} className="w-36 h-36 mx-auto" />
          </div>

          <p className="font-heading font-extrabold text-base text-plum-950 leading-tight">
            {animal.name}
          </p>
          <p className="text-xs text-gray-600 font-mono font-bold">
            {t('Tag:')} {animal.tagNumber}
          </p>
          <p className="text-[10px] text-gray-500 mt-1">
            {t('Breed:')} {animal.breed}
          </p>
          <div className="mt-2 pt-1 border-t border-gray-200 w-full text-[9px] text-gray-400 font-mono">
            {t('Emergency Vet: 1-800-LIVESTOCK-AI')}
          </div>
        </div>

        {/* Tag Operations & Info */}
        <div className="space-y-3 text-xs text-mauve-300 w-full sm:w-auto">
          <p className="leading-relaxed">
            {t('Attach this weather-resistant QR tag directly to the ear tag. Scanning the tag instantly pulls up the full clinical history, real-time vitals, and vaccination records.')}
          </p>

          <div className="space-y-2 pt-2">
            <button
              onClick={handleDownloadPNG}
              className="w-full btn-primary-agri text-xs py-2"
            >
              <Download className="w-4 h-4" />
              <span>{t('Download Tag Image (PNG)')}</span>
            </button>

            <button
              onClick={() => setIsPrintModalOpen(true)}
              className="w-full btn-secondary-mauve text-xs py-2"
            >
              <Printer className="w-4 h-4" />
              <span>{t('Print Badge Template')}</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-plum-800 text-mauve-300 hover:text-white border border-mauve-500/30 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-400 font-bold">{t('QR URI Copied!')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{t('Copy QR URI String')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Print Preview Modal */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-plum-900 border border-mauve-500/40 rounded-2xl p-6 max-w-md w-full text-white space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-mauve-500/20">
              <h4 className="font-heading font-bold text-base">{t('Print Badge Template')}</h4>
              <button
                onClick={() => setIsPrintModalOpen(false)}
                className="text-mauve-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-mauve-300">
              {t('Ready to print on standard high-durability vinyl or synthetic ear tag stock.')}
            </p>

            <div className="p-6 bg-white text-plum-950 rounded-2xl text-center space-y-2 border-2 border-agri">
              <p className="font-bold text-xs text-agri uppercase">{t('Green Meadows Ranch')}</p>
              <h3 className="font-heading font-extrabold text-xl">{animal.name}</h3>
              <p className="font-mono text-sm font-bold">{t('EAR TAG:')} {animal.tagNumber}</p>
              <canvas ref={canvasRef} className="w-32 h-32 mx-auto my-2" />
            </div>

            <div className="flex gap-2">
              <button
                onClick={handlePrintBadge}
                className="flex-1 btn-primary-agri text-xs py-2.5"
              >
                <Printer className="w-4 h-4" />
                <span>{t('Send to Printer')}</span>
              </button>
              <button
                onClick={() => setIsPrintModalOpen(false)}
                className="btn-secondary-mauve text-xs py-2.5"
              >
                {t('Close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
