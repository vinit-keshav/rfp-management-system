import React, { useState } from 'react';
import { apiPost } from '../lib/api';

function RfpList({ rfpList, onCreate, onViewDetails }) {
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!description.trim()) {
      alert('Please enter a description for the RFP.');
      return;
    }
    setCreating(true);
    try {
      const newRfp = await apiPost('/api/rfps', { description });
      setDescription('');
      onCreate(newRfp);
    } catch (err) {
      console.error(err);
      alert('Error: ' + err.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="grid gap-6">
      <section className="bg-white rounded-2xl shadow p-5 sm:p-6 border">
        <h2 className="text-lg font-semibold">Create New RFP</h2>
        <p className="text-sm text-gray-500 mb-3">
          Describe your needs in natural language. We’ll parse it to a structured RFP.
        </p>
        <textarea
          className="w-full p-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          rows="4"
          placeholder='e.g. "Need 20 laptops (16GB RAM) and 15 27-inch monitors. Budget $50,000. Delivery within 30 days. Net 30. 1-year warranty."'
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="mt-3">
          <button
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow disabled:opacity-60"
            onClick={handleCreate}
            disabled={creating}
          >
            {creating ? 'Creating…' : 'Create RFP'}
          </button>
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow p-5 sm:p-6 border">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your RFPs</h2>
          <span className="text-sm text-gray-500">
            {rfpList.length} {rfpList.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {rfpList.length === 0 ? (
          <p className="text-gray-500 mt-2">No RFPs yet. Create your first one above.</p>
        ) : (
          <ul className="mt-4 divide-y">
            {rfpList.map((rfp) => (
              <li key={rfp._id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-medium">
                    RFP {rfp.number}: <span className="text-gray-700">{rfp.title}</span>
                  </div>
                </div>
                <button
                  className="text-indigo-600 hover:text-indigo-800 font-medium"
                  onClick={() => onViewDetails(rfp._id)}
                >
                  View Details →
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default RfpList;
