const express = require('express');
const Attendance = require('../models/Attendance');
const Class = require('../models/Class');
const Student = require('../models/Student');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Get attendance by class and date
router.get('/class/:classId', authenticate, async (req, res) => {
  try {
    const { date } = req.query;
    const query = { class: req.params.classId };
    
    if (date) {
      query.date = new Date(date);
    }

    const attendance = await Attendance.find(query)
      .populate('students.student')
      .populate('markedBy', 'name')
      .sort({ date: -1 });
    
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Mark attendance
router.post('/', authenticate, authorize('teacher', 'coordinator'), async (req, res) => {
  try {
    const { classId, date, students } = req.body;
    
    // Check if attendance already exists for this class and date
    const existingAttendance = await Attendance.findOne({
      class: classId,
      date: new Date(date)
    });

    if (existingAttendance) {
      return res.status(400).json({ message: 'Attendance already marked for this date' });
    }

    const presentCount = students.filter(s => s.status === 'present').length;
    const absentCount = students.filter(s => s.status === 'absent').length;

    const attendance = new Attendance({
      class: classId,
      date: new Date(date),
      students: students,
      markedBy: req.user._id,
      totalStudents: students.length,
      presentCount,
      absentCount
    });

    await attendance.save();

    // Update class total classes count
    await Class.findByIdAndUpdate(classId, {
      $inc: { totalClasses: 1 }
    });

    const populatedAttendance = await Attendance.findById(attendance._id)
      .populate('students.student')
      .populate('markedBy', 'name')
      .populate('class');
    
    res.status(201).json(populatedAttendance);
  } catch (error) {
    res.status(400).json({ message: 'Error marking attendance', error: error.message });
  }
});

// Update attendance (only for coordinators)
router.put('/:id', authenticate, authorize('coordinator'), async (req, res) => {
  try {
    const { students } = req.body;
    
    const presentCount = students.filter(s => s.status === 'present').length;
    const absentCount = students.filter(s => s.status === 'absent').length;

    const attendance = await Attendance.findByIdAndUpdate(
      req.params.id,
      {
        students,
        presentCount,
        absentCount,
        totalStudents: students.length
      },
      { new: true, runValidators: true }
    )
    .populate('students.student')
    .populate('markedBy', 'name')
    .populate('class');

    if (!attendance) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }

    res.json(attendance);
  } catch (error) {
    res.status(400).json({ message: 'Error updating attendance', error: error.message });
  }
});

// Get student attendance summary
router.get('/student/:studentId/summary', authenticate, async (req, res) => {
  try {
    const student = await Student.findById(req.params.studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Students can only view their own attendance
    if (req.user.role === 'student' && req.user.studentId?.toString() !== student._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const attendanceRecords = await Attendance.find({
      'students.student': req.params.studentId
    }).populate('class');

    let totalClasses = 0;
    let presentClasses = 0;

    attendanceRecords.forEach(record => {
      const studentAttendance = record.students.find(
        s => s.student.toString() === req.params.studentId
      );
      if (studentAttendance) {
        totalClasses++;
        if (studentAttendance.status === 'present') {
          presentClasses++;
        }
      }
    });

    const percentage = totalClasses > 0 ? (presentClasses / totalClasses) * 100 : 0;

    res.json({
      student,
      totalClasses,
      presentClasses,
      absentClasses: totalClasses - presentClasses,
      percentage: Math.round(percentage * 100) / 100,
      records: attendanceRecords
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;