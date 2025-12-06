const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Vendor = require('../models/Vendor');
const Rfp = require('../models/Rfp');
const Proposal = require('../models/Proposal');
const aiService = require('../services/aiService');
const emailService = require('../services/emailService');

// GET /api/rfps - list all RFPs (basic info)
router.get('/', async (req, res) => {
  try {
    const rfps = await Rfp.find().sort({ createdAt: -1 }).select('number title');
    res.json(rfps);
  } catch (err) {
    console.error('Error fetching RFPs:', err);
    res.status(500).json({ error: 'Failed to fetch RFPs' });
  }
});

// GET /api/rfps/:id - get details of a specific RFP
router.get('/:id', async (req, res) => {
  try {
    const rfpId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(rfpId)) {
      return res.status(400).json({ error: 'Invalid RFP ID' });
    }
    const rfp = await Rfp.findById(rfpId).populate('invitedVendors', 'name email');
    if (!rfp) {
      return res.status(404).json({ error: 'RFP not found' });
    }
    res.json(rfp);
  } catch (err) {
    console.error('Error fetching RFP:', err);
    res.status(500).json({ error: 'Failed to fetch RFP' });
  }
});

// POST /api/rfps - create a new RFP from natural language description
router.post('/', async (req, res) => {
  try {
    const { description } = req.body;
    if (!description) {
      return res.status(400).json({ error: 'Description is required' });
    }
    // Use AI to parse the description into structured data
    const parsed = await aiService.parseRfpDescription(description);
    // Build RFP object from parsed data
    const rfpData = { description: description };
    if (parsed.items) {
      rfpData.items = parsed.items.map(it => ({
        name: it.name || '',
        quantity: it.quantity ? Number(it.quantity) : 0,
        specs: it.specs || ''
      }));
    } else {
      rfpData.items = [];
    }
    if (parsed.budget !== undefined) {
      // budget might be number or string (with symbols)
      rfpData.budget = typeof parsed.budget === 'number' 
        ? parsed.budget 
        : Number(String(parsed.budget).replace(/[^0-9.]/g, ''));
    }
    if (parsed.currency) {
      rfpData.currency = parsed.currency;
    } else if (description.includes('$')) {
      rfpData.currency = 'USD';
    }
    if (parsed.delivery_time) rfpData.delivery_time = parsed.delivery_time;
    if (parsed.payment_terms) rfpData.payment_terms = parsed.payment_terms;
    if (parsed.warranty) rfpData.warranty = parsed.warranty;
    // Generate an RFP number (simple increment)
    const count = await Rfp.countDocuments();
    rfpData.number = count + 1;
    // Create a title from item names or description
    if (rfpData.items.length > 0) {
      const names = rfpData.items.map(it => it.name);
      if (names.length >= 2) {
        const titlePart = names.slice(0, 2).join(', ');
        const otherCount = names.length - 2;
        rfpData.title = otherCount > 0 
          ? `${titlePart}, and ${otherCount} other items` 
          : titlePart;
      } else if (names.length === 1) {
        rfpData.title = names[0];
      }
    }
    if (!rfpData.title) {
      // Fallback to part of description as title
      rfpData.title = description.substring(0, 50) + (description.length > 50 ? '...' : '');
    }
    const newRfp = new Rfp(rfpData);
    await newRfp.save();
    res.status(201).json(newRfp);
  } catch (err) {
    console.error('Error creating RFP:', err);
    res.status(500).json({ error: 'Failed to create RFP' });
  }
});

// POST /api/rfps/:id/send - send the RFP to selected vendors via email
router.post('/:id/send', async (req, res) => {
  try {
    const rfpId = req.params.id;
    const { vendorIds } = req.body;
    if (!vendorIds || vendorIds.length === 0) {
      return res.status(400).json({ error: 'No vendors selected' });
    }
    const rfp = await Rfp.findById(rfpId);
    if (!rfp) {
      return res.status(404).json({ error: 'RFP not found' });
    }
    const vendors = await Vendor.find({ _id: { $in: vendorIds } });
    if (vendors.length === 0) {
      return res.status(400).json({ error: 'No valid vendors found' });
    }
    // Filter out vendors already invited to avoid duplicate emails
    const alreadyInvited = rfp.invitedVendors.map(id => id.toString());
    const vendorsToSend = vendors.filter(v => !alreadyInvited.includes(v._id.toString()));
    if (vendorsToSend.length === 0) {
      return res.status(400).json({ error: 'Selected vendors have already been invited' });
    }
    // Send emails via EmailService
    await emailService.sendRfpEmail(rfp, vendorsToSend);
    // Update RFP's invitedVendors list
    rfp.invitedVendors = [...new Set([...alreadyInvited, ...vendorsToSend.map(v => v._id.toString())])];
    await rfp.save();
    // Return updated RFP (with invited vendors populated)
    await rfp.populate('invitedVendors', 'name email');
    res.json(rfp);
  } catch (err) {
    console.error('Error sending RFP emails:', err);
    res.status(500).json({ error: 'Failed to send RFP emails' });
  }
});

// GET /api/rfps/:id/proposals - get all proposals for an RFP
router.get('/:id/proposals', async (req, res) => {
  try {
    const rfpId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(rfpId)) {
      return res.status(400).json({ error: 'Invalid RFP ID' });
    }
    const proposals = await Proposal.find({ rfp: rfpId }).populate('vendor', 'name email');
    res.json(proposals);
  } catch (err) {
    console.error('Error fetching proposals:', err);
    res.status(500).json({ error: 'Failed to fetch proposals' });
  }
});

// GET /api/rfps/:id/check - check for new vendor responses (fetch emails and parse)
router.get('/:id/check', async (req, res) => {
  try {
    const rfpId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(rfpId)) {
      return res.status(400).json({ error: 'Invalid RFP ID' });
    }
    const rfp = await Rfp.findById(rfpId);
    if (!rfp) {
      return res.status(404).json({ error: 'RFP not found' });
    }
    // Fetch new unread emails for this RFP
    const emails = await emailService.fetchResponsesForRfp(rfp.number);
    const newProposals = [];
    for (let email of emails) {
      if (!email.text) {
        // Skip if no text content (e.g., email has only an attachment)
        continue;
      }
      const vendor = await Vendor.findOne({ email: email.from.toLowerCase() });
      if (!vendor) {
        console.warn('Received response from unknown vendor:', email.from);
        continue;
      }
      // Avoid duplicate proposals from same vendor for this RFP
      let proposal = await Proposal.findOne({ rfp: rfpId, vendor: vendor._id });
      if (proposal) {
        continue; // if already exists, skip (could update instead if desired)
      }
      // Use AI to parse the vendor's proposal content
      const parsed = await aiService.parseVendorProposal(email.text);
      proposal = new Proposal({
        rfp: rfpId,
        vendor: vendor._id,
        price: parsed.price !== undefined ? Number(parsed.price) : undefined,
        currency: parsed.currency || rfp.currency || 'USD',
        delivery_time: parsed.delivery_time || '',
        payment_terms: parsed.payment_terms || '',
        warranty: parsed.warranty || '',
        raw_text: email.text
      });
      await proposal.save();
      newProposals.push(proposal);
    }
    // Return all proposals (including any new ones)
    const allProposals = await Proposal.find({ rfp: rfpId }).populate('vendor', 'name email');
    res.json(allProposals);
  } catch (err) {
    console.error('Error checking email responses:', err);
    res.status(500).json({ error: 'Failed to retrieve responses' });
  }
});

// GET /api/rfps/:id/recommendation - get AI recommendation for best proposal
router.get('/:id/recommendation', async (req, res) => {
  try {
    const rfpId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(rfpId)) {
      return res.status(400).json({ error: 'Invalid RFP ID' });
    }
    const rfp = await Rfp.findById(rfpId);
    if (!rfp) {
      return res.status(404).json({ error: 'RFP not found' });
    }
    const proposals = await Proposal.find({ rfp: rfpId }).populate('vendor', 'name email');
    if (proposals.length === 0) {
      return res.status(400).json({ error: 'No proposals to compare' });
    }
    const recommendationText = await aiService.generateRecommendation(rfp, proposals);
    res.json({ recommendation: recommendationText });
  } catch (err) {
    console.error('Error generating recommendation:', err);
    res.status(500).json({ error: 'Failed to generate recommendation' });
  }
});

module.exports = router;
