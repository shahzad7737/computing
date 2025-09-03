const express = require('express');
const Session = require('../models/Session');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Get all sessions
router.get('/', authenticate, async (req, res) => {
  try {
    const sessions = await Session.find({ isActive: true }).sort({ startYear: -1 });
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create session
router.post('/', authenticate, authorize('admin', 'coordinator'), async (req, res) => {
  try {
    const session = new Session(req.body);
    await session.save();
    res.status(201).json(session);
  } catch (error) {
    res.status(400).json({ message: 'Error creating session', error: error.message });
  }
});

// Update session
router.put('/:id', authenticate, authorize('admin', 'coordinator'), async (req, res) => {
  try {
    const session = await Session.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    res.json(session);
  } catch (error) {
    res.status(400).json({ message: 'Error updating session', error: error.message });
  }
});

// Delete session
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const session = await Session.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    res.json({ message: 'Session deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;