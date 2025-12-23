import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { GroundingMetadata, GeoLocation, UserProfile, Doctor, Prescription } from "../types";
import { getAppointments } from "./storageService";

// Helper to ensure API Key exists
const getAIClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please check your environment variables.");
  }
  return new GoogleGenAI({ apiKey });
};

/**
 * Find medicines/pharmacies using Gemini 2.5 Flash + Google Maps Grounding
 */
export const findNearbyMedicine = async (
  medicine: string, 
  locationQuery: string,
  userLocation?: GeoLocation
): Promise<{ text: string; groundingMetadata?: GroundingMetadata }> => {
  const ai = getAIClient();
  
  // Rule: Must use gemini-2.5-flash for Google Maps tool
  const modelId = "gemini-2.5-flash";
  
  const prompt = `Find pharmacies or medical stores near ${locationQuery} that are likely to stock "${medicine}". 
  Provide a list of these places. 
  Rules:
  1. Be very concise.
  2. Use bullet points for the list.
  3. Do not include long conversational intros or outros.
  4. Highlight the store names in bold if possible.`;

  const config: any = {
    tools: [{ googleMaps: {} }],
  };

  // Add location context if available
  if (userLocation) {
    config.toolConfig = {
      retrievalConfig: {
        latLng: {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
        },
      },
    };
  }

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: config
    });

    return {
      text: response.text || "I found some information but couldn't generate a text summary.",
      groundingMetadata: response.candidates?.[0]?.groundingMetadata as GroundingMetadata
    };
  } catch (error) {
    console.error("Error finding medicine:", error);
    throw error;
  }
};

/**
 * Find hospitals or medical centres using Gemini 2.5 Flash + Google Maps Grounding
 */
export const findNearbyHospitals = async (
  locationQuery: string,
  facilityType: string,
  userLocation?: GeoLocation
): Promise<{ text: string; groundingMetadata?: GroundingMetadata }> => {
  const ai = getAIClient();
  
  // Rule: Must use gemini-2.5-flash for Google Maps tool
  const modelId = "gemini-2.5-flash";
  
  const prompt = `Find ${facilityType} facilities in or near ${locationQuery}. 
  Rules:
  1. Provide a concise list of places.
  2. Use bullet points.
  3. Highlight facility names in bold.
  4. Keep it patient-friendly and minimal.`;

  const config: any = {
    tools: [{ googleMaps: {} }],
  };

  // Add location context if available
  if (userLocation) {
    config.toolConfig = {
      retrievalConfig: {
        latLng: {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
        },
      },
    };
  }

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: config
    });

    return {
      text: response.text || "I found some information but couldn't generate a text summary.",
      groundingMetadata: response.candidates?.[0]?.groundingMetadata as GroundingMetadata
    };
  } catch (error) {
    console.error("Error finding hospitals:", error);
    throw error;
  }
};

/**
 * Generate a list of doctors for booking demo using Gemini 2.5 Flash JSON mode
 */
export const findDoctorsForBooking = async (
  location: string,
  specialization: string
): Promise<Doctor[]> => {
  const ai = getAIClient();
  const modelId = "gemini-2.5-flash";

  const prompt = `Generate a list of 4 realistic doctor profiles for a demo booking app.
  Location: ${location}
  Specialization: ${specialization}
  
  For each doctor, invent a name, a clinic name, years of experience, a rating (4.0-5.0).
  Generate exactly 3 realistic upcoming appointment slots.
  Format the time slots strictly as "HH:MM AM/PM" (e.g., "09:00 AM", "02:30 PM", "11:15 AM").
  Ensure the slots are sorted chronologically.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              specialization: { type: Type.STRING },
              clinicName: { type: Type.STRING },
              experience: { type: Type.STRING },
              rating: { type: Type.NUMBER },
              availableSlots: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            }
          }
        }
      }
    });

    // The response is strictly typed as string per SDK, but we configured JSON schema
    const text = response.text;
    if (!text) return [];
    
    return JSON.parse(text) as Doctor[];
  } catch (error) {
    console.error("Error finding doctors:", error);
    return [];
  }
};

/**
 * Analyze symptoms using Gemini 3 Pro + Thinking Mode
 */
export const analyzeSymptoms = async (
  age: string, 
  symptoms: string, 
  userProfile?: UserProfile | null
): Promise<string> => {
  const ai = getAIClient();
  
  // Rule: Use gemini-3-pro-preview for complex reasoning (Thinking)
  // Rule: Set thinkingBudget to 32768
  const modelId = "gemini-3-pro-preview";

  let profileContext = "";
  if (userProfile) {
    profileContext = `
    Patient Profile Context:
    - Name: ${userProfile.name}
    - Age: ${userProfile.age}
    - Gender: ${userProfile.gender}
    - Location: ${userProfile.location}
    - Allergies: ${userProfile.allergies}
    - Existing Conditions: ${userProfile.conditions}
    (Note: Use this history to provide more relevant context, but primarily address the *new* symptoms described below.)
    `;
  }

  const prompt = `
    You are a helpful, gentle healthcare assistant. 
    ${profileContext}
    The user is currently reporting as ${age} years old.
    They are experiencing these symptoms: ${symptoms}.
    
    Task:
    1. Provide general health guidance in very simple, easy-to-understand language.
    2. Suggest simple home care tips.
    3. Clearly state that this is NOT a medical diagnosis.
    4. Strongly advise consulting a doctor if symptoms are severe or persistent.
    
    Keep the tone calm and supportive.
  `;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 32768 }
      }
    });

    return response.text || "I'm sorry, I couldn't process your request at this moment.";
  } catch (error) {
    console.error("Error analyzing symptoms:", error);
    throw error;
  }
};

/**
 * General Chat using Gemini 3 Flash + Google Search Grounding
 */
export const sendChatMessage = async (
  message: string, 
  history: { role: string; parts: { text: string }[] }[]
): Promise<{ text: string; groundingMetadata?: GroundingMetadata }> => {
  const ai = getAIClient();

  // Rule: Use gemini-3-flash-preview for general tasks + Search
  const modelId = "gemini-3-flash-preview";

  // Fetch appointments for context (Now Async)
  let appointmentContext = "User's Appointment History: No appointments found.";
  try {
     const appointments = await getAppointments();
     if (appointments.length > 0) {
        appointmentContext = `User's Appointment History (fetched from secure database):\n${appointments.map(a => 
            `- Dr. ${a.doctorName} (${a.specialization}) at ${a.clinicName}. Date: ${a.date}, Time: ${a.time}. Status: ${a.status}`
          ).join('\n')}`;
     }
  } catch (e) {
    console.error("Error fetching appointments for chat context", e);
  }

  try {
    const chat = ai.chats.create({
      model: modelId,
      config: {
        tools: [{ googleSearch: {} }],
        systemInstruction: `You are HealthMate, a friendly healthcare assistant.
        
        ${appointmentContext}

        Rules:
        1. Keep answers short, simple, and safe.
        2. If the user asks about their appointment history:
           - Summarize the provided history clearly (Doctor, Specialization, Date, Time, Status).
           - Example format: "• Dr. Kumar – General Physician\n  Date: 28 Dec 2025 | Time: 10:30 AM\n  Status: Booked"
           - If no appointments exist, say so politely.
           - Do NOT claim real-time updates.
           - Do NOT modify or delete appointment records.
           - Assume the data comes from a secure backend (e.g., Firebase).
        3. If the user asks to book an appointment, guide them to use the "Book Consultation" feature in the main menu.
        `,
      },
      history: history
    });

    const response: GenerateContentResponse = await chat.sendMessage({ message });

    return {
      text: response.text || "I didn't get a response.",
      groundingMetadata: response.candidates?.[0]?.groundingMetadata as GroundingMetadata
    };
  } catch (error) {
    console.error("Error in chat:", error);
    throw error;
  }
};

/**
 * Generate a Digital Prescription based on patient symptoms
 */
export const generatePrescriptionData = async (
  patientName: string,
  patientAge: string,
  symptoms: string
): Promise<Omit<Prescription, 'id' | 'date' | 'digitalSignatureId'>> => {
  const ai = getAIClient();
  const modelId = "gemini-2.5-flash";

  const prompt = `You are an AI acting as a qualified doctor. Create a prescription based on the following patient info:
  Patient Name: ${patientName}
  Age: ${patientAge}
  Symptoms: ${symptoms}

  1. Create a professional medical diagnosis based on the symptoms.
  2. Prescribe 2-3 common, safe medicines (mostly OTC or standard first-line treatments).
  3. Include dosage, frequency (e.g., 1-0-1), duration, and instructions.
  4. Invent a realistic doctor name and specialization relevant to the diagnosis.
  5. Add brief doctor's notes/advice.
  
  Safety Rule: If the symptoms sound life-threatening (e.g., chest pain, difficulty breathing), diagnose "Immediate Hospital Visit Required" and prescribe nothing but "Emergency Room Visit".
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            doctorName: { type: Type.STRING },
            doctorSpecialization: { type: Type.STRING },
            diagnosis: { type: Type.STRING },
            medicines: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  dosage: { type: Type.STRING },
                  frequency: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  instructions: { type: Type.STRING }
                }
              }
            },
            notes: { type: Type.STRING }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    const data = JSON.parse(text);
    
    return {
      patientName,
      patientAge,
      ...data
    };
  } catch (error) {
    console.error("Error generating prescription:", error);
    throw error;
  }
};

/**
 * Analyze self-reported health metrics.
 */
export const analyzeHealthData = async (data: string): Promise<string> => {
  const ai = getAIClient();
  const modelId = 'gemini-3-flash-preview';

  const prompt = `
    You are a health assistant AI. Your role is to provide simple, easy-to-understand analysis of self-reported health data.

    **RULES:**
    1.  **DO NOT DIAGNOSE.** Never suggest a specific medical condition.
    2.  **DO NOT PREDICT DISEASES.** Do not mention any potential future illnesses.
    3.  **DO NOT USE COMPLEX MEDICAL TERMINOLOGY.** Keep language extremely simple.
    4.  **DO NOT GIVE EMERGENCY INSTRUCTIONS.** Do not tell the user to go to the hospital.
    5.  Always be calm and supportive.

    **TASK:**
    Analyze the following health data. For each metric with both a current and previous value, compare them and determine the trend (e.g., "Stable", "Slightly Increasing", "Decreasing"). Present the analysis in a clean, bullet-point list. If a value seems concerning, gently advise monitoring it or consulting a doctor for a check-up.

    **DATA:**
    ${data}

    **OUTPUT FORMAT:**
    - **Metric Name:** Current Value (Trend: [Stable/Increasing/Decreasing])
    - ... (repeat for all metrics)

    **SUMMARY:**
    [Provide a very brief, one-sentence summary of the overall trend.]

    **ADVICE:**
    [If any value is concerning, add a gentle note like: "It might be a good idea to keep an eye on your [Metric Name] and consider mentioning it to your doctor at your next visit." If all is well, say: "Continue to monitor your health regularly. It's a great habit!"]

    **DISCLAIMER:**
    This is an AI-generated analysis based on self-reported data and is not a medical diagnosis. Please consult a healthcare professional for any health concerns.
  `;
  
  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
    });
    return response.text || "Could not analyze the data. Please try again.";
  } catch (error) {
    console.error("Error analyzing health data:", error);
    throw error;
  }
};