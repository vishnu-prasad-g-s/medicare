import React, { useEffect, useState } from 'react';
import { getAppointments, updateAppointmentStatus, getOrders, updateOrderStatus, deleteAppointment, deleteOrder } from '../services/storageService';
import { Appointment, Order } from '../types';

export const AppointmentHistory: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'appointments' | 'orders'>('appointments');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Custom Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: 'appointment' | 'order';
    action: 'cancel' | 'delete';
    id: string;
  } | null>(null);

  const refreshData = async () => {
    const [aptData, orderData] = await Promise.all([
      getAppointments(),
      getOrders()
    ]);
    setAppointments(aptData);
    setOrders(orderData);
    setLoading(false);
  };

  useEffect(() => {
    setLoading(true);
    refreshData();
  }, []);

  // --- Actions ---

  const initiateCancelAppointment = (id: string) => {
    setConfirmModal({
      isOpen: true,
      type: 'appointment',
      action: 'cancel',
      id: id
    });
  };

  const initiateCancelOrder = (id: string) => {
    setConfirmModal({
      isOpen: true,
      type: 'order',
      action: 'cancel',
      id: id
    });
  };

  const initiateDeleteAppointment = (id: string) => {
    setConfirmModal({
      isOpen: true,
      type: 'appointment',
      action: 'delete',
      id: id
    });
  };

  const initiateDeleteOrder = (id: string) => {
    setConfirmModal({
      isOpen: true,
      type: 'order',
      action: 'delete',
      id: id
    });
  };

  const handleConfirmAction = async () => {
    if (!confirmModal) return;
    const { type, action, id } = confirmModal;
    
    // Close modal immediately
    setConfirmModal(null);
    setProcessingId(id);

    try {
      if (type === 'appointment') {
        if (action === 'cancel') {
          // Optimistic Update: Cancel
          setAppointments(prev => prev.map(apt => 
            apt.id === id ? { ...apt, status: 'Cancelled' } : apt
          ));
          await updateAppointmentStatus(id, 'Cancelled');
          setToastMessage("Appointment cancelled successfully");
        } else {
          // Optimistic Update: Delete (Remove from list)
          setAppointments(prev => prev.filter(apt => apt.id !== id));
          await deleteAppointment(id);
          setToastMessage("Appointment deleted from history");
        }
      } else {
        if (action === 'cancel') {
          // Optimistic Update: Cancel
          setOrders(prev => prev.map(order => 
            order.id === id ? { ...order, status: 'Cancelled' } : order
          ));
          await updateOrderStatus(id, 'Cancelled');
          setToastMessage("Order cancelled successfully");
        } else {
          // Optimistic Update: Delete (Remove from list)
          setOrders(prev => prev.filter(order => order.id !== id));
          await deleteOrder(id);
          setToastMessage("Order deleted from history");
        }
      }
    } catch (e) {
      console.error(`Failed to ${action} ${type}`, e);
      setToastMessage(`Failed to ${action}. Please check your connection.`);
      refreshData(); // Revert on failure
    }

    setProcessingId(null);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // --- Render Helpers ---

  const getStatusBadgeStyles = (status: string) => {
    switch(status) {
      case 'Booked':
      case 'Confirmed':
        return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800';
      case 'Completed':
      case 'Delivered':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800';
      case 'Pending':
        return 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800';
      case 'Cancelled':
        return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400';
    }
  };

  const renderAppointments = () => {
    if (appointments.length === 0) {
      return (
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-12 text-center transition-colors">
          <div className="inline-block p-6 rounded-full bg-slate-50 dark:bg-slate-700 mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-slate-300 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-slate-800 dark:text-white font-bold text-xl mb-2">No Appointments Yet</p>
          <p className="text-slate-500 dark:text-slate-400">You haven't booked any consultations yet.</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {appointments.map((apt) => (
          <div 
            key={apt.id} 
            className={`rounded-3xl shadow-sm border p-6 transition-all duration-300 ${
              apt.status === 'Cancelled' 
                ? 'bg-slate-50 dark:bg-slate-900/20 border-slate-200 dark:border-slate-800 opacity-80' 
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:shadow-lg hover:-translate-y-1'
            }`}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                   <h3 className={`text-lg font-bold ${apt.status === 'Cancelled' ? 'text-slate-500 dark:text-slate-500 line-through' : 'text-slate-800 dark:text-white'}`}>
                    {apt.doctorName}
                   </h3>
                   {apt.status === 'Cancelled' && (
                     <span className="text-xs font-bold text-red-500 border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded">CANCELLED</span>
                   )}
                </div>
                <p className="text-purple-600 dark:text-purple-400 text-sm font-medium">{apt.specialization}</p>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">{apt.clinicName}</p>
              </div>
              <div className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wide flex items-center gap-1 ${getStatusBadgeStyles(apt.status)}`}>
                {apt.status}
              </div>
            </div>
            
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex gap-10">
                <div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mb-1">Date</p>
                  <p className={`font-semibold ${apt.status === 'Cancelled' ? 'text-slate-500 dark:text-slate-500 line-through' : 'text-slate-700 dark:text-slate-200'}`}>{apt.date}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mb-1">Time</p>
                  <p className={`font-semibold ${apt.status === 'Cancelled' ? 'text-slate-500 dark:text-slate-500 line-through' : 'text-slate-700 dark:text-slate-200'}`}>{apt.time}</p>
                </div>
              </div>

              {apt.status === 'Booked' && (
                <button 
                  onClick={() => initiateCancelAppointment(apt.id)}
                  disabled={processingId !== null}
                  className="group flex items-center justify-center gap-2 w-full sm:w-auto bg-white dark:bg-slate-700 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-sm font-bold px-4 py-2.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {processingId === apt.id ? (
                    <>
                      <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <span>Cancel Booking</span>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transition-transform group-hover:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </>
                  )}
                </button>
              )}

              {apt.status === 'Cancelled' && (
                <button 
                  onClick={() => initiateDeleteAppointment(apt.id)}
                  disabled={processingId !== null}
                  className="group flex items-center justify-center gap-2 w-full sm:w-auto bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 text-sm font-bold px-4 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-600 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {processingId === apt.id ? (
                     <div className="animate-spin h-4 w-4 border-2 border-slate-400 border-t-transparent rounded-full"></div>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      <span>Delete</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderOrders = () => {
    if (orders.length === 0) {
      return (
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-12 text-center transition-colors">
          <div className="inline-block p-6 rounded-full bg-slate-50 dark:bg-slate-700 mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-slate-300 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          </div>
          <p className="text-slate-800 dark:text-white font-bold text-xl mb-2">No Medicine Orders</p>
          <p className="text-slate-500 dark:text-slate-400">You haven't ordered any medicines yet.</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {orders.map((order) => (
          <div 
            key={order.id} 
            className={`rounded-3xl shadow-sm border p-6 transition-all duration-300 ${
              order.status === 'Cancelled' 
                ? 'bg-slate-50 dark:bg-slate-900/20 border-slate-200 dark:border-slate-800 opacity-80' 
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:shadow-lg hover:-translate-y-1'
            }`}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                    <h3 className={`text-lg font-bold ${order.status === 'Cancelled' ? 'text-slate-500 dark:text-slate-500 line-through' : 'text-slate-800 dark:text-white'}`}>
                    {order.storeName}
                    </h3>
                    {order.status === 'Cancelled' && (
                     <span className="text-xs font-bold text-red-500 border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded">CANCELLED</span>
                   )}
                </div>
                <p className="text-teal-600 dark:text-teal-400 text-sm font-medium">{order.medicineName}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded text-slate-600 dark:text-slate-300">Qty: {order.quantity}</span>
                  {order.prescriptionId && (
                     <span className="text-xs bg-emerald-100 dark:bg-emerald-900/30 px-2 py-0.5 rounded text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        Prescription Attached
                     </span>
                  )}
                </div>
              </div>
              <div className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wide flex items-center gap-1 ${getStatusBadgeStyles(order.status)}`}>
                {order.status}
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
               <div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mb-1">Ordered At</p>
                  <p className={`font-semibold ${order.status === 'Cancelled' ? 'text-slate-500 dark:text-slate-500 line-through' : 'text-slate-700 dark:text-slate-200'}`}>{new Date(order.orderedAt).toLocaleDateString()} <span className="text-sm font-normal text-slate-400 no-underline inline-block">{new Date(order.orderedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span></p>
                  {order.deliveryAddress && (
                     <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate max-w-[200px]">To: {order.deliveryAddress}</p>
                  )}
               </div>

               {order.status === 'Pending' && (
                <button 
                  onClick={() => initiateCancelOrder(order.id)}
                  disabled={processingId !== null}
                  className="group flex items-center justify-center gap-2 w-full sm:w-auto bg-white dark:bg-slate-700 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-sm font-bold px-4 py-2.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {processingId === order.id ? (
                    <>
                      <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <span>Cancel Order</span>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transition-transform group-hover:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </>
                  )}
                </button>
              )}

              {order.status === 'Cancelled' && (
                <button 
                  onClick={() => initiateDeleteOrder(order.id)}
                  disabled={processingId !== null}
                  className="group flex items-center justify-center gap-2 w-full sm:w-auto bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 text-sm font-bold px-4 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-600 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {processingId === order.id ? (
                     <div className="animate-spin h-4 w-4 border-2 border-slate-400 border-t-transparent rounded-full"></div>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      <span>Delete</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in relative">
      {/* Toast Notification */}
      {toastMessage && (
         <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 bg-slate-900 text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 animate-fade-in-up transition-all">
           {toastMessage.includes("Failed") ? (
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
               <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
             </svg>
           ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
           )}
           <span className="font-medium text-sm">{toastMessage}</span>
         </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
           <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-sm p-6 shadow-2xl border border-slate-200 dark:border-slate-700 transform scale-100 transition-all">
             <div className={`flex items-center gap-3 mb-4 ${confirmModal.action === 'delete' ? 'text-slate-600 dark:text-slate-400' : 'text-red-600 dark:text-red-400'}`}>
               <div className={`p-2 rounded-full ${confirmModal.action === 'delete' ? 'bg-slate-100 dark:bg-slate-700' : 'bg-red-100 dark:bg-red-900/30'}`}>
                 {confirmModal.action === 'delete' ? (
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                 ) : (
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                   </svg>
                 )}
               </div>
               <h3 className="text-xl font-bold text-slate-900 dark:text-white capitalize">{confirmModal.action} {confirmModal.type === 'appointment' ? 'Booking' : 'Order'}?</h3>
             </div>
             
             <p className="text-slate-600 dark:text-slate-300 mb-8 leading-relaxed">
               {confirmModal.action === 'delete' 
                 ? `Are you sure you want to permanently delete this ${confirmModal.type} from your history?`
                 : `Are you sure you want to cancel this ${confirmModal.type}? This action cannot be undone.`
               }
             </p>
             
             <div className="flex gap-3">
               <button 
                 onClick={() => setConfirmModal(null)} 
                 className="flex-1 py-3 px-4 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
               >
                 No, Keep it
               </button>
               <button 
                 onClick={handleConfirmAction} 
                 className={`flex-1 py-3 px-4 rounded-xl font-bold transition-colors shadow-lg ${
                    confirmModal.action === 'delete'
                    ? 'bg-slate-800 dark:bg-slate-600 text-white hover:bg-slate-900 dark:hover:bg-slate-500'
                    : 'bg-red-600 text-white hover:bg-red-700 shadow-red-500/30'
                 }`}
               >
                 Yes, {confirmModal.action === 'delete' ? 'Delete' : 'Cancel'}
               </button>
             </div>
           </div>
        </div>
      )}

      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3 mb-6">
          <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400">
            📅
          </span>
          My History
        </h2>

        <div className="flex bg-slate-100 dark:bg-slate-800/50 p-1.5 rounded-2xl">
           <button
             onClick={() => setActiveTab('appointments')}
             className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${
               activeTab === 'appointments'
                 ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                 : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
             }`}
           >
             Appointments
           </button>
           <button
             onClick={() => setActiveTab('orders')}
             className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${
               activeTab === 'orders'
                 ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                 : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
             }`}
           >
             Medicine Orders
           </button>
        </div>
      </div>

      {loading && appointments.length === 0 && orders.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-12 text-center flex justify-center">
           <div className="animate-spin h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full"></div>
        </div>
      ) : activeTab === 'appointments' ? renderAppointments() : renderOrders()}
      
      <div className="mt-8 text-center">
         <p className="text-xs text-slate-400 dark:text-slate-600">History is securely synced to your cloud account.</p>
      </div>
    </div>
  );
};