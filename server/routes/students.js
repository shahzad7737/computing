const express = require('express');
const Student = require('../models/Student');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Get all students
router.get('/', authenticate, authorize('admin', 'coordinator', 'teacher'), async (req, res) => {
  try {
    const students = await Student.find({ isActive: true })
      .populate('class')
      .populate('semester')
      .populate('session')
      .sort({ name: 1 });
    
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get student by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('class')
      .populate('semester')
      .populate('session');
    
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Students can only view their own data
    if (req.user.role === 'student' && req.user.studentId?.toString() !== student._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create student
router.post('/', authenticate, authorize('admin', 'coordinator'), async (req, res) => {
  try {
    const student = new Student(req.body);
    await student.save();
    // 2. Add student to class (if class is provided in request body)
    if (student.class) {
      const ClassModel = require('../models/Class'); // import your Class model
      await ClassModel.findByIdAndUpdate(
        student.class,
        {
          $push: { students: student._id },  // push student into students array
        },
        { new: true }
      );
    }
    const populatedStudent = await Student.findById(student._id)
      .populate('class')
      .populate('semester')
      .populate('session');
    
    res.status(201).json(populatedStudent);
  } catch (error) {
    res.status(400).json({ message: 'Error creating student', error: error.message });
  }
});

// Update student
router.put('/:id', authenticate, authorize('admin', 'coordinator'), async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
    .populate('class')
    .populate('semester')
    .populate('session');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    res.status(400).json({ message: 'Error updating student', error: error.message });
  }
});

// Delete student
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;