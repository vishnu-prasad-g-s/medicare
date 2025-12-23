import React, { ReactNode } from 'react';
import { AppMode } from '../types';

interface LayoutProps {
  children: ReactNode;
  currentMode: AppMode;
  onNavigate: (mode: AppMode) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentMode, onNavigate }) => {
  
  return (
    <div className="min-h-screen flex flex-col transition-colors duration-300 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-panel border-b border-white/20 dark:border-slate-800/50 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => onNavigate(AppMode.SELECTION)}
          >
            <div className="relative bg-gradient-to-br from-teal-500 to-emerald-600 rounded-xl p-2.5 shadow-lg shadow-teal-500/30 group-hover:shadow-teal-500/50 transition-all duration-300 transform group-hover:scale-105">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">HealthMate</h1>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 font-semibold hidden sm:block">AI Assistant</p>
            </div>
          </div>

          <nav className="flex items-center gap-2">
            <div className="flex bg-slate-100/50 dark:bg-slate-800/50 p-1 rounded-full border border-slate-200/50 dark:border-slate-700/50 backdrop-blur-sm">
              {[
                { mode: AppMode.SELECTION, label: 'Home' },
                { mode: AppMode.PRESCRIPTION, label: 'Rx' },
                { mode: AppMode.APPOINTMENT_HISTORY, label: 'History', hiddenOnMobile: true },
                { mode: AppMode.CHAT, label: 'Chat' },
              ].map((item) => (
                <button
                  key={item.mode}
                  onClick={() => onNavigate(item.mode)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${
                    item.hiddenOnMobile ? 'hidden sm:block' : ''
                  } ${
                    currentMode === item.mode || (item.mode === AppMode.SELECTION && [AppMode.MEDICINE_SEARCH, AppMode.HOSPITAL_SEARCH, AppMode.DOCTOR_CONSULTATION, AppMode.HEALTH_CHECKUP, AppMode.HEALTH_MONITOR].includes(currentMode))
                      ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            
            <button
              onClick={() => onNavigate(AppMode.PROFILE)}
              className={`ml-2 p-2.5 rounded-full transition-all duration-200 ${
                currentMode === AppMode.PROFILE || currentMode === AppMode.SETTINGS
                  ? 'bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 ring-2 ring-teal-500 ring-offset-2 dark:ring-offset-slate-900'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Profile & Settings"
            >
              <div className="w-5 h-5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                   <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                 </svg>
              </div>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-10 mt-auto bg-slate-50/50 dark:bg-slate-900/50">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <p className="text-slate-800 dark:text-slate-200 font-bold text-sm">HealthMate AI</p>
            <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">
              Your intelligent healthcare companion.
            </p>
          </div>
          <p className="text-slate-400 dark:text-slate-500 text-xs text-center sm:text-right">
            © {new Date().getFullYear()} HealthMate AI. <br/> 
            This is a demo application. Not for medical emergencies.
          </p>
        </div>
      </footer>
    </div>
  );
};