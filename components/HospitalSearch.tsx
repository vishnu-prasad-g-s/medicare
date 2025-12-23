import React, { useState, useEffect } from 'react';
import { findNearbyHospitals } from '../services/geminiService';
import { GeoLocation, GroundingMetadata } from '../types';
import { GroundingDisplay } from './GroundingDisplay';

export const HospitalSearch: React.FC = () => {
  const [location, setLocation] = useState('');
  const [facilityType, setFacilityType] = useState('General Hospital');
  const [userCoords, setUserCoords] = useState<GeoLocation | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ text: string; groundingMetadata?: GroundingMetadata } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserCoords({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
          setLocation("current location");
        },
        (err) => {
          console.log("Location access denied or error:", err);
        }
      );
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await findNearbyHospitals(location, facilityType, userCoords);
      setResult(data);
    } catch (err) {
      setError("Unable to find hospitals right now. Please check your connection.");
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
             <div className="mt-2 w-1.5 h-1.5 rounded-full bg-rose-500 flex-shrink-0" />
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
             <span className="font-bold text-rose-600 dark:text-rose-400 mt-0 min-w-[1.5rem]">{number}</span>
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
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-8 mb-6 transition-colors">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-8 flex items-center gap-3">
          <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400">
            🏥
          </span>
          Find Hospitals
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="facilityType" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Facility Type</label>
            <select
              id="facilityType"
              value={facilityType}
              onChange={(e) => setFacilityType(e.target.value)}
              className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none transition-all"
            >
              <option value="General Hospital">General Hospital</option>
              <option value="Clinic or Medical Centre">Clinic / Medical Centre</option>
              <option value="Emergency Room">Emergency Room (ER)</option>
              <option value="Diagnostic Centre">Diagnostic Centre</option>
              <option value="Pediatric Clinic">Pediatric Clinic (Children)</option>
              <option value="Dental Clinic">Dental Clinic</option>
            </select>
          </div>
          
          <div>
            <label htmlFor="location" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Area or City</label>
            <div className="relative">
              <input
                type="text"
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Downtown, San Francisco"
                className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none transition-all pl-11"
                required
              />
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-400 dark:text-slate-500 absolute left-4 top-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-4 rounded-xl transition-all shadow-md shadow-rose-500/20 flex justify-center items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Locating...
              </>
            ) : (
              'Find Facilities'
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
        <div className="animate-fade-in">
           {/* Text Summary */}
           <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 md:p-8 mb-6">
              <div className="max-w-none">
                 {renderFormattedText(result.text)}
              </div>
           </div>

           {/* Map / Link Results */}
           {result.groundingMetadata && (
            <GroundingDisplay metadata={result.groundingMetadata} />
          )}
        </div>
      )}
    </div>
  );
};