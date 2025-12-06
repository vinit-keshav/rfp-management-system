import React, { useState, useEffect } from 'react';
import { apiGet, apiPost } from '../lib/api';

function Pill({ children }) {
  return (
    <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs border">
      {children}
    </span>
  );
}

function RfpDetail({ rfp, vendorList, onBack, onRfpSent }) {
  const [selectedVendorIds, setSelectedVendorIds] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [checking, setChecking] = useState(false);
  const [gettingRec, setGettingRec] = useState(false);
  const [recommendation, setRecommendation] = useState('');

  // Load existing proposals on mount
  useEffect(() => {
    (async () => {
      try {
        const data = await apiGet(`/api/rfps/${rfp._id}/proposals`);
        setProposals(data);
      } catch (e) {
        console.error('Failed to load proposals:', e);
      }
    })();
  }, [rfp._id]);

  const handleSendRfp = async () => {
    if (selectedVendorIds.length === 0) {
      alert('Please select at least one vendor to send the RFP.');
      return;
    }
    try {
      const updatedRfp = await apiPost(`/api/rfps/${rfp._id}/send`, {
        vendorIds: selectedVendorIds,
      });
      setSelectedVendorIds([]);
      onRfpSent(updatedRfp);
    } catch (err) {
      console.error(err);
      alert('Error sending RFP: ' + err.message);
    }
  };

  const handleCheckResponses = async () => {
    setChecking(true);
    try {
      const allProposals = await apiGet(`/api/rfps/${rfp._id}/check`);
      setProposals(allProposals);
    } catch (err) {
      console.error(err);
      alert('Error: ' + err.message);
    } finally {
      setChecking(false);
    }
  };

  const handleGetRecommendation = async () => {
    setGettingRec(true);
    try {
      const data = await apiGet(`/api/rfps/${rfp._id}/recommendation`);
      setRecommendation(data.recommendation);
    } catch (err) {
      console.error(err);
      alert('Error: ' + err.message);
    } finally {
      setGettingRec(false);
    }
  };

  // Vendors not yet invited
  const invitedIds = new Set((rfp.invitedVendors || []).map((v) => v._id || v));
  const availableVendors = vendorList.filter((v) => !invitedIds.has(v._id));

  const toggleVendorSelection = (vendorId) => {
    setSelectedVendorIds((prev) =>
      prev.includes(vendorId) ? prev.filter((id) => id !== vendorId) : [...prev, vendorId]
    );
  };

  return (
    <div className="grid gap-6">
      <button
        className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-800"
        onClick={onBack}
      >
        ← Back to RFPs
      </button>

      {/* RFP Card */}
      <section className="bg-white rounded-2xl shadow p-5 sm:p-6 border">
        <h2 className="text-xl font-semibold mb-1">RFP #{rfp.number}</h2>
        <p className="text-sm text-gray-500 mb-4">{rfp.title}</p>
        <p className="mb-4">
          <span className="font-medium">Description:</span> {rfp.description}
        </p>

        {rfp.items && rfp.items.length > 0 && (
          <div className="mb-4">
            <div className="font-medium mb-1">Items</div>
            <ul className="grid sm:grid-cols-2 gap-2">
              {rfp.items.map((item, idx) => (
                <li key={idx} className="rounded-xl border p-3">
                  <div className="font-medium">{item.name}</div>
                  <div className="text-sm text-gray-600">
                    Qty: <Pill>{item.quantity}</Pill>
                    {item.specs ? (
                      <span className="ml-2">
                        Specs: <Pill>{item.specs}</Pill>
                      </span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
          {rfp.budget ? (
            <div className="rounded-xl border p-3">
              <div className="text-gray-500">Budget</div>
              <div className="font-medium">
                {rfp.currency && rfp.currency.toUpperCase() !== 'USD'
                  ? `${rfp.budget} ${rfp.currency}`
                  : `$${rfp.budget}`}
              </div>
            </div>
          ) : null}
          {rfp.delivery_time ? (
            <div className="rounded-xl border p-3">
              <div className="text-gray-500">Delivery Time</div>
              <div className="font-medium">{rfp.delivery_time}</div>
            </div>
          ) : null}
          {rfp.payment_terms ? (
            <div className="rounded-xl border p-3">
              <div className="text-gray-500">Payment Terms</div>
              <div className="font-medium">{rfp.payment_terms}</div>
            </div>
          ) : null}
          {rfp.warranty ? (
            <div className="rounded-xl border p-3">
              <div className="text-gray-500">Warranty</div>
              <div className="font-medium">{rfp.warranty}</div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Send to Vendors */}
      <section className="bg-white rounded-2xl shadow p-5 sm:p-6 border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Send RFP to Vendors</h3>
          {rfp.invitedVendors && rfp.invitedVendors.length > 0 && (
            <div className="text-sm text-gray-500">
              Invited:{' '}
              <span className="font-medium">
                {rfp.invitedVendors.map((v) => v.name).join(', ')}
              </span>
            </div>
          )}
        </div>

        {availableVendors.length > 0 ? (
          <>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {availableVendors.map((vendor) => (
                <li
                  key={vendor._id}
                  className={`rounded-xl border p-3 flex items-center justify-between ${
                    selectedVendorIds.includes(vendor._id) ? 'bg-indigo-50 border-indigo-300' : ''
                  }`}
                >
                  <div>
                    <div className="font-medium">{vendor.name}</div>
                    <div className="text-sm text-gray-600">{vendor.email}</div>
                  </div>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={selectedVendorIds.includes(vendor._id)}
                      onChange={() => toggleVendorSelection(vendor._id)}
                    />
                  </label>
                </li>
              ))}
            </ul>
            <button
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl shadow disabled:opacity-60"
              onClick={handleSendRfp}
              disabled={selectedVendorIds.length === 0}
            >
              Send RFP
            </button>
          </>
        ) : (
          <p className="italic text-gray-600">All vendors have been invited for this RFP.</p>
        )}
      </section>

      {/* Proposals */}
      <section className="bg-white rounded-2xl shadow p-5 sm:p-6 border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Vendor Proposals</h3>
          <div className="flex items-center gap-3">
            <button
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-60"
              onClick={handleCheckResponses}
              disabled={checking}
            >
              {checking ? 'Checking…' : 'Check for Responses'}
            </button>
            <button
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-60"
              onClick={handleGetRecommendation}
              disabled={proposals.length === 0 || gettingRec}
            >
              {gettingRec ? 'Analyzing…' : 'Get AI Recommendation'}
            </button>
          </div>
        </div>

        {proposals.length === 0 ? (
          <p className="text-gray-600">No proposals received yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-100 border-b text-left">
                  <th className="p-3">Vendor</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Delivery</th>
                  <th className="p-3">Payment Terms</th>
                  <th className="p-3">Warranty</th>
                </tr>
              </thead>
              <tbody>
                {proposals.map((prop) => (
                  <tr key={prop._id} className="border-b">
                    <td className="p-3">{prop.vendor?.name || '-'}</td>
                    <td className="p-3">
                      {prop.price !== undefined && prop.price !== null
                        ? prop.currency && prop.currency.toUpperCase() !== 'USD'
                          ? `${prop.price} ${prop.currency}`
                          : `$${prop.price}`
                        : 'N/A'}
                    </td>
                    <td className="p-3">{prop.delivery_time || 'N/A'}</td>
                    <td className="p-3">{prop.payment_terms || 'N/A'}</td>
                    <td className="p-3">{prop.warranty || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {recommendation && (
          <div className="mt-4 bg-yellow-50 p-4 border-l-4 border-yellow-300 rounded-r-xl">
            <div className="font-semibold mb-1">AI Recommendation</div>
            <p className="text-gray-800 whitespace-pre-line">{recommendation}</p>
          </div>
        )}
      </section>
    </div>
  );
}

export default RfpDetail;
