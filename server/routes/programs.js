const express = require('express');
const Program = require('../models/Program');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Get all programs
router.get('/', authenticate, async (req, res) => {
  try {
    const programs = await Program.find({ isActive: true }).sort({ name: 1 });
    res.json(programs);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create program
router.post('/', authenticate, authorize('admin', 'coordinator'), async (req, res) => {
  try {
    const program = new Program(req.body);
    await program.save();
    res.status(201).json(program);
  } catch (error) {
    res.status(400).json({ message: 'Error creating program', error: error.message });
  }
});

// Update program
router.put('/:id', authenticate, authorize('admin', 'coordinator'), async (req, res) => {
  try {
    const program = await Program.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!program) {
      return res.status(404).json({ message: 'Program not found' });
    }

    res.json(program);
  } catch (error) {
    res.status(400).json({ message: 'Error updating program', error: error.message });
  }
});

// Delete program
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const program = await Program.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!program) {
      return res.status(404).json({ message: 'Program not found' });
    }

    res.json({ message: 'Program deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;