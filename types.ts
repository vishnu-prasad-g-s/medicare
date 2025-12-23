

export enum AppMode {
  SELECTION = 'SELECTION',
  MEDICINE_SEARCH = 'MEDICINE_SEARCH',
  HOSPITAL_SEARCH = 'HOSPITAL_SEARCH',
  DOCTOR_CONSULTATION = 'DOCTOR_CONSULTATION',
  APPOINTMENT_HISTORY = 'APPOINTMENT_HISTORY',
  HEALTH_CHECKUP = 'HEALTH_CHECKUP',
  PRESCRIPTION = 'PRESCRIPTION',
  HEALTH_MONITOR = 'HEALTH_MONITOR',
  CHAT = 'CHAT',
  PROFILE = 'PROFILE',
  SETTINGS = 'SETTINGS'
}

export interface AppSettings {
  notificationsEnabled: boolean;
  notificationTypes: {
    medicine: boolean;
    appointments: boolean;
    healthMonitor: boolean;
    tips: boolean;
  };
  reminderFrequency: 'Daily' | 'Weekly' | 'Specific';
  language: 'English' | 'Tamil' | 'Hindi';
  textSize: 'Normal' | 'Large';
  theme: 'Light' | 'Dark';
}

export interface UserProfile {
  name: string;
  age: string;
  gender: string;
  location: string;
  allergies: string;
  conditions: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  clinicName: string;
  experience: string;
  rating: number;
  availableSlots: string[];
}

export interface Appointment {
  id: string;
  doctorName: string;
  specialization: string;
  clinicName: string;
  date: string;
  time: string;
  status: 'Booked' | 'Completed' | 'Cancelled';
  bookedAt: string;
}

export interface PrescriptionMedicine {
  name: string;
  dosage: string;
  frequency: string; // e.g., "1-0-1" (Morning-Afternoon-Night)
  duration: string; // e.g., "5 days"
  instructions: string; // e.g., "After food"
}

export interface Prescription {
  id: string;
  doctorName: string;
  doctorSpecialization: string;
  patientName: string;
  patientAge: string;
  diagnosis: string;
  medicines: PrescriptionMedicine[];
  date: string;
  digitalSignatureId: string; // A mock ID for the signature
  notes: string;
}

export interface Order {
  id: string;
  storeName: string;
  storeLink: string;
  medicineName: string;
  quantity: number;
  prescriptionId?: string; // Optional ID of the attached prescription
  deliveryAddress: string;
  status: 'Pending' | 'Confirmed' | 'Delivered' | 'Cancelled';
  orderedAt: string;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  groundingMetadata?: GroundingMetadata;
}

export interface GroundingMetadata {
  searchEntryPoint?: {
    renderedContent: string;
  };
  groundingChunks?: GroundingChunk[];
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeAnswerSources?: {
      reviewSnippets?: {
        content: string;
        reviewUrl: string;
      }[];
    }[];
  };
}

export interface MedicineFormData {
  medicineName: string;
  location: string;
}

export interface CheckupFormData {
  age: string;
  symptoms: string;
}

export interface GeoLocation {
  latitude: number;
  longitude: number;
}

export interface HealthRecord {
  id: string;
  timestamp: string;
  metrics: Record<string, string>;
  analysis: string;
}