import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase configuration provided
const firebaseConfig = {
  apiKey: "AIzaSyCmxhvgWUXCnuTm-pwZ8GUds6O_L2H8dls",
  authDomain: "medi-care-d8cdb.firebaseapp.com",
  databaseURL: "https://medi-care-d8cdb-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "medi-care-d8cdb",
  storageBucket: "medi-care-d8cdb.firebasestorage.app",
  messagingSenderId: "194146237686",
  appId: "1:194146237686:web:58992dbe2fbdf42b0900d7",
  measurementId: "G-NYF7ZVBBJ6"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);