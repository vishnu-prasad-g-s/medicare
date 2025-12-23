import React, { useState, useEffect } from 'react';
import { analyzeHealthData } from '../services/geminiService';
import { saveHealthRecord, getHealthRecords } from '../services/storageService';
import { HealthRecord } from '../types';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const initialMetrics: Record<string, string> = {
  'Heart Rate (bpm)': '',
  'Blood Pressure (SYS/DIA)': '',
  'Blood Sugar (mg/dL)': '',
  'Body Temperature (°F)': '',
  'Weight (kg)': '',
  'Sleep (hours)': '',
  'Activity Level': '',
  'Common Symptoms': ''
};

export const HealthMonitor: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'monitor' | 'trends'>('monitor');
  const [currentMetrics, setCurrentMetrics] = useState<Record<string, string>>(initialMetrics);
  const [previousMetrics, setPreviousMetrics] = useState<Record<string, string>>(initialMetrics);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [healthHistory, setHealthHistory] = useState<HealthRecord[]>([]);

  // Load history on mount
  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    const records = await getHealthRecords();
    setHealthHistory(records);
    
    // Set previous metrics based on last record if available
    if (records.length > 0) {
      setPreviousMetrics(records[records.length - 1].metrics);
    }
  };

  const handleMetricChange = (metricName: string, value: string) => {
    setCurrentMetrics(prev => ({ ...prev, [metricName]: value }));
  };
  
  const canAnalyze = () => {
    return Object.values(currentMetrics).some(v => v.trim() !== '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAnalyze()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    // Format data for the prompt
    const dataString = Object.keys(currentMetrics)
      .map(key => {
        const currentVal = currentMetrics[key].trim();
        const previousVal = previousMetrics[key].trim();
        if (currentVal) {
          const prevText = previousVal ? ` (Previous: ${previousVal})` : '';
          return `- ${key}: ${currentVal}${prevText}`;
        }
        return null;
      })
      .filter(Boolean)
      .join('\n');
      
    try {
      const analysis = await analyzeHealthData(dataString);
      setResult(analysis);
      
      // Save record to DB
      const newRecord: HealthRecord = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        metrics: { ...currentMetrics },
        analysis: analysis
      };
      
      await saveHealthRecord(newRecord);
      await loadHistory(); // Refresh history and update graphs
      
    } catch (err) {
      setError("I had trouble analyzing the data. Please try again.");
    } finally {
      setLoading(false);
    }
  };
  
  // Helper to parse bold text **bold**
  const parseContent = (text: string) => {
    return text.split(/(\*\*.*?\*\*)/g).map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index} className="font-bold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  // Helper to render formatted text with headers and bullets
  const renderFormattedText = (text: string) => {
    if (!text) return null;
    return text.split('\n').map((line, i) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={i} className="h-2" />;

      // Headlines
      if (trimmed.startsWith('### ')) {
        return <h3 key={i} className="text-lg font-bold text-slate-800 dark:text-white mt-4 mb-2">{parseContent(trimmed.replace(/^###\s/, ''))}</h3>;
      }
      if (trimmed.startsWith('## ')) {
        return <h2 key={i} className="text-xl font-bold text-slate-900 dark:text-white mt-6 mb-3 border-b border-slate-100 dark:border-slate-700 pb-2">{parseContent(trimmed.replace(/^##\s/, ''))}</h2>;
      }
      if (trimmed.startsWith('# ')) {
        return <h1 key={i} className="text-2xl font-bold text-slate-900 dark:text-white mt-6 mb-4">{parseContent(trimmed.replace(/^#\s/, ''))}</h1>;
      }
      
      // Bullets (* or -)
      if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
        return (
          <div key={i} className="flex items-start gap-3 mb-2 ml-1">
             <div className="mt-2 w-1.5 h-1.5 rounded-full bg-orange-500 flex-shrink-0" />
             <div className="text-slate-700 dark:text-slate-300 leading-relaxed">{parseContent(trimmed.replace(/^[\*\-]\s/, ''))}</div>
          </div>
        );
      }
      
      // Disclaimer
      if (trimmed.startsWith('DISCLAIMER:')) {
         return <p key={i} className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-400 dark:text-slate-500 italic">{trimmed.replace('DISCLAIMER:', '').trim()}</p>
      }

      // Regular Paragraph for summary/advice
      return <p key={i} className="mb-3 text-slate-700 dark:text-slate-300 leading-relaxed">{parseContent(trimmed)}</p>;
    });
  };

  // ---- CHART LOGIC ----
  const prepareChartData = () => {
    const labels = healthHistory.map(r => new Date(r.timestamp).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}));

    const extractValue = (metrics: Record<string, string>, key: string) => {
      const val = metrics[key];
      if (!val) return null;
      // Handle "120/80" case for BP -> take 120
      const num = parseFloat(val.split('/')[0]); 
      return isNaN(num) ? null : num;
    };

    return {
      labels,
      datasets: [
        {
          label: 'Heart Rate',
          data: healthHistory.map(r => extractValue(r.metrics, 'Heart Rate (bpm)')),
          borderColor: 'rgb(239, 68, 68)', // Red
          backgroundColor: 'rgba(239, 68, 68, 0.5)',
          tension: 0.3
        },
        {
          label: 'Blood Sugar',
          data: healthHistory.map(r => extractValue(r.metrics, 'Blood Sugar (mg/dL)')),
          borderColor: 'rgb(59, 130, 246)', // Blue
          backgroundColor: 'rgba(59, 130, 246, 0.5)',
          tension: 0.3
        },
        {
          label: 'Weight',
          data: healthHistory.map(r => extractValue(r.metrics, 'Weight (kg)')),
          borderColor: 'rgb(16, 185, 129)', // Green
          backgroundColor: 'rgba(16, 185, 129, 0.5)',
          tension: 0.3
        },
         {
          label: 'Systolic BP',
          data: healthHistory.map(r => extractValue(r.metrics, 'Blood Pressure (SYS/DIA)')),
          borderColor: 'rgb(249, 115, 22)', // Orange
          backgroundColor: 'rgba(249, 115, 22, 0.5)',
          tension: 0.3
        }
      ].filter(ds => ds.data.some(v => v !== null)) // Only show datasets that have data
    };
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
           color: document.documentElement.classList.contains('dark') ? '#cbd5e1' : '#475569'
        }
      },
      title: {
        display: true,
        text: 'Health Trends Over Time',
        color: document.documentElement.classList.contains('dark') ? '#cbd5e1' : '#475569'
      },
    },
    scales: {
       y: {
          ticks: { color: document.documentElement.classList.contains('dark') ? '#94a3b8' : '#64748b' },
          grid: { color: document.documentElement.classList.contains('dark') ? '#334155' : '#e2e8f0' }
       },
       x: {
          ticks: { color: document.documentElement.classList.contains('dark') ? '#94a3b8' : '#64748b' },
          grid: { display: false }
       }
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex space-x-2 bg-slate-100 dark:bg-slate-800/50 p-1.5 rounded-2xl mb-6">
        <button
          onClick={() => setActiveTab('monitor')}
          className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeTab === 'monitor'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          New Entry
        </button>
        <button
          onClick={() => setActiveTab('trends')}
          className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeTab === 'trends'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          Trends & History
        </button>
      </div>

      {activeTab === 'monitor' && (
        <>
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-8 mb-6 transition-colors animate-fade-in">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-3">
              <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-900/50 text-orange-600 dark:text-orange-400">
                📈
              </span>
              Health Monitor
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mb-8 ml-13 text-sm">Track your vitals and get a simple analysis. Data is saved to your history.</p>

            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                {Object.entries(currentMetrics).map(([name, value]) => (
                  <div key={name} className={name === 'Common Symptoms' ? 'sm:col-span-2' : ''}>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{name}</label>
                    {name === 'Common Symptoms' ? (
                      <textarea
                        value={value}
                        onChange={(e) => handleMetricChange(name, e.target.value)}
                        placeholder="e.g., headache, fatigue"
                        rows={2}
                        className="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                      />
                    ) : (
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => handleMetricChange(name, e.target.value)}
                        placeholder={previousMetrics[name] ? `Previous: ${previousMetrics[name]}` : 'Enter value'}
                        className="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    )}
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={loading || !canAnalyze()}
                className="w-full mt-8 bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-xl transition-all shadow-md shadow-orange-500/20 flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                    Analyzing & Saving...
                  </>
                ) : 'Analyze My Data'}
              </button>
            </form>
          </div>
          
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 mb-6 rounded-r-lg">
              <p className="text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          {result && (
            <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-lg border border-slate-200 dark:border-slate-700 p-8 animate-fade-in transition-colors">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 border-b border-slate-100 dark:border-slate-700 pb-3">Latest Analysis</h3>
              <div className="max-w-none prose prose-slate dark:prose-invert">
                {renderFormattedText(result)}
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'trends' && (
        <div className="animate-fade-in space-y-6">
           <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
              {healthHistory.length < 2 ? (
                <div className="text-center py-10">
                   <p className="text-slate-500 dark:text-slate-400">Not enough data to show trends. Add at least two health entries.</p>
                </div>
              ) : (
                <Line options={chartOptions} data={prepareChartData()} />
              )}
           </div>

           <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
             <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Past Reports</h3>
             <div className="space-y-4">
                {healthHistory.length === 0 ? (
                  <p className="text-slate-500 dark:text-slate-400 text-center py-4">No history available.</p>
                ) : (
                  healthHistory.slice().reverse().map((record) => (
                    <div key={record.id} className="border-b border-slate-100 dark:border-slate-700 pb-4 last:border-0 last:pb-0">
                       <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-2">
                         {new Date(record.timestamp).toLocaleDateString()} at {new Date(record.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                       </p>
                       <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                          {Object.entries(record.metrics).map(([key, val]) => (
                            val && (
                              <div key={key} className="bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg">
                                 <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{key}</p>
                                 <p className="font-semibold text-sm text-slate-800 dark:text-slate-200">{val}</p>
                              </div>
                            )
                          ))}
                       </div>
                       <details className="text-sm">
                          <summary className="cursor-pointer text-orange-600 dark:text-orange-400 font-medium hover:underline">View Analysis Report</summary>
                          <div className="mt-2 p-3 bg-orange-50 dark:bg-orange-900/10 rounded-xl text-slate-700 dark:text-slate-300">
                             {renderFormattedText(record.analysis)}
                          </div>
                       </details>
                    </div>
                  ))
                )}
             </div>
           </div>
        </div>
      )}
    </div>
  );
};