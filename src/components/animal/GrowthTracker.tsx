import React, { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { Scale } from 'lucide-react';
import { Animal } from '../../types/livestock';
import { useLanguage } from '../../context/LanguageContext';

interface GrowthTrackerProps {
  animal: Animal;
}

export const GrowthTracker: React.FC<GrowthTrackerProps> = ({ animal }) => {
  const { t } = useLanguage();
  const [chartView, setChartView] = useState<'growth' | 'vitals24h'>('growth');
  const hasVitals = Boolean(animal.vitals);
  const activeChartView = hasVitals ? chartView : 'growth';

  // Simulated 24-hour vitals telemetry points (when sensor vitals exist)
  const telemetryData = animal.vitals ? [
    { time: '00:00', hr: 62, temp: 38.4, rumination: 45, activity: 20 },
    { time: '04:00', hr: 58, temp: 38.2, rumination: 60, activity: 15 },
    { time: '08:00', hr: 74, temp: 38.8, rumination: 40, activity: 65 },
    { time: '12:00', hr: 78, temp: 39.2, rumination: 30, activity: 80 },
    { time: '16:00', hr: 82, temp: animal.vitals.bodyTempC, rumination: 35, activity: 70 },
    { time: '20:00', hr: animal.vitals.heartRateBpm, temp: animal.vitals.bodyTempC, rumination: 50, activity: 40 },
  ] : [];

  return (
    <div className="glass-panel p-6 rounded-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-mauve-500/20">
        <div>
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-emerald-400" />
            <h3 className="font-heading font-bold text-base text-white">
              {t('Growth Trajectory & Vitals History')}
            </h3>
          </div>
          <p className="text-xs text-mauve-300 mt-0.5">
            {t('Current Weight:')} <span className="font-bold text-white">{animal.weightKg} {t('kg')}</span> ({t('Target:')} {animal.idealWeightKg} {t('kg')})
          </p>
        </div>

        {/* View Toggle */}
        {hasVitals && (
        <div className="flex items-center gap-1 p-1 rounded-xl bg-plum-950 border border-mauve-500/30 text-xs">
          <button
            onClick={() => setChartView('growth')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              activeChartView === 'growth'
                ? 'bg-agri text-white shadow'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            {t('Weight vs Ideal Curve')}
          </button>
          <button
            onClick={() => setChartView('vitals24h')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              activeChartView === 'vitals24h'
                ? 'bg-agri text-white shadow'
                : 'text-mauve-400 hover:text-white'
            }`}
          >
            {t('24h Telemetry Trends')}
          </button>
        </div>
        )}
      </div>

      {activeChartView === 'growth' ? (
        <div className="space-y-3">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={animal.weightHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="weightColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2E7D5B" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#2E7D5B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#3B3245" />
                <XAxis dataKey="date" stroke="#9C7C8C" fontSize={11} />
                <YAxis stroke="#9C7C8C" fontSize={11} domain={['dataMin - 20', 'dataMax + 20']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#241E2C', borderColor: '#9C7C8C', borderRadius: '0.75rem', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="weightKg"
                  name={t('Recorded Weight (kg)')}
                  stroke="#4ADE80"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#weightColor)"
                />
                <Line
                  type="monotone"
                  dataKey="targetKg"
                  name={t('Ideal Target Weight (kg)')}
                  stroke="#B89CAE"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between text-xs text-mauve-300 pt-2 border-t border-mauve-500/20">
            <span>{t('Monthly Growth Rate:')} <strong>+8.4 {t('kg/month')}</strong></span>
            <span className="text-emerald-400 font-semibold">● {t('On Track for Optimal Breed Frame')}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetryData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3B3245" />
                <XAxis dataKey="time" stroke="#9C7C8C" fontSize={11} />
                <YAxis yAxisId="hr" stroke="#4ADE80" fontSize={11} domain={[40, 110]} />
                <YAxis yAxisId="temp" orientation="right" stroke="#F87171" fontSize={11} domain={[37, 42]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#241E2C', borderColor: '#9C7C8C', borderRadius: '0.75rem', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Line
                  yAxisId="hr"
                  type="monotone"
                  dataKey="hr"
                  name={t('Heart Rate (BPM)')}
                  stroke="#4ADE80"
                  strokeWidth={2.5}
                />
                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="temp"
                  name={t('Body Temp (°C)')}
                  stroke="#F87171"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between text-xs text-mauve-300 pt-2 border-t border-mauve-500/20">
            <span>{t('Diurnal Temp Range:')} <strong>38.2°C – {animal.vitals?.bodyTempC ?? 38.6}°C</strong></span>
            <span className="text-mauve-400">{t('Sample rate: 10s BLE packets')}</span>
          </div>
        </div>
      )}
    </div>
  );
};
