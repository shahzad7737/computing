const mongoose = require('mongoose');
const AbsentRemarkSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  class: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: true
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  remark: {
    type: String,
    enum: [
      'Bad Health Issue',
      'Family Death',
      'Parent\'s Illness',
      'Urgent work',
      'Out of City',
      'Job Meeting',
      'Job Issue',
      'Family Marriage',
      'Other'
    ],
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('AbsentRemark', AbsentRemarkSchema);