import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { SelectionScreen } from './components/SelectionScreen';
import { MedicineSearch } from './components/MedicineSearch';
import { HospitalSearch } from './components/HospitalSearch';
import { DoctorConsultation } from './components/DoctorConsultation';
import { AppointmentHistory } from './components/AppointmentHistory';
import { HealthCheckup } from './components/HealthCheckup';
import { EPrescription } from './components/EPrescription';
import { HealthMonitor } from './components/HealthMonitor';
import { ChatInterface } from './components/ChatInterface';
import { UserProfileScreen } from './components/UserProfile';
import { LoginScreen } from './components/LoginScreen';
import { AppMode, UserProfile, AppSettings } from './types';
import { getUserProfile } from './services/storageService';
import { auth } from './services/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  
  const [mode, setMode] = useState<AppMode>(AppMode.SELECTION);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  
  // Settings State - Session based (defaults)
  const [settings, setSettings] = useState<AppSettings>({
    notificationsEnabled: false,
    notificationTypes: {
      medicine: true,
      appointments: true,
      healthMonitor: false,
      tips: false
    },
    reminderFrequency: 'Daily',
    language: 'English',
    textSize: 'Normal',
    theme: 'Light'
  });

  // Handle Auth State Changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      // Reset mode to home when logging in
      if (currentUser) {
         setMode(AppMode.SELECTION);
      }
    });
    return () => unsubscribe();
  }, []);

  // Load profile when user logs in
  useEffect(() => {
    const fetchProfile = async () => {
      if (user) {
        const profile = await getUserProfile();
        setUserProfile(profile);
      } else {
        setUserProfile(null);
      }
    };
    fetchProfile();
  }, [user]);

  const handleSaveProfile = (profile: UserProfile) => {
    setUserProfile(profile);
  };

  const handleSaveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
  };

  const renderContent = () => {
    switch (mode) {
      case AppMode.MEDICINE_SEARCH:
        return <MedicineSearch />;
      case AppMode.HOSPITAL_SEARCH:
        return <HospitalSearch />;
      case AppMode.DOCTOR_CONSULTATION:
        return <DoctorConsultation />;
      case AppMode.APPOINTMENT_HISTORY:
        return <AppointmentHistory />;
      case AppMode.HEALTH_CHECKUP:
        return <HealthCheckup userProfile={userProfile} />;
      case AppMode.PRESCRIPTION:
        return <EPrescription userProfile={userProfile} />;
      case AppMode.HEALTH_MONITOR:
        return <HealthMonitor />;
      case AppMode.CHAT:
        return <ChatInterface />;
      case AppMode.PROFILE:
      case AppMode.SETTINGS: 
        return <UserProfileScreen onSave={handleSaveProfile} settings={settings} onSaveSettings={handleSaveSettings} />;
      case AppMode.SELECTION:
      default:
        return <SelectionScreen onSelect={setMode} />;
    }
  };

  // Auth Loading Screen
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Loading HealthMate...</p>
        </div>
      </div>
    );
  }

  // Not Logged In
  if (!user) {
    return (
      <div className={settings.theme === 'Dark' ? 'dark' : ''}>
        <LoginScreen />
      </div>
    );
  }

  // Logged In
  const themeClass = settings.theme === 'Dark' ? 'dark' : '';
  const textSizeClass = settings.textSize === 'Large' ? 'text-lg' : 'text-base';

  return (
    <div className={`${themeClass} min-h-screen transition-colors duration-300`}>
      <div className={`min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 ${textSizeClass}`}>
        <Layout currentMode={mode} onNavigate={setMode}>
          {renderContent()}
        </Layout>
      </div>
    </div>
  );
};

export default App;