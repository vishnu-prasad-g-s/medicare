import React, { useState } from 'react';
import { AppSettings } from '../types';
import { auth } from '../services/firebase';

interface SettingsScreenProps {
  currentSettings: AppSettings;
  onSave: (settings: AppSettings) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ currentSettings, onSave }) => {
  const [settings, setSettings] = useState<AppSettings>(currentSettings);
  const [showNotificationPreview, setShowNotificationPreview] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleToggle = (field: keyof AppSettings, value: any) => {
    const newSettings = { ...settings, [field]: value };
    setSettings(newSettings);
    onSave(newSettings); // Auto-save for session
  };

  const handleTypeToggle = (type: keyof typeof settings.notificationTypes) => {
    const newTypes = { ...settings.notificationTypes, [type]: !settings.notificationTypes[type] };
    const newSettings = { ...settings, notificationTypes: newTypes };
    setSettings(newSettings);
    onSave(newSettings);
  };

  const triggerTestNotification = () => {
    setShowNotificationPreview(true);
    setTimeout(() => setShowNotificationPreview(false), 5000);
  };

  const handleLogout = async () => {
    setIsSigningOut(true);
    try {
      await auth.signOut();
    } catch (error) {
      console.error("Error signing out", error);
      setIsSigningOut(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in pb-10">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
        <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">⚙️</span> Settings
      </h2>

      {/* Notifications Section */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-8 mb-6 transition-colors">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white">Notifications</h3>
          <button
            type="button"
            onClick={() => handleToggle('notificationsEnabled', !settings.notificationsEnabled)}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none ${
              settings.notificationsEnabled ? 'bg-teal-600' : 'bg-slate-200 dark:bg-slate-600'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                settings.notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {settings.notificationsEnabled && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Notification Types</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: 'medicine', label: 'Medicine Refills' },
                  { id: 'appointments', label: 'Appointments' },
                  { id: 'healthMonitor', label: 'Health Monitoring' },
                  { id: 'tips', label: 'General Health Tips' }
                ].map((item) => (
                  <label key={item.id} className="flex items-center space-x-3 p-3 border border-slate-100 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors">
                    <input
                      type="checkbox"
                      checked={settings.notificationTypes[item.id as keyof typeof settings.notificationTypes]}
                      onChange={() => handleTypeToggle(item.id as keyof typeof settings.notificationTypes)}
                      className="h-5 w-5 text-teal-600 rounded border-slate-300 focus:ring-teal-500 dark:bg-slate-700 dark:border-slate-600"
                    />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Reminder Frequency</p>
              <select
                value={settings.reminderFrequency}
                onChange={(e) => handleToggle('reminderFrequency', e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none transition-all"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Specific">Specific Date/Time</option>
              </select>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
               <button 
                 type="button"
                 onClick={triggerTestNotification}
                 className="text-sm text-teal-600 dark:text-teal-400 font-medium hover:underline flex items-center gap-1"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                 </svg>
                 Test Notification
               </button>
            </div>
            
            {showNotificationPreview && (
              <div className="bg-teal-50 dark:bg-teal-900/30 border border-teal-100 dark:border-teal-800 p-4 rounded-xl animate-fade-in">
                <p className="text-xs font-bold text-teal-800 dark:text-teal-300 uppercase mb-1">Notification</p>
                <p className="text-teal-900 dark:text-teal-100 text-sm">• Time to record today's health data.</p>
              </div>
            )}
          </div>
        )}
        
        <p className="mt-4 text-xs text-slate-400 dark:text-slate-500 italic">
          * Notifications are simulated for this demo and appear as chat messages.
        </p>
      </div>

      {/* Preferences Section */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-8 transition-colors">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-6">Preferences</h3>
        
        <div className="space-y-6">
          <div className="flex justify-between items-center">
             <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Language</label>
             <select
                value={settings.language}
                onChange={(e) => handleToggle('language', e.target.value)}
                className="w-40 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 outline-none"
              >
                <option value="English">English</option>
                <option value="Tamil">Tamil</option>
                <option value="Hindi">Hindi</option>
              </select>
          </div>

          <div className="flex justify-between items-center pt-6 border-t border-slate-100 dark:border-slate-700">
            <div>
               <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Text Size</p>
               <p className="text-xs text-slate-400 dark:text-slate-500">Adjust content readability</p>
            </div>
            <div className="flex bg-slate-100 dark:bg-slate-900 rounded-lg p-1.5 border border-slate-200 dark:border-slate-700">
               <button
                 type="button"
                 onClick={() => handleToggle('textSize', 'Normal')}
                 className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
                   settings.textSize === 'Normal' 
                     ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' 
                     : 'text-slate-500 dark:text-slate-400'
                 }`}
               >
                 Normal
               </button>
               <button
                 type="button"
                 onClick={() => handleToggle('textSize', 'Large')}
                 className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
                   settings.textSize === 'Large' 
                     ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' 
                     : 'text-slate-500 dark:text-slate-400'
                 }`}
               >
                 Large
               </button>
            </div>
          </div>

          <div className="flex justify-between items-center pt-6 border-t border-slate-100 dark:border-slate-700">
            <div>
               <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Theme</p>
               <p className="text-xs text-slate-400 dark:text-slate-500">Light or Dark mode</p>
            </div>
            <div className="flex bg-slate-100 dark:bg-slate-900 rounded-lg p-1.5 border border-slate-200 dark:border-slate-700">
               <button
                 type="button"
                 onClick={() => handleToggle('theme', 'Light')}
                 className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all flex items-center gap-1 ${
                   settings.theme === 'Light' 
                     ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' 
                     : 'text-slate-500 dark:text-slate-400'
                 }`}
               >
                 <span>☀️</span> Light
               </button>
               <button
                 type="button"
                 onClick={() => handleToggle('theme', 'Dark')}
                 className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all flex items-center gap-1 ${
                   settings.theme === 'Dark' 
                     ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' 
                     : 'text-slate-500 dark:text-slate-400'
                 }`}
               >
                 <span>🌙</span> Dark
               </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Logout Button */}
      <div className="mt-8">
        <button
          type="button"
          onClick={handleLogout}
          disabled={isSigningOut}
          className="w-full flex items-center justify-center gap-2 bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 font-bold py-4 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-900/10 hover:border-red-100 dark:hover:border-red-900/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSigningOut ? (
            <>
               <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Signing Out...
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Sign Out
            </>
          )}
        </button>
      </div>

      <div className="mt-8 text-center">
         <p className="text-xs text-slate-400 dark:text-slate-600">Settings are remembered for this session only.</p>
      </div>
    </div>
  );
};