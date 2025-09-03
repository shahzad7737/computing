const express = require('express');
const AbsentRemark = require('../models/AbsentRemark');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Add a remark for absent student
router.post('/remark', authenticate, authorize('admin', 'teacher', 'coordinator'), async (req, res) => {
  try {
    console.log(req.body)
    const { student, classId, date, remark } = req.body;

    if (!student || !classId || !date || !remark) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const newRemark = new AbsentRemark({
      student,
      class: classId,
      date,
      remark
    });

    await newRemark.save();
    res.status(201).json(newRemark);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
// GET /api/absentees/call-log?date=YYYY-MM-DD
router.get('/call-log', authenticate, authorize('admin', 'teacher', 'coordinator'), async (req, res) => {
  try {
    const { date } = req.query;

    // if no date provided, use today
    const queryDate = date ? new Date(date) : new Date();
    queryDate.setHours(0, 0, 0, 0);

    const nextDate = new Date(queryDate);
    nextDate.setDate(queryDate.getDate() + 1);

    const remarks = await AbsentRemark.find({
      date: { $gte: queryDate, $lt: nextDate }
    })
      .populate('student', 'name rollNo cellNo')
      .populate('class', 'name');

    res.json(remarks);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
