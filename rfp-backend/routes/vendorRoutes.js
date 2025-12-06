const express = require('express');
const Vendor = require('../models/Vendor');
const router = express.Router();

// GET /api/vendors - list all vendors
router.get('/', async (req, res) => {
  try {
    const vendors = await Vendor.find().sort({ name: 1 });
    res.json(vendors);
  } catch (err) {
    console.error('Error fetching vendors:', err);
    res.status(500).json({ error: 'Failed to fetch vendors' });
  }
});

// POST /api/vendors - add a new vendor
router.post('/', async (req, res) => {
  try {
    const { name, email } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }
    const vendor = new Vendor({ name, email });
    await vendor.save();
    res.status(201).json(vendor);
  } catch (err) {
    console.error('Error creating vendor:', err);
    // Handle duplicate email error (unique index)
    if (err.code === 11000) {
      return res.status(400).json({ error: 'A vendor with that email already exists' });
    }
    res.status(500).json({ error: 'Failed to create vendor' });
  }
});

module.exports = router;
