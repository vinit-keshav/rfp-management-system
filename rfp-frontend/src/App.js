import React, { useState, useEffect } from 'react';
import RfpList from './components/RfpList';
import RfpDetail from './components/RfpDetail';
import VendorList from './components/VendorList';
import { apiGet } from './lib/api';

function App() {
  const [vendorList, setVendorList] = useState([]);
  const [rfpList, setRfpList] = useState([]);
  const [selectedRfp, setSelectedRfp] = useState(null);
  const [view, setView] = useState('rfps'); // 'rfps' | 'rfpDetail' | 'vendors'
  const [loading, setLoading] = useState(true);

  // Initial data load
  useEffect(() => {
    (async () => {
      try {
        const [vendors, rfps] = await Promise.all([
          apiGet('/api/vendors'),
          apiGet('/api/rfps'),
        ]);
        setVendorList(vendors);
        setRfpList(rfps);
      } catch (e) {
        console.error(e);
        alert('Failed to load initial data.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Open RFP detail view
  const handleOpenRfp = async (rfpId) => {
    try {
      const data = await apiGet(`/api/rfps/${rfpId}`);
      setSelectedRfp(data);
      setView('rfpDetail');
    } catch (err) {
      console.error(err);
      alert('Could not load RFP details');
    }
  };

  // After creating a new RFP
  const handleRfpCreated = (newRfp) => {
    setRfpList((prev) => [newRfp, ...prev]);
    setSelectedRfp(newRfp);
    setView('rfpDetail');
  };

  // After sending RFP to vendors
  const handleRfpSent = (updatedRfp) => {
    setSelectedRfp(updatedRfp);
    setRfpList((prev) =>
      prev.map((r) => (r._id === updatedRfp._id ? { ...r, ...updatedRfp } : r))
    );
  };

  // After adding a new vendor
  const handleVendorAdded = (vendor) => {
    setVendorList((prev) => [...prev, vendor]);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 flex flex-col">
      {/* Top Nav */}
      <header className="bg-indigo-700 text-white px-6 py-4 shadow">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            💼 AI-Powered RFP Management
          </h1>
          <nav className="flex items-center gap-4">
            <button
              className={`px-3 py-1 rounded hover:bg-indigo-600 transition ${
                view === 'rfps' ? 'bg-indigo-900' : ''
              }`}
              onClick={() => {
                setView('rfps');
                setSelectedRfp(null);
              }}
            >
              RFPs
            </button>
            <button
              className={`px-3 py-1 rounded hover:bg-indigo-600 transition ${
                view === 'vendors' ? 'bg-indigo-900' : ''
              }`}
              onClick={() => {
                setView('vendors');
                setSelectedRfp(null);
              }}
            >
              Vendors
            </button>
          </nav>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 px-4 sm:px-6 py-6">
        <div className="max-w-6xl mx-auto">
          {loading ? (
            <div className="animate-pulse text-gray-500">Loading...</div>
          ) : (
            <>
              {view === 'rfps' && (
                <RfpList
                  rfpList={rfpList}
                  onCreate={handleRfpCreated}
                  onViewDetails={handleOpenRfp}
                />
              )}
              {view === 'rfpDetail' && selectedRfp && (
                <RfpDetail
                  rfp={selectedRfp}
                  vendorList={vendorList}
                  onBack={() => {
                    setView('rfps');
                    setSelectedRfp(null);
                  }}
                  onRfpSent={handleRfpSent}
                />
              )}
              {view === 'vendors' && (
                <VendorList vendorList={vendorList} onVendorAdded={handleVendorAdded} />
              )}
            </>
          )}
        </div>
      </main>

      <footer className="bg-white border-t text-gray-500 text-sm">
        <div className="max-w-6xl mx-auto px-6 py-3">
          Built with React + Tailwind + Express + MongoDB + OpenAI
        </div>
      </footer>
    </div>
  );
}

export default App;
