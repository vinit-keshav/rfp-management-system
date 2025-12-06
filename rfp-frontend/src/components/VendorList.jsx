import React, { useState } from 'react';
import { apiPost } from '../lib/api';

function VendorList({ vendorList, onVendorAdded }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [adding, setAdding] = useState(false);

  const handleAddVendor = async () => {
    if (!name.trim() || !email.trim()) {
      alert('Name and email are required');
      return;
    }
    setAdding(true);
    try {
      const newVendor = await apiPost('/api/vendors', { name, email });
      setName('');
      setEmail('');
      onVendorAdded(newVendor);
    } catch (err) {
      console.error(err);
      alert('Error: ' + err.message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="grid gap-6">
      <section className="bg-white rounded-2xl shadow p-5 sm:p-6 border">
        <h2 className="text-lg font-semibold">Vendors</h2>
        <p className="text-sm text-gray-500 mb-4">
          Add trusted vendors to quickly invite them to your RFPs.
        </p>

        <div className="grid sm:grid-cols-3 gap-3">
          <input
            type="text"
            className="border rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Vendor name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            type="email"
            className="border rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Vendor email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow disabled:opacity-60"
            onClick={handleAddVendor}
            disabled={adding}
          >
            {adding ? 'Adding…' : 'Add Vendor'}
          </button>
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow p-5 sm:p-6 border">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Vendor Directory</h3>
          <span className="text-sm text-gray-500">
            {vendorList.length} {vendorList.length === 1 ? 'vendor' : 'vendors'}
          </span>
        </div>

        {vendorList.length === 0 ? (
          <p className="text-gray-600 mt-2">No vendors in the system.</p>
        ) : (
          <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {vendorList.map((v) => (
              <li key={v._id} className="rounded-xl border p-3">
                <div className="font-medium">{v.name}</div>
                <div className="text-sm text-gray-600">{v.email}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default VendorList;
