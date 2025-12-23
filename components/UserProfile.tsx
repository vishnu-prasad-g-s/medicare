import React, { useState, useEffect } from 'react';
import { UserProfile, AppSettings } from '../types';
import { saveUserProfile, getUserProfile } from '../services/storageService';
import { SettingsScreen } from './SettingsScreen';

interface UserProfileProps {
  onSave: (profile: UserProfile) => void;
  settings: AppSettings;
  onSaveSettings: (settings: AppSettings) => void;
}

export const UserProfileScreen: React.FC<UserProfileProps> = ({ onSave, settings, onSaveSettings }) => {
  const [activeTab, setActiveTab] = useState<'details' | 'settings'>('details');
  const [wizardStep, setWizardStep] = useState(0);
  const [formData, setFormData] = useState<UserProfile>({
    name: '',
    age: '',
    gender: 'Prefer not to say',
    location: '',
    allergies: '',
    conditions: ''
  });
  const [isEditing, setIsEditing] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const profile = await getUserProfile();
      if (profile) {
        setFormData({
          name: profile.name || '',
          age: profile.age || '',
          gender: profile.gender || 'Prefer not to say',
          location: profile.location || '',
          allergies: profile.allergies || '',
          conditions: profile.conditions || (profile as any).commonSymptoms || ''
        });
        setHasProfile(true);
        setWizardStep(4); 
      } else {
        setIsEditing(true);
      }
      setLoading(false);
    };
    loadData();
  }, []);

  const handleNext = () => {
    setWizardStep(prev => prev + 1);
  };

  const handleBack = () => {
    setWizardStep(prev => prev - 1);
  };

  const handleChange = (field: keyof UserProfile, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setLoading(true);
    await saveUserProfile(formData);
    onSave(formData);
    setHasProfile(true);
    setIsEditing(false);
    setWizardStep(0);
    setLoading(false);
  };

  const startEditing = () => {
    setIsEditing(true);
    setWizardStep(0);
  };

  if (loading && !isEditing && !hasProfile) {
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin h-8 w-8 border-4 border-teal-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  const renderWizardStep = () => {
    switch (wizardStep) {
      case 0:
        return (
          <div className="animate-fade-in">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4">Let's get to know you</h3>
            <div className="mb-6">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">What is your full name?</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="e.g. John Doe"
                className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none"
                autoFocus
              />
            </div>
            <button
              onClick={handleNext}
              disabled={!formData.name.trim()}
              className="w-full bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl transition-all"
            >
              Next
            </button>
          </div>
        );
      case 1:
        return (
          <div className="animate-fade-in">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4">Basic Details</h3>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Age</label>
                <input
                  type="number"
                  value={formData.age}
                  onChange={(e) => handleChange('age', e.target.value)}
                  placeholder="e.g. 30"
                  className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Gender (Optional)</label>
                <select
                  value={formData.gender}
                  onChange={(e) => handleChange('gender', e.target.value)}
                  className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none"
                >
                  <option value="Prefer not to say">Prefer not to say</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={handleBack} className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800">Back</button>
              <button onClick={handleNext} disabled={!formData.age} className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl">Next</button>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="animate-fade-in">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4">Where are you located?</h3>
            <div className="mb-6">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">City or Area</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder="e.g. Downtown, Seattle"
                className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
            <div className="flex gap-3">
              <button onClick={handleBack} className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800">Back</button>
              <button onClick={handleNext} disabled={!formData.location.trim()} className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl">Next</button>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="animate-fade-in">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4">Medical History (Optional)</h3>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Known Allergies</label>
                <input
                  type="text"
                  value={formData.allergies}
                  onChange={(e) => handleChange('allergies', e.target.value)}
                  placeholder="e.g. Peanuts, Penicillin"
                  className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Existing Conditions</label>
                <textarea
                  value={formData.conditions}
                  onChange={(e) => handleChange('conditions', e.target.value)}
                  placeholder="e.g. Asthma, Diabetes"
                  rows={3}
                  className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={handleBack} className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800">Back</button>
              <button 
                onClick={handleSave} 
                disabled={loading}
                className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl flex justify-center items-center"
              >
                {loading ? <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div> : 'Save Profile'}
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const renderProfileDetails = () => (
    <div className="animate-fade-in space-y-6">
      <div className="flex justify-between items-center bg-gradient-to-r from-teal-500 to-teal-600 p-6 rounded-2xl text-white shadow-lg shadow-teal-500/20">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-2xl font-bold border border-white/30">
             {formData.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="text-2xl font-bold">{formData.name}</h3>
            <p className="opacity-90">{formData.age} years • {formData.gender}</p>
          </div>
        </div>
        <button 
          onClick={startEditing}
          className="bg-white/20 hover:bg-white/30 p-2.5 rounded-xl transition-colors backdrop-blur-sm border border-white/30"
          title="Edit Profile"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <p className="text-xs text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mb-2 flex items-center gap-1">
             <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
             Location
          </p>
          <p className="font-semibold text-slate-800 dark:text-slate-200 text-lg">{formData.location || 'Not specified'}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <p className="text-xs text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mb-2 flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            Allergies
          </p>
          <p className="font-semibold text-slate-800 dark:text-slate-200 text-lg">{formData.allergies || 'None listed'}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 md:col-span-2 shadow-sm">
          <p className="text-xs text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mb-2 flex items-center gap-1">
             <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
             Health Conditions
          </p>
          <p className="font-semibold text-slate-800 dark:text-slate-200 text-lg">{formData.conditions || 'None listed'}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex bg-slate-200/50 dark:bg-slate-800/50 p-1.5 rounded-2xl mb-8 backdrop-blur-sm">
        <button
          onClick={() => setActiveTab('details')}
          className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all duration-300 ${
            activeTab === 'details'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          My Profile
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all duration-300 ${
            activeTab === 'settings'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          App Settings
        </button>
      </div>

      {activeTab === 'details' ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 md:p-8 transition-colors">
           {!hasProfile && !isEditing ? (
              <div className="text-center py-10">
                 <p>Loading profile...</p>
              </div>
           ) : isEditing ? renderWizardStep() : renderProfileDetails()}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-2 md:p-6 transition-colors">
          <SettingsScreen currentSettings={settings} onSave={onSaveSettings} />
        </div>
      )}
    </div>
  );
};