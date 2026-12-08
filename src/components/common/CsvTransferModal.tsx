import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Upload,
  Database,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  FileText,
  Copy,
  Terminal,
  Activity,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  parseCSVText,
  mapCsvRowToAnimal,
  transferCsvDataToSupabase,
  generateHerdAuditCsvString,
  CsvParsedAnimalRow,
  CsvTransferProgress,
} from '../../utils/csvTransferEngine';
import { audioAlerts } from '../../utils/audioAlerts';

interface CsvTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CsvTransferModal: React.FC<CsvTransferModalProps> = ({ isOpen, onClose }) => {
  const { animals, refreshAnimals } = useLivestock();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState<'current_herd' | 'upload_file' | 'paste_csv'>('current_herd');
  const [rawCsvText, setRawCsvText] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<CsvParsedAnimalRow[]>([]);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isTransferring, setIsTransferring] = useState<boolean>(false);
  const [transferProgress, setTransferProgress] = useState<CsvTransferProgress | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const logTerminalRef = useRef<HTMLDivElement>(null);

  // Auto-scroll the log terminal when new progress logs arrive
  useEffect(() => {
    if (logTerminalRef.current) {
      logTerminalRef.current.scrollTop = logTerminalRef.current.scrollHeight;
    }
  }, [transferProgress?.logs]);

  // When modal opens or tab changes to current_herd, auto-populate with the current animals CSV
  useEffect(() => {
    if (isOpen && activeTab === 'current_herd') {
      const generatedCsv = generateHerdAuditCsvString(animals);
      setRawCsvText(generatedCsv);
      const parsed = parseCSVText(generatedCsv);
      const mapped = parsed.rows.map((r, idx) => mapCsvRowToAnimal(r, idx));
      setParsedRows(mapped);
      setSelectedFileName('LivestockAI_Current_Herd_Audit.csv');
      setTransferProgress(null);
    }
  }, [isOpen, activeTab, animals]);

  if (!isOpen) return null;

  // Handle CSV file selection
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    setIsParsing(true);
    setTransferProgress(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      setRawCsvText(text);
      try {
        const parsed = parseCSVText(text);
        const mapped = parsed.rows.map((r, idx) => mapCsvRowToAnimal(r, idx));
        setParsedRows(mapped);
        audioAlerts.playChime('success');
      } catch (err) {
        console.error('Error parsing CSV file:', err);
        audioAlerts.playChime('alert');
      } finally {
        setIsParsing(false);
      }
    };
    reader.readAsText(file);
  };

  // Handle pasted CSV parsing
  const handleParsePastedText = () => {
    if (!rawCsvText.trim()) return;
    setIsParsing(true);
    setTransferProgress(null);
    try {
      const parsed = parseCSVText(rawCsvText);
      const mapped = parsed.rows.map((r, idx) => mapCsvRowToAnimal(r, idx));
      setParsedRows(mapped);
      setSelectedFileName('Pasted_Raw_Data.csv');
      audioAlerts.playChime('success');
    } catch (err) {
      console.error('Error parsing pasted CSV:', err);
    } finally {
      setIsParsing(false);
    }
  };

  // Trigger Supabase transfer
  const handleExecuteTransfer = async () => {
    if (parsedRows.length === 0) return;

    setIsTransferring(true);
    setTransferProgress({
      total: parsedRows.length,
      current: 0,
      success: 0,
      updated: 0,
      failed: 0,
      logs: [],
      isComplete: false,
    });

    try {
      const finalProgress = await transferCsvDataToSupabase(parsedRows, (prog) => {
        setTransferProgress(prog);
      });

      if (finalProgress.success > 0 || finalProgress.updated > 0) {
        audioAlerts.playChime('success');
        // Refresh local herd from Supabase to maintain synchronization
        await refreshAnimals();
      } else {
        audioAlerts.playChime('alert');
      }
    } catch (err: any) {
      console.error('Failed transferring CSV data to Supabase:', err);
      audioAlerts.playChime('alert');
    } finally {
      setIsTransferring(false);
    }
  };

  const calculatePercent = () => {
    if (!transferProgress || transferProgress.total === 0) return 0;
    return Math.min(100, Math.round((transferProgress.current / transferProgress.total) * 100));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-plum-950/85 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#181222] border border-mauve-500/30 rounded-3xl p-5 sm:p-7 max-w-3xl w-full shadow-2xl relative max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-mauve-500/20 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-heading font-extrabold text-lg text-white">
                  {t('Transfer CSV Data to Supabase')}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{t('animals table')}</span>
                </span>
              </div>
              <p className="text-xs text-mauve-400">
                {t('Batch transfer, map, and synchronize CSV animal audit records directly into PostgreSQL')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isTransferring}
            className="p-2 rounded-xl text-mauve-400 hover:text-white hover:bg-plum-800 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex rounded-2xl bg-plum-950/70 p-1 border border-mauve-500/20 my-4 shrink-0">
          <button
            onClick={() => setActiveTab('current_herd')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'current_herd'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{t('Current Herd CSV')} ({animals.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('upload_file')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'upload_file'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>{t('Upload .CSV File')}</span>
          </button>

          <button
            onClick={() => setActiveTab('paste_csv')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'paste_csv'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            <Copy className="w-4 h-4" />
            <span>{t('Paste Raw CSV')}</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {/* TAB 1: Current Herd CSV */}
          {activeTab === 'current_herd' && (
            <div className="p-4 rounded-2xl bg-plum-950/60 border border-mauve-500/20 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <span>{t('Ready to transfer')} {animals.length} {t('herd records to Supabase')}</span>
                </div>
                <span className="text-[11px] font-mono text-mauve-400">
                  {parsedRows.length} {t('rows ready')}
                </span>
              </div>
              <p className="text-[11px] text-mauve-400 leading-relaxed">
                {t('Transfers current herd animals into the Supabase database. Uses')} <code className="text-emerald-300">tag_number</code> {t('as the unique identifier to update existing records and insert new ones.')}
              </p>
            </div>
          )}

          {/* TAB 2: Upload CSV File */}
          {activeTab === 'upload_file' && (
            <div className="space-y-3">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-mauve-500/30 hover:border-emerald-400/50 bg-plum-950/40 hover:bg-plum-950/80 rounded-2xl p-6 text-center cursor-pointer transition-all group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto mb-2.5 group-hover:scale-110 transition-transform">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="text-sm font-bold text-white group-hover:text-emerald-300">
                  {selectedFileName ? selectedFileName : t('Click to select or drag & drop CSV file')}
                </div>
                <p className="text-xs text-mauve-400 mt-1">
                  {t('Supports USDA, EU Livestock Passports, or Excel CSV exports (.csv)')}
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: Paste CSV */}
          {activeTab === 'paste_csv' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-mauve-300">
                  {t('Paste CSV text with headers:')}
                </label>
                <button
                  type="button"
                  onClick={handleParsePastedText}
                  disabled={!rawCsvText.trim()}
                  className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold hover:bg-emerald-500/30 transition-colors disabled:opacity-40"
                >
                  {t('Parse & Map Rows')}
                </button>
              </div>
              <textarea
                rows={4}
                value={rawCsvText}
                onChange={(e) => setRawCsvText(e.target.value)}
                placeholder={`${t('Ear Tag Number,Animal Name,Species,Breed,Age (Months),Current Weight (kg)')}\nTAG-1049,Daisy Bella,dairy,Holstein Friesian,28,580`}
                className="w-full bg-plum-950 border border-mauve-500/30 rounded-xl p-3 text-xs font-mono text-emerald-300 placeholder-mauve-600 focus:outline-none focus:border-emerald-400 resize-none"
              />
            </div>
          )}

          {/* Parsed Rows Preview Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('Mapped CSV Rows Preview')} ({parsedRows.length})</span>
                </span>
                <span className="text-[10px] text-mauve-400 font-mono">
                  {t('Schema:')} name, tag_number, species, breed, age, weight
                </span>
              </div>

              <div className="max-h-44 overflow-y-auto border border-mauve-500/20 rounded-2xl bg-plum-950/70">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-plum-900/90 text-[10px] uppercase font-mono text-mauve-400 border-b border-mauve-500/20">
                    <tr>
                      <th className="py-2 px-3">{t('Ear Tag')}</th>
                      <th className="py-2 px-3">{t('Animal Name')}</th>
                      <th className="py-2 px-3">{t('Species')}</th>
                      <th className="py-2 px-3">{t('Breed')}</th>
                      <th className="py-2 px-3">{t('Age')}</th>
                      <th className="py-2 px-3">{t('Weight')}</th>
                      <th className="py-2 px-3">{t('Status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mauve-500/10 font-mono">
                    {parsedRows.slice(0, 15).map((row, idx) => (
                      <tr key={idx} className="hover:bg-plum-900/40">
                        <td className="py-1.5 px-3 font-bold text-emerald-400">{row.tagNumber}</td>
                        <td className="py-1.5 px-3 text-white font-sans">{row.name}</td>
                        <td className="py-1.5 px-3 text-mauve-300 capitalize">{t(row.species)}</td>
                        <td className="py-1.5 px-3 text-mauve-400">{row.breed}</td>
                        <td className="py-1.5 px-3 text-mauve-300">{row.ageMonths} {t('mo')}</td>
                        <td className="py-1.5 px-3 text-white font-bold">{row.weightKg} {t('kg')}</td>
                        <td className="py-1.5 px-3">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              row.healthStatus === 'healthy'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : row.healthStatus === 'critical'
                                ? 'bg-red-500/20 text-red-400'
                                : 'bg-amber-500/20 text-amber-400'
                            }`}
                          >
                            {t(row.healthStatus)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedRows.length > 15 && (
                <p className="text-[10px] text-mauve-400 text-right">
                  + {parsedRows.length - 15} {t('more rows will be transferred')}
                </p>
              )}
            </div>
          )}

          {/* Progress / Live Transmission Terminal */}
          {transferProgress && (
            <div className="space-y-2.5 p-4 rounded-2xl bg-plum-950/90 border border-mauve-500/30 animate-fadeIn">
              {/* Progress bar */}
              <div className="flex items-center justify-between text-xs font-bold text-white mb-1">
                <span className="flex items-center gap-2">
                  {transferProgress.isComplete ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
                  )}
                  <span>
                    {transferProgress.isComplete
                      ? t('Transfer Complete')
                      : `${t('Transferring to Supabase')} (${transferProgress.current} / ${transferProgress.total})`}
                  </span>
                </span>
                <span className="font-mono text-emerald-400">{calculatePercent()}%</span>
              </div>

              <div className="w-full bg-plum-900 rounded-full h-2 overflow-hidden border border-mauve-500/20">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-300 ease-out"
                  style={{ width: `${calculatePercent()}%` }}
                />
              </div>

              {/* Status summary pills */}
              <div className="flex items-center gap-2 pt-1">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                  {t('Transferred:')} {transferProgress.success}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-teal-500/20 text-teal-300 text-[10px] font-bold border border-teal-500/30">
                  {t('Updated:')} {transferProgress.updated}
                </span>
                {transferProgress.failed > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-red-500/20 text-red-300 text-[10px] font-bold border border-red-500/30">
                    {t('Failed:')} {transferProgress.failed}
                  </span>
                )}
              </div>

              {/* Live Terminal Log Stream */}
              <div
                ref={logTerminalRef}
                className="max-h-36 overflow-y-auto p-2.5 rounded-xl bg-black/60 border border-mauve-500/20 font-mono text-[10px] space-y-1 text-mauve-300"
              >
                <div className="flex items-center gap-1.5 text-mauve-500 pb-1 border-b border-mauve-500/10">
                  <Terminal className="w-3 h-3" />
                  <span>{t('SUPABASE POSTGREST LIVE SYNC LOG')}</span>
                </div>
                {transferProgress.logs.map((log, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-1.5 ${
                      log.type === 'success'
                        ? 'text-emerald-400'
                        : log.type === 'error'
                        ? 'text-red-400'
                        : log.type === 'warning'
                        ? 'text-amber-300'
                        : 'text-mauve-300'
                    }`}
                  >
                    <span className="shrink-0">{log.type === 'success' ? '✓' : log.type === 'error' ? '✗' : '•'}</span>
                    <span>{log.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-mauve-500/20 mt-4 shrink-0">
          <div className="text-xs text-mauve-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>{t('Target:')} <strong className="text-white font-mono">animals</strong> {t('table')}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isTransferring}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-mauve-400 hover:text-white hover:bg-plum-900 transition-colors disabled:opacity-50"
            >
              {transferProgress?.isComplete ? t('Close') : t('Cancel')}
            </button>

            <button
              type="button"
              onClick={handleExecuteTransfer}
              disabled={isTransferring || parsedRows.length === 0}
              id="execute-csv-supabase-transfer-btn"
              className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-plum-950 font-black text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-lg shadow-emerald-500/20"
            >
              {isTransferring ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t('Transferring Data...')}</span>
                </>
              ) : (
                <>
                  <Database className="w-4 h-4" />
                  <span>{t('Transfer All to Supabase')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
