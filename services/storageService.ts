import { UserProfile, Appointment, Prescription, Order, HealthRecord } from '../types';
import { db, auth } from './firebase';
import { doc, setDoc, getDoc, collection, addDoc, getDocs, query, orderBy, updateDoc, deleteDoc } from 'firebase/firestore';

// Helper to get current User ID
const getUserId = () => {
  const user = auth.currentUser;
  if (!user) throw new Error("User not authenticated");
  return user.uid;
};

export const saveUserProfile = async (profile: UserProfile): Promise<void> => {
  try {
    const uid = getUserId();
    await setDoc(doc(db, "users", uid), profile, { merge: true });
  } catch (e) {
    console.error("Error saving profile:", e);
    throw e;
  }
};

export const getUserProfile = async (): Promise<UserProfile | null> => {
  try {
    const user = auth.currentUser;
    if (!user) return null;
    
    const docRef = doc(db, "users", user.uid);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return docSnap.data() as UserProfile;
    } else {
      return null;
    }
  } catch (e) {
    console.error("Error fetching profile:", e);
    return null;
  }
};

export const saveAppointment = async (appointment: Appointment): Promise<void> => {
  try {
    const uid = getUserId();
    // We store appointments in a subcollection 'appointments' under the user document
    // We use the appointment ID as the document ID for easier updates later
    await setDoc(doc(db, "users", uid, "appointments", appointment.id), appointment);
  } catch (e) {
    console.error("Error saving appointment:", e);
    throw e;
  }
};

export const getAppointments = async (): Promise<Appointment[]> => {
  try {
    const user = auth.currentUser;
    if (!user) return [];

    const appointmentsRef = collection(db, "users", user.uid, "appointments");
    // Sort by bookedAt descending (newest first)
    const q = query(appointmentsRef); 
    
    const querySnapshot = await getDocs(q);
    const appointments: Appointment[] = [];
    
    querySnapshot.forEach((doc) => {
      appointments.push(doc.data() as Appointment);
    });

    // Sort in memory to ensure order without complex indexes
    return appointments.sort((a, b) => new Date(b.bookedAt).getTime() - new Date(a.bookedAt).getTime());
  } catch (e) {
    console.error("Error fetching appointments:", e);
    return [];
  }
};

export const updateAppointmentStatus = async (id: string, status: Appointment['status']): Promise<void> => {
  try {
    const uid = getUserId();
    const aptRef = doc(db, "users", uid, "appointments", id);
    await updateDoc(aptRef, { status: status });
  } catch (e) {
    console.error("Error updating appointment:", e);
    throw e;
  }
};

export const deleteAppointment = async (id: string): Promise<void> => {
  try {
    const uid = getUserId();
    const aptRef = doc(db, "users", uid, "appointments", id);
    await deleteDoc(aptRef);
  } catch (e) {
    console.error("Error deleting appointment:", e);
    throw e;
  }
};

export const savePrescription = async (prescription: Prescription): Promise<void> => {
  try {
    const uid = getUserId();
    await setDoc(doc(db, "users", uid, "prescriptions", prescription.id), prescription);
  } catch (e) {
    console.error("Error saving prescription:", e);
    throw e;
  }
};

export const getPrescriptions = async (): Promise<Prescription[]> => {
  try {
    const user = auth.currentUser;
    if (!user) return [];

    const prescriptionsRef = collection(db, "users", user.uid, "prescriptions");
    const q = query(prescriptionsRef); 
    
    const querySnapshot = await getDocs(q);
    const prescriptions: Prescription[] = [];
    
    querySnapshot.forEach((doc) => {
      prescriptions.push(doc.data() as Prescription);
    });

    // Sort by date descending
    return prescriptions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  } catch (e) {
    console.error("Error fetching prescriptions:", e);
    return [];
  }
};

export const saveOrder = async (order: Order): Promise<void> => {
  try {
    const uid = getUserId();
    await setDoc(doc(db, "users", uid, "orders", order.id), order);
  } catch (e) {
    console.error("Error saving order:", e);
    throw e;
  }
};

export const getOrders = async (): Promise<Order[]> => {
  try {
    const user = auth.currentUser;
    if (!user) return [];

    const ordersRef = collection(db, "users", user.uid, "orders");
    const q = query(ordersRef); 
    
    const querySnapshot = await getDocs(q);
    const orders: Order[] = [];
    
    querySnapshot.forEach((doc) => {
      orders.push(doc.data() as Order);
    });

    // Sort by orderedAt descending
    return orders.sort((a, b) => new Date(b.orderedAt).getTime() - new Date(a.orderedAt).getTime());
  } catch (e) {
    console.error("Error fetching orders:", e);
    return [];
  }
};

export const updateOrderStatus = async (id: string, status: Order['status']): Promise<void> => {
  try {
    const uid = getUserId();
    const orderRef = doc(db, "users", uid, "orders", id);
    await updateDoc(orderRef, { status: status });
  } catch (e) {
    console.error("Error updating order:", e);
    throw e;
  }
};

export const deleteOrder = async (id: string): Promise<void> => {
  try {
    const uid = getUserId();
    const orderRef = doc(db, "users", uid, "orders", id);
    await deleteDoc(orderRef);
  } catch (e) {
    console.error("Error deleting order:", e);
    throw e;
  }
};

export const saveHealthRecord = async (record: HealthRecord): Promise<void> => {
  try {
    const uid = getUserId();
    await setDoc(doc(db, "users", uid, "health_records", record.id), record);
  } catch (e) {
    console.error("Error saving health record:", e);
    throw e;
  }
};

export const getHealthRecords = async (): Promise<HealthRecord[]> => {
  try {
    const user = auth.currentUser;
    if (!user) return [];

    const recordsRef = collection(db, "users", user.uid, "health_records");
    const q = query(recordsRef);
    
    const querySnapshot = await getDocs(q);
    const records: HealthRecord[] = [];
    
    querySnapshot.forEach((doc) => {
      records.push(doc.data() as HealthRecord);
    });

    // Sort by timestamp ascending for graphs
    return records.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  } catch (e) {
    console.error("Error fetching health records:", e);
    return [];
  }
};