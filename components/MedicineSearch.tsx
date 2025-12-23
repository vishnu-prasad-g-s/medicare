import React, { useState, useEffect } from 'react';
import { findNearbyMedicine } from '../services/geminiService';
import { GeoLocation, GroundingMetadata, Prescription, Order, GroundingChunk } from '../types';
import { getPrescriptions, saveOrder, getUserProfile } from '../services/storageService';
import { GroundingDisplay } from './GroundingDisplay';

export const MedicineSearch: React.FC = () => {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [userCoords, setUserCoords] = useState<GeoLocation | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ text: string; groundingMetadata?: GroundingMetadata } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Ordering State
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [selectedStore, setSelectedStore] = useState<{name: string, link: string} | null>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  
  // Order Form State
  const [orderQuantity, setOrderQuantity] = useState(1);
  const [selectedRxId, setSelectedRxId] = useState<string>('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [isOrdering, setIsOrdering] = useState(false);

  useEffect(() => {
    // Try to get geolocation automatically
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserCoords({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
          setLocation("current location");
        },
        (err) => {
          console.log("Location access denied or error:", err);
        }
      );
    }
    
    // Fetch prescriptions for dropdown
    const fetchRx = async () => {
      const rx = await getPrescriptions();
      setPrescriptions(rx);
      
      const profile = await getUserProfile();
      if (profile && profile.location) {
        setDeliveryAddress(profile.location);
      }
    };
    fetchRx();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !location.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await findNearbyMedicine(name, location, userCoords);
      setResult(data);
    } catch (err) {
      setError("Unable to find information right now. Please check your API key or internet connection.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenOrder = (storeName: string, storeLink: string) => {
    setSelectedStore({ name: storeName, link: storeLink });
    setShowOrderModal(true);
  };

  const submitOrder = async () => {
    if (!selectedStore) return;
    
    setIsOrdering(true);
    try {
      // Construct order object ensuring no undefined values are passed for optional fields
      const newOrder: Order = {
        id: Date.now().toString(),
        storeName: selectedStore.name,
        storeLink: selectedStore.link,
        medicineName: name,
        quantity: orderQuantity,
        deliveryAddress: deliveryAddress,
        status: 'Pending',
        orderedAt: new Date().toISOString()
      };

      // Only add prescriptionId if it is selected (not empty string)
      if (selectedRxId) {
        newOrder.prescriptionId = selectedRxId;
      }
      
      await saveOrder(newOrder);
      
      alert("Order placed successfully! The store will review your prescription (if attached) and process the order.");
      setShowOrderModal(false);
      setOrderQuantity(1);
      setSelectedRxId('');
    } catch (e) {
      console.error("Order failed", e);
      alert("Failed to place order. Please try again.");
    } finally {
      setIsOrdering(false);
    }
  };

  // Helper to parse bold text **bold**
  const parseContent = (text: string) => {
    return text.split(/(\*\*.*?\*\*)/g).map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index} className="font-bold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  // Helper to render formatted text with headers and bullets
  const renderFormattedText = (text: string) => {
    if (!text) return null;
    return text.split('\n').map((line, i) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={i} className="h-2" />;

      // Headlines
      if (trimmed.startsWith('### ')) {
        return <h3 key={i} className="text-lg font-bold text-slate-800 dark:text-white mt-4 mb-2">{parseContent(trimmed.replace(/^###\s/, ''))}</h3>;
      }
      if (trimmed.startsWith('## ')) {
        return <h2 key={i} className="text-xl font-bold text-slate-900 dark:text-white mt-6 mb-3 border-b border-slate-100 dark:border-slate-700 pb-2">{parseContent(trimmed.replace(/^##\s/, ''))}</h2>;
      }
      if (trimmed.startsWith('# ')) {
        return <h1 key={i} className="text-2xl font-bold text-slate-900 dark:text-white mt-6 mb-4">{parseContent(trimmed.replace(/^#\s/, ''))}</h1>;
      }
      
      // Bullets (* or -)
      if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
        return (
          <div key={i} className="flex items-start gap-3 mb-2 ml-1">
             <div className="mt-2 w-1.5 h-1.5 rounded-full bg-teal-500 flex-shrink-0" />
             <div className="text-slate-700 dark:text-slate-300 leading-relaxed">{parseContent(trimmed.replace(/^[\*\-]\s/, ''))}</div>
          </div>
        );
      }

      // Numbered Lists (1. )
      if (/^\d+\.\s/.test(trimmed)) {
          const number = trimmed.match(/^\d+\./)?.[0];
          const content = trimmed.replace(/^\d+\.\s/, '');
          return (
          <div key={i} className="flex items-start gap-3 mb-2 ml-1">
             <span className="font-bold text-teal-600 dark:text-teal-400 mt-0 min-w-[1.5rem]">{number}</span>
             <div className="text-slate-700 dark:text-slate-300 leading-relaxed">{parseContent(content)}</div>
          </div>
        );
      }

      // Regular Paragraph
      return <p key={i} className="mb-3 text-slate-700 dark:text-slate-300 leading-relaxed">{parseContent(trimmed)}</p>;
    });
  };

  // Filter chunks for maps vs web
  const mapChunks = result?.groundingMetadata?.groundingChunks?.filter(c => c.maps).map(c => c.maps!) || [];
  const webMetadata = {
    ...result?.groundingMetadata,
    groundingChunks: result?.groundingMetadata?.groundingChunks?.filter(c => c.web)
  } as GroundingMetadata;

  return (
    <div className="max-w-2xl mx-auto relative">
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-8 mb-6 transition-colors">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-8 flex items-center gap-3">
          <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900/50 text-teal-600 dark:text-teal-400">
            💊
          </span> 
          Find Medicine
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="medicine" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Medicine Name</label>
            <input
              type="text"
              id="medicine"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Paracetamol, Insulin"
              className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-all"
              required
            />
          </div>
          
          <div>
            <label htmlFor="location" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Area or City</label>
            <div className="relative">
              <input
                type="text"
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Downtown, New York"
                className="w-full px-5 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-all pl-11"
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
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-4 rounded-xl transition-all shadow-md shadow-teal-500/20 flex justify-center items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Searching...
              </>
            ) : (
              'Search Nearby'
            )}
          </button>
        </form>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 mb-6 rounded-r-lg">
          <p className="text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {result && (
        <div className="animate-fade-in">
           {/* Text Summary */}
           <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 md:p-8 mb-6">
              <div className="max-w-none">
                 {renderFormattedText(result.text)}
              </div>
           </div>
            
           {/* Custom Render for Map Results (Medical Stores) with Order Logic */}
           {mapChunks.length > 0 && (
             <div className="mb-6">
                <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                  <span className="p-2 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                  </span>
                  Available Stores
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {mapChunks.map((store, idx) => (
                    <div key={idx} className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all flex flex-col justify-between h-full">
                       <div>
                         <h4 className="font-bold text-slate-900 dark:text-white text-lg leading-tight mb-2">{store.title}</h4>
                         <a href={store.uri} target="_blank" rel="noopener noreferrer" className="text-sm text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 mb-4">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            View on Map
                         </a>
                       </div>
                       <button
                         onClick={() => handleOpenOrder(store.title, store.uri)}
                         className="w-full mt-auto bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold py-2.5 rounded-xl hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors flex items-center justify-center gap-2"
                       >
                         <span>Order Here</span>
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                         </svg>
                       </button>
                    </div>
                  ))}
                </div>
             </div>
           )}

           {/* Web Link Results (Fallback) */}
           {webMetadata && webMetadata.groundingChunks && webMetadata.groundingChunks.length > 0 && (
            <GroundingDisplay metadata={webMetadata} />
          )}
        </div>
      )}

      {/* Order Modal */}
      {showOrderModal && selectedStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
           <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">Place Order</h3>
                <button onClick={() => setShowOrderModal(false)} className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                   </svg>
                </button>
              </div>

              <div className="space-y-4">
                 <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700">
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Selected Store</p>
                    <p className="font-bold text-slate-900 dark:text-white">{selectedStore.name}</p>
                 </div>

                 <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Medicine</label>
                    <input 
                       type="text" 
                       value={name} 
                       disabled 
                       className="w-full px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 cursor-not-allowed"
                    />
                 </div>

                 <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Quantity</label>
                    <div className="flex items-center gap-4">
                       <button 
                         onClick={() => setOrderQuantity(Math.max(1, orderQuantity - 1))}
                         className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center font-bold hover:bg-slate-200 dark:hover:bg-slate-600"
                       >
                         -
                       </button>
                       <span className="font-bold text-lg w-8 text-center dark:text-white">{orderQuantity}</span>
                       <button 
                         onClick={() => setOrderQuantity(orderQuantity + 1)}
                         className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center font-bold hover:bg-slate-200 dark:hover:bg-slate-600"
                       >
                         +
                       </button>
                    </div>
                 </div>

                 <div>
                   <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                     Attach Prescription <span className="text-slate-400 font-normal">(Optional)</span>
                   </label>
                   {prescriptions.length === 0 ? (
                      <p className="text-sm text-slate-400 italic bg-slate-50 dark:bg-slate-900/30 p-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700">No Prescriptions found.</p>
                   ) : (
                     <select
                       value={selectedRxId}
                       onChange={(e) => setSelectedRxId(e.target.value)}
                       className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                     >
                        <option value="">-- Select a Prescription --</option>
                        {prescriptions.map(rx => (
                           <option key={rx.id} value={rx.id}>
                              {rx.date} - {rx.diagnosis} (Dr. {rx.doctorName})
                           </option>
                        ))}
                     </select>
                   )}
                 </div>

                 <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Delivery Address</label>
                    <textarea 
                       value={deliveryAddress}
                       onChange={(e) => setDeliveryAddress(e.target.value)}
                       rows={2}
                       placeholder="Enter full address"
                       className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                    />
                 </div>

                 <button
                   onClick={submitOrder}
                   disabled={isOrdering || !deliveryAddress.trim()}
                   className="w-full bg-teal-600 hover:bg-teal-700 disabled:opacity-70 text-white font-bold py-4 rounded-xl transition-all shadow-md mt-4 flex justify-center items-center gap-2"
                 >
                   {isOrdering ? (
                      <>
                        <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                        Placing Order...
                      </>
                   ) : 'Confirm Order'}
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};