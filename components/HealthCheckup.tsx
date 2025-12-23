import React, { useState, useEffect } from 'react';
import { analyzeSymptoms } from '../services/geminiService';
import { UserProfile } from '../types';

interface HealthCheckupProps {
  userProfile: UserProfile | null;
}

export const HealthCheckup: React.FC<HealthCheckupProps> = ({ userProfile }) => {
  const [age, setAge] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Pre-fill age from profile if available and not already set manually
  useEffect(() => {
    if (userProfile && userProfile.age && !age) {
      setAge(userProfile.age);
    }
  }, [userProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!age || !symptoms.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const advice = await analyzeSymptoms(age, symptoms, userProfile);
      setResult(advice);
    } catch (err) {
      setError("I had trouble thinking through that. Please try again.");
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
             <div className="mt-2 w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0" />
             <div className="text-slate-700 dark:text-slate-300 leading-relaxed">{parseContent(trimmed.replace(/^[\*\-]\s/, ''))}</div>
          </div>
        );
      }

      // Numbered Lists (1. )
      if (/^\d+\.\s/.test(trimmed)) {
          const number = trimmed.match(/^\d+\./)?.[0];
          const content = trimmed.replace(/^\d+\.\s/, '');
          return (
          <div key={i} className="flex items-start gap-3 mb-2 ml-1">
             <span className="font-bold text-indigo-600 dark:text-indigo-400 mt-0 min-w-[1.5rem]">{number}</span>
             <div className="text-slate-700 dark:text-slate-300 leading-relaxed">{parseContent(content)}</div>
          </div>
        );
      }

      // Regular Paragraph
      return <p key={i} className="mb-3 text-slate-700 dark:text-slate-300 leading-relaxed">{parseContent(trimmed)}</p>;
    });
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Disclaimer Card */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-5 mb-8 flex gap-4 transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-600 dark:text-amber-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <p className="text-sm text-amber-800 dark:text-amber-200 leading-relaxed">
          <strong>Important:</strong> I am an AI, not a doctor. This information is for educational purposes only. Always consult a professional for medical advice.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-8 mb-6 transition-colors">
        <div className="flex justify-between items-start mb-8">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
             <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400">
              🩺
            </span>
            Symptom Check
          </h2>
          {userProfile && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800">
              Profile Loaded
            </span>
          )}
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="age" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Patient Age</label>
            <input
              type="number"
              id="age"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="e.g., 25"
              className="w-32 px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              required
            />
          </div>
          
          <div>
            <label htmlFor="symptoms" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Describe Symptoms</label>
            <textarea
              id="symptoms"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="e.g., Mild fever since yesterday, sore throat, fatigue..."
              rows={4}
              className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl transition-all shadow-md shadow-indigo-500/20 flex justify-center items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Thinking carefully...
              </>
            ) : (
              'Analyze Symptoms'
            )}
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
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 border-b border-slate-100 dark:border-slate-700 pb-3">Guidance</h3>
          <div className="max-w-none">
            {renderFormattedText(result)}
          </div>
          <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-700">
             <p className="text-xs text-slate-400 dark:text-slate-500 italic">Generated by Gemini 3 Pro (Thinking Mode). Verify with a healthcare professional.</p>
          </div>
        </div>
      )}
    </div>
  );
};