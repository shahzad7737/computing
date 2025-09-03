const express = require('express');
const Class = require('../models/Class');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Attendance = require('../models/Attendance');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

// Get dashboard statistics
router.get('/stats', authenticate, async (req, res) => {
  try {
    const totalClasses = await Class.countDocuments({ isActive: true });
    const totalStudents = await Student.countDocuments({ isActive: true });
    const totalTeachers = await Teacher.countDocuments({ isActive: true });
    
    // Get recent attendance statistics
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayAttendance = await Attendance.find({
      date: { $gte: today }
    });

    let todayPresentCount = 0;
    let todayAbsentCount = 0;
    
    todayAttendance.forEach(record => {
      todayPresentCount += record.presentCount;
      todayAbsentCount += record.absentCount;
    });

    // Get class-wise statistics
    const classStats = await Class.aggregate([
      { $match: { isActive: true } },
      {
        $lookup: {
          from: 'students',
          localField: 'students',
          foreignField: '_id',
          as: 'studentDetails'
        }
      },
      {
        $lookup: {
          from: 'attendances',
          localField: '_id',
          foreignField: 'class',
          as: 'attendanceRecords'
        }
      },
      {
        $lookup: {
          from: 'programs',
          localField: 'program',
          foreignField: '_id',
          as: 'program'
        }
      },
      {
        $lookup: {
          from: 'teachers',
          localField: 'teacher',
          foreignField: '_id',
          as: 'teacher'
        }
      },
      {
        $project: {
          name: 1,
          program: { $arrayElemAt: ['$program.name', 0] },
          teacher: { $arrayElemAt: ['$teacher.name', 0] },
          totalStudents: { $size: '$studentDetails' },
          totalClasses: { $size: '$attendanceRecords' },
          totalPresent: { $sum: '$attendanceRecords.presentCount' },
          totalAbsent: { $sum: '$attendanceRecords.absentCount' }
        }
      }
    ]);

    // Calculate percentage for each class
    const classStatsWithPercentage = classStats.map(cls => {
      const totalAttendanceEntries = cls.totalPresent + cls.totalAbsent;
      const percentage = totalAttendanceEntries > 0 
        ? Math.round((cls.totalPresent / totalAttendanceEntries) * 100 * 100) / 100
        : 0;
      
      return {
        ...cls,
        attendancePercentage: percentage
      };
    });

    res.json({
      overview: {
        totalClasses,
        totalStudents,
        totalTeachers,
        todayPresentCount,
        todayAbsentCount,
        todayTotalCount: todayPresentCount + todayAbsentCount
      },
      classStats: classStatsWithPercentage
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get teacher dashboard stats
router.get('/teacher/:teacherId', authenticate, authorize('teacher'), async (req, res) => {
  try {
    const assignedClasses = await Class.find({
      teacher: req.params.teacherId,
      isActive: true
    })
    .populate('program')
    .populate('semester')
    .populate('session')
    .populate('students');

    const classIds = assignedClasses.map(cls => cls._id);
    
    // Get attendance statistics for assigned classes
    const attendanceStats = await Attendance.aggregate([
      { $match: { class: { $in: classIds } } },
      {
        $group: {
          _id: '$class',
          totalClasses: { $sum: 1 },
          totalPresent: { $sum: '$presentCount' },
          totalAbsent: { $sum: '$absentCount' }
        }
      }
    ]);

    const classStatsMap = {};
    attendanceStats.forEach(stat => {
      classStatsMap[stat._id] = stat;
    });

    const enrichedClasses = assignedClasses.map(cls => {
      const stats = classStatsMap[cls._id] || { totalClasses: 0, totalPresent: 0, totalAbsent: 0 };
      const totalAttendanceEntries = stats.totalPresent + stats.totalAbsent;
      const percentage = totalAttendanceEntries > 0 
        ? Math.round((stats.totalPresent / totalAttendanceEntries) * 100 * 100) / 100
        : 0;

      return {
        ...cls.toObject(),
        attendanceStats: {
          ...stats,
          attendancePercentage: percentage
        }
      };
    });

    res.json({
      assignedClasses: enrichedClasses,
      totalAssignedClasses: assignedClasses.length,
      totalStudentsUnderSupervision: assignedClasses.reduce((sum, cls) => sum + cls.students.length, 0)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;