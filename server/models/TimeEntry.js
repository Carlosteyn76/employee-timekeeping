const mongoose = require('mongoose');

const timeEntrySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  activity: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Activity',
    required: true
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date
  },
  status: {
    type: String,
    enum: ['running', 'paused', 'completed', 'stopped'],
    default: 'running'
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  pausedDuration: {
    type: Number,
    default: 0 // in milliseconds
  },
  pausedAt: {
    type: Date
  },
  totalDuration: {
    type: Number,
    default: 0 // in milliseconds
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Calculate total duration when entry is completed
timeEntrySchema.methods.calculateDuration = function() {
  if (this.endTime && this.startTime) {
    const totalTime = this.endTime.getTime() - this.startTime.getTime();
    this.totalDuration = Math.max(0, totalTime - this.pausedDuration);
  }
  return this.totalDuration;
};

// Update the updatedAt field before saving
timeEntrySchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for efficient queries
timeEntrySchema.index({ user: 1, createdAt: -1 });
timeEntrySchema.index({ activity: 1, createdAt: -1 });
timeEntrySchema.index({ status: 1 });

module.exports = mongoose.model('TimeEntry', timeEntrySchema);
