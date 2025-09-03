const express = require('express');
const Semester = require('../models/Semester');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Get all semesters
router.get('/', authenticate, async (req, res) => {
  try {
    const semesters = await Semester.find({ isActive: true })
      .populate('program')
      .sort({ number: 1 });
    res.json(semesters);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get semesters by program
router.get('/program/:programId', authenticate, async (req, res) => {
  try {
    const semesters = await Semester.find({ 
      program: req.params.programId, 
      isActive: true 
    }).sort({ number: 1 });
    res.json(semesters);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create semester
router.post('/', authenticate, authorize('admin', 'coordinator'), async (req, res) => {
  try {
    const semester = new Semester(req.body);
    await semester.save();
    
    const populatedSemester = await Semester.findById(semester._id).populate('program');
    res.status(201).json(populatedSemester);
  } catch (error) {
    res.status(400).json({ message: 'Error creating semester', error: error.message });
  }
});

// Update semester
router.put('/:id', authenticate, authorize('admin', 'coordinator'), async (req, res) => {
  try {
    const semester = await Semester.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('program');

    if (!semester) {
      return res.status(404).json({ message: 'Semester not found' });
    }

    res.json(semester);
  } catch (error) {
    res.status(400).json({ message: 'Error updating semester', error: error.message });
  }
});

// Delete semester
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const semester = await Semester.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!semester) {
      return res.status(404).json({ message: 'Semester not found' });
    }

    res.json({ message: 'Semester deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;