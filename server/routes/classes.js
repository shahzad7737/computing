const express = require('express');
const Class = require('../models/Class');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Get all classes
router.get('/', authenticate, async (req, res) => {
  try {
    let query = { isActive: true };
    
    // If teacher, only show assigned classes
    if (req.user.role === 'teacher') {
      query.teacher = req.user.teacherId;
    }

    const classes = await Class.find(query)
      .populate('program')
      .populate('semester')
      .populate('session')
      .populate('teacher')
      .populate('students')
      .sort({ name: 1 });
    
    res.json(classes);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get class by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const classData = await Class.findById(req.params.id)
      .populate('program')
      .populate('semester')
      .populate('session')
      .populate('teacher')
      .populate('students');
    
    if (!classData) {
      return res.status(404).json({ message: 'Class not found' });
    }

    res.json(classData);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create class
router.post('/', authenticate, authorize('admin', 'coordinator'), async (req, res) => {
  try {
    const classData = new Class(req.body);
    await classData.save();
    
    // Update teacher's assigned classes
    if (classData.teacher) {
      await Teacher.findByIdAndUpdate(
        classData.teacher,
        { $addToSet: { assignedClasses: classData._id } }
      );
    }

    const populatedClass = await Class.findById(classData._id)
      .populate('program')
      .populate('semester')
      .populate('session')
      .populate('teacher')
      .populate('students');
    
    res.status(201).json(populatedClass);
  } catch (error) {
    res.status(400).json({ message: 'Error creating class', error: error.message });
  }
});

// Update class
router.put('/:id', authenticate, authorize('admin', 'coordinator'), async (req, res) => {
  try {
    const oldClass = await Class.findById(req.params.id);
    
    const classData = await Class.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
    .populate('program')
    .populate('semester')
    .populate('session')
    .populate('teacher')
    .populate('students');

    if (!classData) {
      return res.status(404).json({ message: 'Class not found' });
    }

    // Update teacher assignments
    if (oldClass.teacher && oldClass.teacher.toString() !== classData.teacher?.toString()) {
      await Teacher.findByIdAndUpdate(
        oldClass.teacher,
        { $pull: { assignedClasses: classData._id } }
      );
    }

    if (classData.teacher) {
      await Teacher.findByIdAndUpdate(
        classData.teacher,
        { $addToSet: { assignedClasses: classData._id } }
      );
    }

    res.json(classData);
  } catch (error) {
    res.status(400).json({ message: 'Error updating class', error: error.message });
  }
});

// Delete class
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const classData = await Class.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!classData) {
      return res.status(404).json({ message: 'Class not found' });
    }

    res.json({ message: 'Class deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;