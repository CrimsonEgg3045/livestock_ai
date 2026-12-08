import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Search,
  Plus,
  Sparkles,
  Flame,
  Stethoscope,
  FileSpreadsheet,
  Download,
  ChevronDown,
  Database,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { useLivestock } from '../../context/LivestockContext';
import { useLanguage } from '../../context/LanguageContext';
import { HealthRecord } from '../../types/livestock';
import { generateAnimalPassportPDF } from '../../utils/pdfExport';
import { audioAlerts } from '../../utils/audioAlerts';
import { exportAllAnimalsToCSV, exportComprehensiveBiosecurityAuditCSV } from '../../utils/csvAuditExport';
import { CsvTransferModal } from '../common/CsvTransferModal';

export const HealthRecordsTable: React.FC = () => {
  const { records, animals, addHealthRecord, vetCases } = useLivestock();
  const { t } = useLanguage();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isCsvTransferModalOpen, setIsCsvTransferModalOpen] = useState(false);
  const exportDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // New Record Form State
  const [formData, setFormData] = useState({
    animalId: animals[0]?.id || '',
    category: 'vaccination' as HealthRecord['category'],
    title: '',
    description: '',
    veterinarian: 'Dr. Sarah Jenkins, DVM',
  });

  const filteredRecords = records.filter((r) => {
    const matchesSearch =
      r.animalName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.animalId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.tagNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === 'all' || r.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // 1. Export All Animal Data Master CSV Audit Log
  const handleExportAllAnimalsCSV = () => {
    exportAllAnimalsToCSV(animals);
    setIsExportMenuOpen(false);
    audioAlerts.playChime('success');
  };

  // 2. Export Full Combined Biosecurity Audit Trail (Animals + Records + Vet Cases)
  const handleExportFullBiosecurityAuditCSV = () => {
    exportComprehensiveBiosecurityAuditCSV(animals, records, vetCases);
    setIsExportMenuOpen(false);
    audioAlerts.playChime('success');
  };

  // 3. Export Health Records Only
  const handleExportHealthRecordsCSV = () => {
    const headers = [
      'Record ID',
      'Date',
      'Animal ID',
      'Animal Name',
      'Tag #',
      'Category',
      'Title',
      'Description',
      'Veterinarian / System',
      'Status',
    ];
    const rows = filteredRecords.map((r) => [
      r.id,
      r.date,
      r.animalId,
      r.animalName,
      r.tagNumber,
      r.category,
      `"${r.title.replace(/"/g, '""')}"`,
      `"${r.description.replace(/"/g, '""')}"`,
      `"${r.veterinarian}"`,
      r.status,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `LiveStockAI_Health_Records_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setIsExportMenuOpen(false);
    audioAlerts.playChime('success');
  };

  const handleCreateRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const animal = animals.find((a) => a.id === formData.animalId) || animals[0];

    addHealthRecord({
      animalId: animal.id,
      animalName: animal.name,
      tagNumber: animal.tagNumber,
      date: new Date().toISOString().slice(0, 10),
      category: formData.category,
      title: formData.title,
      description: formData.description,
      veterinarian: formData.veterinarian,
      status: 'completed',
    });

    setIsAddModalOpen(false);
    setFormData({
      animalId: animals[0]?.id || '',
      category: 'vaccination',
      title: '',
      description: '',
      veterinarian: 'Dr. Sarah Jenkins, DVM',
    });
    audioAlerts.playChime('success');
  };

  const handleGeneratePassportForAnimal = async (animalId: string) => {
    const animal = animals.find((a) => a.id === animalId);
    if (animal) {
      await generateAnimalPassportPDF(animal, records, vetCases);
      audioAlerts.playChime('success');
    }
  };

  const getCategoryIcon = (category: HealthRecord['category']) => {
    switch (category) {
      case 'ai_diagnosis':
        return <Sparkles className="w-3.5 h-3.5 text-emerald-400" />;
      case 'vet_treatment':
        return <Stethoscope className="w-3.5 h-3.5 text-rose-400" />;
      default:
        return <FileText className="w-3.5 h-3.5 text-mauve-300" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10 animate-fadeIn">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-emerald-500/10">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 shadow-[0_0_15px_rgba(52,211,153,0.1)]">
            <span className="text-[11px] font-bold text-emerald-400 tracking-widest uppercase">{t('Biosecurity & Traceability Audit Trail')}</span>
            <span className="text-emerald-500/50">|</span>
            <span className="text-[10px] font-semibold text-emerald-300/70 font-mono">{t('Exportable for USDA / EU Livestock Passports')}</span>
          </div>
          <h1 className="font-heading font-black text-4xl sm:text-5xl text-white tracking-tight flex items-center gap-4">
            <FileText className="w-10 h-10 text-emerald-400" />
            {t('Centralized')} <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">{t('Health Records')}</span>
          </h1>
          <p className="text-sm text-mauve-400 max-w-3xl leading-relaxed">
            {t('Searchable repository of veterinary interventions, vaccination logs, and AI scans.')}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-4">
          <div className="relative" ref={exportDropdownRef}>
            <button
              onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
              id="export-csv-audit-log-btn"
              className="flex items-center gap-2 bg-plum-900/50 hover:bg-plum-800 text-mauve-300 hover:text-white py-3 px-5 rounded-xl text-[11px] font-black uppercase tracking-widest border border-mauve-500/20 transition-all shadow-sm group"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
              <span>{t('Export CSV Audit Log')}</span>
              <ChevronDown className={`w-3.5 h-3.5 text-mauve-400 transition-transform duration-200 ${isExportMenuOpen ? 'rotate-180 text-emerald-400' : ''}`} />
            </button>

            {/* Export Options Dropdown */}
            {isExportMenuOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-[#181222] border border-mauve-500/30 rounded-2xl p-2 shadow-2xl z-40 animate-fadeIn backdrop-blur-xl">
                <div className="px-3 py-2 border-b border-mauve-500/10 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                    {t('Biosecurity CSV Export')}
                  </span>
                  <p className="text-[11px] text-mauve-400">{t('Select dataset format for compliance audit')}</p>
                </div>

                <button
                  onClick={handleExportAllAnimalsCSV}
                  id="export-all-animals-csv-btn"
                  className="w-full text-left p-2.5 rounded-xl hover:bg-plum-900/80 flex items-start gap-3 transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5 group-hover:bg-emerald-500 group-hover:text-plum-950 transition-colors">
                    <Database className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-emerald-300 flex items-center gap-1.5">
                      <span>{t('All Animals Master Audit Data')}</span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/20 text-emerald-300 font-mono">
                        {animals.length} {t('Animals')}
                      </span>
                    </div>
                    <p className="text-[10px] text-mauve-400 mt-0.5">
                      {t('Full profiles, biometrics, vitals, BCS, locations & alert logs.')}
                    </p>
                  </div>
                </button>

                <button
                  onClick={handleExportFullBiosecurityAuditCSV}
                  id="export-full-biosecurity-audit-csv-btn"
                  className="w-full text-left p-2.5 rounded-xl hover:bg-plum-900/80 flex items-start gap-3 transition-colors group mt-1"
                >
                  <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 shrink-0 mt-0.5 group-hover:bg-teal-400 group-hover:text-plum-950 transition-colors">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-teal-300 flex items-center gap-1.5">
                      <span>{t('Full Biosecurity & Medical Bundle')}</span>
                    </div>
                    <p className="text-[10px] text-mauve-400 mt-0.5">
                      {t('Unified bundle: All animals + all vaccine records + clinical cases & Rx details.')}
                    </p>
                  </div>
                </button>

                <button
                  onClick={handleExportHealthRecordsCSV}
                  id="export-filtered-health-records-csv-btn"
                  className="w-full text-left p-2.5 rounded-xl hover:bg-plum-900/80 flex items-start gap-3 transition-colors group mt-1"
                >
                  <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 shrink-0 mt-0.5 group-hover:bg-sky-400 group-hover:text-plum-950 transition-colors">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-sky-300 flex items-center gap-1.5">
                      <span>{t('Filtered Health Logs Only')}</span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] bg-sky-500/20 text-sky-300 font-mono">
                        {filteredRecords.length} {t('Logs')}
                      </span>
                    </div>
                    <p className="text-[10px] text-mauve-400 mt-0.5">
                      {t('Export currently filtered table rows (vaccines, AI scans, treatments).')}
                    </p>
                  </div>
                </button>

                <div className="my-1 border-t border-mauve-500/10 pt-1">
                  <button
                    onClick={() => {
                      setIsExportMenuOpen(false);
                      setIsCsvTransferModalOpen(true);
                    }}
                    id="export-menu-transfer-to-supabase-btn"
                    className="w-full text-left p-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 flex items-start gap-3 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5 group-hover:scale-110 transition-transform">
                      <UploadCloud className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                        <span>{t('Transfer CSV to Supabase')}</span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/30 text-emerald-200 font-mono">
                          {t('Live DB')}
                        </span>
                      </div>
                      <p className="text-[10px] text-mauve-400 mt-0.5">
                        {t('Transfer herd CSV dataset or upload custom CSV directly to database.')}
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => setIsCsvTransferModalOpen(true)}
            id="health-records-transfer-csv-btn"
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500/30 hover:to-teal-500/30 text-emerald-300 border border-emerald-500/40 py-3 px-4 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all shadow-sm group"
          >
            <Database className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
            <span>{t('Transfer CSV to Supabase')}</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-plum-950 py-3 px-6 rounded-xl text-sm font-black uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(52,211,153,0.3)]"
          >
            <Plus className="w-5 h-5" />
            <span>{t('Log Health Record')}</span>
          </button>
        </div>
      </div>

      {/* 2. Filter & Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-[#16111D] p-2 rounded-2xl border border-white/5 shadow-inner">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-mauve-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('Search by animal name, tag number, diagnostic title or diagnosis...')}
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-plum-950/50 border border-mauve-500/20 text-white placeholder-mauve-500 text-sm focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition-all shadow-inner"
          />
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-plum-950/80 border border-mauve-500/10 text-xs">
          {[
            { id: 'all', label: t('All Records') },
            { id: 'vaccination', label: t('Vaccines') },
            { id: 'ai_diagnosis', label: t('AI Scans') },
            { id: 'vet_treatment', label: t('Treatments') },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2.5 rounded-lg font-bold uppercase tracking-widest text-[10px] transition-all ${
                selectedCategory === cat.id
                  ? 'bg-emerald-500/20 text-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.1)] border border-emerald-500/30'
                  : 'text-mauve-500 hover:text-mauve-300 hover:bg-plum-900/50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Records Table Stage */}
      {/* 3. Records Table Stage */}
      <div className="p-1 rounded-3xl bg-gradient-to-br from-plum-900/40 to-[#16111D] border border-white/5 shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 blur-[100px] pointer-events-none" />
        
        <div className="overflow-x-auto rounded-[1.4rem] bg-[#16111D]/80 backdrop-blur-xl">
          <table className="w-full text-left border-collapse">
            <thead className="bg-plum-950/80 text-mauve-500 font-bold uppercase tracking-widest text-[10px] border-b border-white/5">
              <tr>
                <th className="p-5 pl-8">{t('Date')}</th>
                <th className="p-5">{t('Animal')}</th>
                <th className="p-5">{t('Category')}</th>
                <th className="p-5">{t('Diagnosis / Treatment')}</th>
                <th className="p-5">{t('Attending Vet / System')}</th>
                <th className="p-5 pr-8 text-right">{t('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredRecords.map((record) => (
                <tr key={record.id} className="group hover:bg-emerald-900/10 transition-colors">
                  <td className="p-5 pl-8 font-mono font-bold text-mauve-300 whitespace-nowrap text-xs group-hover:text-emerald-400 transition-colors">
                    {record.date}
                  </td>
                  <td className="p-5">
                    <p className="font-heading font-black text-white text-base drop-shadow-sm">{record.animalName}</p>
                    <p className="text-[11px] text-mauve-500 font-mono mt-0.5">
                      {record.tagNumber} <span className="opacity-50">({record.animalId})</span>
                    </p>
                  </td>
                  <td className="p-5">
                    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border shadow-inner ${
                      record.category === 'ai_diagnosis' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                      record.category === 'vet_treatment' ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' :
                      'bg-sky-500/10 border-sky-500/20 text-sky-400'
                    }`}>
                      {getCategoryIcon(record.category)}
                      <span className="uppercase text-[10px] font-black tracking-widest">{t(record.category.replace('_', ' '))}</span>
                    </div>
                  </td>
                  <td className="p-5 max-w-md">
                    <p className="font-bold text-white text-sm">{t(record.title)}</p>
                    <p className="text-mauve-400 text-xs mt-1 leading-relaxed line-clamp-2">
                      {t(record.description)}
                    </p>
                  </td>
                  <td className="p-5 text-mauve-300 font-medium whitespace-nowrap text-xs">
                    {record.veterinarian}
                  </td>
                  <td className="p-5 pr-8 text-right whitespace-nowrap">
                    <button
                      onClick={() => handleGeneratePassportForAnimal(record.animalId)}
                      className="inline-flex items-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 py-2 px-4 rounded-xl text-[11px] font-black uppercase tracking-widest border border-emerald-500/20 transition-all shadow-sm group-hover:border-emerald-500/40"
                      title={t('Download Official PDF Health Passport')}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t('Passport (PDF)')}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredRecords.length === 0 && (
          <div className="py-20 text-center flex flex-col items-center gap-4 bg-[#16111D]/80">
            <div className="w-16 h-16 rounded-2xl bg-plum-900/50 flex items-center justify-center border border-white/5">
              <Search className="w-8 h-8 text-mauve-500" />
            </div>
            <p className="text-mauve-400 text-sm font-bold">{t('No health records matched your criteria.')}</p>
          </div>
        )}
      </div>

      {/* 4. Log Health Record Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-plum-900 border border-mauve-500/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full text-white space-y-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-mauve-500/20">
              <h3 className="font-heading font-bold text-xl text-white">
                {t('Log New Health Record / Intervention')}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-mauve-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRecord} className="space-y-4 text-xs">
              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Select Animal:')}</label>
                <select
                  value={formData.animalId}
                  onChange={(e) => setFormData({ ...formData, animalId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400 font-mono"
                >
                  {animals.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.tagNumber} - {a.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Record Category:')}</label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value as HealthRecord['category'] })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                >
                  <option value="vaccination">{t('Vaccination / Immunization')}</option>
                  <option value="routine_check">{t('Routine Physical Exam')}</option>
                  <option value="vet_treatment">{t('Veterinary Clinical Intervention')}</option>
                  <option value="lab_test">{t('Diagnostic Lab / Milk Solid Test')}</option>
                  <option value="ai_diagnosis">{t('AI Computer Vision Review')}</option>
                </select>
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Title / Summary:')}</label>
                <input
                  type="text"
                  required
                  placeholder={t('e.g. Annual Clostridial 8-Way Booster')}
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Detailed Description & Dosages:')}</label>
                <textarea
                  rows={3}
                  required
                  placeholder={t('Describe drugs administered, injection site, observations...')}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-mauve-300 font-bold mb-1">{t('Attending Veterinarian:')}</label>
                <input
                  type="text"
                  value={formData.veterinarian}
                  onChange={(e) => setFormData({ ...formData, veterinarian: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-plum-950 border border-mauve-500/40 text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 btn-primary-agri py-2.5 rounded-xl font-bold"
                >
                  {t('Commit Health Record')}
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="btn-secondary-mauve py-2.5 px-4 rounded-xl"
                >
                  {t('Cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Transfer Modal to Supabase */}
      <CsvTransferModal
        isOpen={isCsvTransferModalOpen}
        onClose={() => setIsCsvTransferModalOpen(false)}
      />
    </div>
  );
};
