const express = require('express');
const puppeteer = require('puppeteer');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const { authenticate, authorize } = require('../middleware/auth');
const AbsentRemark = require('../models/AbsentRemark');

const router = express.Router();

// Generate class attendance report
router.get('/class/:classId/pdf', authenticate, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const classData = await Class.findById(req.params.classId)
      .populate('program')
      .populate('semester')
      .populate('session')
      .populate('teacher')
      .populate('students');

    if (!classData) {
      return res.status(404).json({ message: 'Class not found' });
    }

    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);

    const attendanceRecords = await Attendance.find({
      class: req.params.classId,
      ...(Object.keys(dateFilter).length > 0 && { date: dateFilter })
    })
    .populate('students.student')
    .sort({ date: 1 });

    // Generate HTML for PDF
    const html = generateClassReportHTML(classData, attendanceRecords);
    
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.setContent(html);
    
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' }
    });
    
    await browser.close();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="class-${classData.name}-report.pdf"`);
    res.send(pdf);
  } catch (error) {
    res.status(500).json({ message: 'Error generating report', error: error.message });
  }
});

// Generate student semester record
router.get('/student/:studentId/semester', authenticate, async (req, res) => {
  try {
    const student = await Student.findById(req.params.studentId)
      .populate('class')
      .populate('semester')
      .populate('session');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Students can only view their own records
    if (req.user.role === 'student' && req.user.studentId?.toString() !== student._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const attendanceRecords = await Attendance.find({
      'students.student': req.params.studentId
    }).populate('class').sort({ date: 1 });

    let totalClasses = 0;
    let presentClasses = 0;
    const dateWiseAttendance = [];

    attendanceRecords.forEach(record => {
      const studentAttendance = record.students.find(
        s => s.student._id.toString() === req.params.studentId
      );
      
      if (studentAttendance) {
        totalClasses++;
        if (studentAttendance.status === 'present') {
          presentClasses++;
        }
        
        dateWiseAttendance.push({
          date: record.date,
          class: record.class.name,
          status: studentAttendance.status
        });
      }
    });

    const percentage = totalClasses > 0 ? (presentClasses / totalClasses) * 100 : 0;

    res.json({
      student,
      attendanceSummary: {
        totalClasses,
        presentClasses,
        absentClasses: totalClasses - presentClasses,
        percentage: Math.round(percentage * 100) / 100
      },
      dateWiseAttendance
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get today's absentees with phone numbers
router.get('/today-absentees', authenticate, authorize('admin', 'coordinator', 'teacher'), async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayAttendance = await Attendance.find({
      date: { $gte: today }
    })
    .populate({
      path: 'students.student',
      select: '_id name rollNo cellNo'
    })
    .populate('class','name');

    const absentees = [];
    
    todayAttendance.forEach(record => {
      record.students.forEach(studentRecord => {
        if (studentRecord.status === 'absent') {
          absentees.push({
            _id:studentRecord.student._id,
            name: studentRecord.student.name,
            rollNo: studentRecord.student.rollNo,
            cellNo: studentRecord.student.cellNo,
            classId:record.class._id,
            className: record.class.name,
            date: record.date
          });
        }
      });
    });

    res.json(absentees);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

function generateClassReportHTML(classData, attendanceRecords) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { text-align: center; margin-bottom: 30px; }
        .info { margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .present { color: green; font-weight: bold; }
        .absent { color: red; font-weight: bold; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Class Attendance Report</h1>
        <h2>${classData.name}</h2>
      </div>
      
      <div class="info">
        <p><strong>Program:</strong> ${classData.program.name}</p>
        <p><strong>Semester:</strong> ${classData.semester.name}</p>
        <p><strong>Session:</strong> ${classData.session.name}</p>
        <p><strong>Teacher:</strong> ${classData.teacher?.name || 'Not Assigned'}</p>
        <p><strong>Total Students:</strong> ${classData.students.length}</p>
        <p><strong>Report Generated:</strong> ${new Date().toLocaleDateString()}</p>
      </div>

      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Total Students</th>
            <th>Present</th>
            <th>Absent</th>
            <th>Percentage</th>
          </tr>
        </thead>
        <tbody>
          ${attendanceRecords.map(record => {
            const percentage = Math.round((record.presentCount / record.totalStudents) * 100);
            return `
              <tr>
                <td>${new Date(record.date).toLocaleDateString()}</td>
                <td>${record.totalStudents}</td>
                <td class="present">${record.presentCount}</td>
                <td class="absent">${record.absentCount}</td>
                <td>${percentage}%</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </body>
    </html>
  `;
}
// Save remark for absentee
router.post('/absentees/remark', authenticate, authorize('admin', 'coordinator', 'teacher'), async (req, res) => {
  try {
    const { studentId, classId, date, remark } = req.body;

    const record = new AbsentRemark({
      student: studentId,
      class: classId,
      date: date || new Date(),
      remark
    });

    await record.save();
    res.status(201).json(record);
  } catch (error) {
    res.status(500).json({ message: 'Error saving remark', error: error.message });
  }
});

// Fetch absentees with remarks (with date filter)
router.get('/absentees/history', authenticate, authorize('admin', 'coordinator', 'teacher'), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const filter = {};

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const history = await AbsentRemark.find(filter)
      .populate('student', 'name rollNo cellNo')
      .populate('class', 'name')
      .sort({ date: -1 });

    res.json(history);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching history', error: error.message });
  }
});

// Export to PDF
router.get('/absentees/history/pdf', authenticate, authorize('admin', 'coordinator', 'teacher'), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const filter = {};

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const history = await AbsentRemark.find(filter)
      .populate('student', 'name rollNo cellNo')
      .populate('class', 'name')
      .sort({ date: -1 });

    const html = `
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; }
          h1 { text-align: center; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background: #f4f4f4; }
        </style>
      </head>
      <body>
        <h1>Absentees Call Remarks Report</h1>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Student</th>
              <th>Roll No</th>
              <th>Class</th>
              <th>Phone</th>
              <th>Remark</th>
            </tr>
          </thead>
          <tbody>
            ${history.map(r => `
              <tr>
                <td>${new Date(r.date).toLocaleDateString()}</td>
                <td>${r.student?.name}</td>
                <td>${r.student?.rollNo}</td>
                <td>${r.class?.name}</td>
                <td>${r.student?.cellNo}</td>
                <td>${r.remark}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.setContent(html);
    const pdf = await page.pdf({ format: 'A4', printBackground: true });
    await browser.close();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="absentees-history.pdf"');
    res.send(pdf);
  } catch (error) {
    res.status(500).json({ message: 'Error generating PDF', error: error.message });
  }
});
module.exports = router;