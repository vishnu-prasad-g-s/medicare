import React, { useState, useEffect } from 'react';
import { findDoctorsForBooking } from '../services/geminiService';
import { saveAppointment } from '../services/storageService';
import { Doctor, Appointment } from '../types';

export const DoctorConsultation: React.FC = () => {
  const [step, setStep] = useState<'search' | 'results' | 'confirm'>('search');
  const [location, setLocation] = useState('');
  const [specialization, setSpecialization] = useState('General Physician');
  const [loading, setLoading] = useState(false);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [appointmentDate, setAppointmentDate] = useState<string>('');
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // Just a placeholder, in a real app we'd reverse geocode
          setLocation("My Current Location");
        },
        () => {}
      );
    }
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location.trim()) return;

    setLoading(true);
    try {
      const results = await findDoctorsForBooking(location, specialization);
      setDoctors(results);
      setStep('results');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBook = async (doctor: Doctor, slot: string) => {
    setBookingLoading(true);
    setSelectedDoctor(doctor);
    setSelectedSlot(slot);
    
    // Simulate a date (e.g., tomorrow)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    setAppointmentDate(dateStr);

    // Save to storage
    const newAppointment: Appointment = {
      id: Date.now().toString(),
      doctorName: doctor.name,
      specialization: doctor.specialization,
      clinicName: doctor.clinicName,
      date: dateStr,
      time: slot,
      status: 'Booked',
      bookedAt: new Date().toISOString()
    };
    
    try {
      await saveAppointment(newAppointment);
      setStep('confirm');
    } catch (e) {
      console.error("Failed to book", e);
      alert("Failed to book appointment. Please try again.");
    } finally {
      setBookingLoading(false);
    }
  };

  const reset = () => {
    setStep('search');
    setDoctors([]);
    setSelectedDoctor(null);
    setSelectedSlot('');
  };

  const getTomorrowLabel = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  // Helper to sort time strings like "10:00 AM", "02:30 PM"
  const sortSlots = (slots: string[]) => {
    return [...slots].sort((a, b) => {
      // Create arbitrary date strings to compare times
      // Assuming MM/DD/YYYY format works for parsing in typical browsers
      const dateA = new Date(`01/01/2000 ${a}`);
      const dateB = new Date(`01/01/2000 ${b}`);
      if (isNaN(dateA.getTime()) || isNaN(dateB.getTime())) return 0; // Fallback
      return dateA.getTime() - dateB.getTime();
    });
  };

  // ---- RENDER: Search Form ----
  if (step === 'search') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-8 mb-6 transition-colors">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-8 flex items-center gap-3">
             <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400">
              🩺
            </span>
            Book Consultation
          </h2>
          
          <form onSubmit={handleSearch} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Specialization</label>
              <select
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all appearance-none"
              >
                <option value="General Physician">General Physician</option>
                <option value="Pediatrician">Pediatrician (Child Specialist)</option>
                <option value="Dermatologist">Dermatologist (Skin)</option>
                <option value="Cardiologist">Cardiologist (Heart)</option>
                <option value="Gynecologist">Gynecologist</option>
                <option value="Orthopedic">Orthopedic (Bone & Joint)</option>
                <option value="Dentist">Dentist</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Area or City</label>
              <div className="relative">
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Downtown, Seattle"
                  className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all pl-11"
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
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all shadow-md shadow-blue-500/20 flex justify-center items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-4"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Finding Doctors...
                </>
              ) : (
                'Find Doctors'
              )}
            </button>
          </form>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 p-4 rounded-xl text-sm border border-blue-100 dark:border-blue-900/50">
          <p><strong>Note:</strong> This uses AI to find doctors relevant to your location. For the purpose of this demo, availability slots are simulated.</p>
        </div>
      </div>
    );
  }

  // ---- RENDER: Results List ----
  if (step === 'results') {
    return (
      <div className="max-w-2xl mx-auto animate-fade-in">
        <div className="flex items-center gap-4 mb-8">
          <button 
            onClick={() => setStep('search')} 
            className="p-2 -ml-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Available Doctors</h2>
        </div>

        {bookingLoading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700">
               <div className="animate-spin h-10 w-10 border-4 border-blue-500 border-t-transparent rounded-full mb-4"></div>
               <p className="text-slate-600 dark:text-slate-400 font-medium">Securing your appointment...</p>
            </div>
        ) : doctors.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700">
            <div className="text-5xl mb-4">🩺</div>
            <p className="text-slate-500 dark:text-slate-400 text-lg">No doctors found. Try a different area.</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {doctors.map((doc, idx) => (
              <div key={idx} className="bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-xl text-slate-800 dark:text-white mb-1">{doc.name}</h3>
                    <p className="text-blue-600 dark:text-blue-400 font-medium">{doc.specialization}</p>
                    <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">{doc.clinicName}</p>
                  </div>
                  <div className="flex items-center bg-amber-50 dark:bg-amber-900/30 px-3 py-1.5 rounded-lg text-amber-700 dark:text-amber-400 text-sm font-bold border border-amber-100 dark:border-amber-800">
                    <span>★</span>
                    <span className="ml-1">{doc.rating}</span>
                  </div>
                </div>
                
                <p className="text-slate-400 dark:text-slate-500 text-sm mb-5 flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                  </svg>
                  {doc.experience} Experience
                </p>
                
                <div className="border-t border-slate-100 dark:border-slate-700 pt-4 bg-slate-50 dark:bg-slate-800/50 -mx-6 -mb-6 p-6 rounded-b-3xl">
                  <div className="flex justify-between items-center mb-3">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Availability: {getTomorrowLabel()}
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-3">
                    {sortSlots(doc.availableSlots).map((slot, sIdx) => (
                      <button
                        key={sIdx}
                        onClick={() => handleBook(doc, slot)}
                        className="py-2.5 px-2 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-bold text-sm hover:bg-blue-600 hover:text-white hover:border-blue-600 dark:hover:bg-blue-600 dark:hover:border-blue-600 transition-all shadow-sm"
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ---- RENDER: Confirmation ----
  return (
    <div className="max-w-xl mx-auto animate-fade-in mt-10">
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 p-10 text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-green-500"></div>
        
        <div className="w-24 h-24 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        
        <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">Booking Requested!</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-8 text-lg">
          Your consultation request has been received.
        </p>
        
        <div className="bg-slate-50 dark:bg-slate-700/30 rounded-2xl p-6 mb-8 text-left border border-slate-100 dark:border-slate-700">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mb-1">Doctor</p>
              <p className="font-semibold text-slate-900 dark:text-white text-lg">{selectedDoctor?.name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mb-1">Time</p>
              <p className="font-semibold text-slate-900 dark:text-white text-lg">{appointmentDate}</p>
              <p className="text-slate-600 dark:text-slate-300">{selectedSlot}</p>
            </div>
            <div className="col-span-2 border-t border-slate-200 dark:border-slate-600 pt-4 mt-2">
              <p className="text-xs text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mb-1">Clinic</p>
              <p className="text-slate-700 dark:text-slate-300">{selectedDoctor?.clinicName}</p>
            </div>
          </div>
        </div>

        <div className="bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 p-4 rounded-xl text-sm mb-8 border border-amber-100 dark:border-amber-900/50">
          <strong>Demo Mode:</strong> This is a simulated booking. No real appointment has been scheduled.
        </div>

        <button
          onClick={reset}
          className="w-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-8 py-4 rounded-xl font-bold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors shadow-lg"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};