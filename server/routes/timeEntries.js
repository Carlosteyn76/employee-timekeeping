const express = require('express');
const moment = require('moment-timezone');
const TimeEntry = require('../models/TimeEntry');
const Activity = require('../models/Activity');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// Get user's time entries
router.get('/', auth, async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;
    const userId = req.user._id;

    let query = { user: userId };

    // Date filtering
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Status filtering
    if (status) query.status = status;

    const timeEntries = await TimeEntry.find(query)
      .populate('activity', 'name description')
      .populate('user', 'username')
      .sort({ createdAt: -1 });

    res.json(timeEntries);
  } catch (error) {
    console.error('Get time entries error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all time entries (admin only)
router.get('/all', adminAuth, async (req, res) => {
  try {
    const { startDate, endDate, userId, status } = req.query;

    let query = {};

    // User filtering
    if (userId) query.user = userId;

    // Date filtering
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Status filtering
    if (status) query.status = status;

    const timeEntries = await TimeEntry.find(query)
      .populate('activity', 'name description')
      .populate('user', 'username')
      .sort({ createdAt: -1 });

    res.json(timeEntries);
  } catch (error) {
    console.error('Get all time entries error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get currently active activities for user (running, paused, stopped)
router.get('/running', auth, async (req, res) => {
  try {
    const runningEntries = await TimeEntry.find({
      user: req.user._id,
      status: { $in: ['running', 'paused', 'stopped'] }
    })
    .populate('activity', 'name description')
    .sort({ createdAt: -1 });

    res.json(runningEntries);
  } catch (error) {
    console.error('Get running entries error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Start new time entry
router.post('/start', auth, async (req, res) => {
  try {
    const { activityId, notes } = req.body;

    if (!activityId) {
      return res.status(400).json({ message: 'Activity ID is required' });
    }

    // Verify activity exists and is active
    const activity = await Activity.findOne({ _id: activityId, isActive: true });
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found or inactive' });
    }

    const timeEntry = new TimeEntry({
      user: req.user._id,
      activity: activityId,
      startTime: new Date(),
      notes: notes?.trim() || '',
      status: 'running'
    });

    await timeEntry.save();
    await timeEntry.populate('activity', 'name description');
    await timeEntry.populate('user', 'username');

    // Emit real-time update
    req.app.get('io').emit('timeEntryStarted', {
      userId: req.user._id,
      username: req.user.username,
      timeEntry
    });

    res.status(201).json(timeEntry);
  } catch (error) {
    console.error('Start time entry error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Pause time entry
router.put('/:id/pause', auth, async (req, res) => {
  try {
    const { notes } = req.body;
    
    const timeEntry = await TimeEntry.findOne({
      _id: req.params.id,
      user: req.user._id,
      status: 'running'
    });

    if (!timeEntry) {
      return res.status(404).json({ message: 'Running time entry not found' });
    }

    timeEntry.status = 'paused';
    timeEntry.pausedAt = new Date();
    if (notes) timeEntry.notes = notes.trim();
    await timeEntry.save();
    await timeEntry.populate('activity', 'name description');

    // Emit real-time update
    req.app.get('io').emit('timeEntryPaused', {
      userId: req.user._id,
      username: req.user.username,
      timeEntry
    });

    res.json(timeEntry);
  } catch (error) {
    console.error('Pause time entry error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Resume time entry
router.put('/:id/resume', auth, async (req, res) => {
  try {
    const timeEntry = await TimeEntry.findOne({
      _id: req.params.id,
      user: req.user._id,
      status: { $in: ['paused', 'stopped'] }
    });

    if (!timeEntry) {
      return res.status(404).json({ message: 'Paused or stopped time entry not found' });
    }

    // Add paused duration
    if (timeEntry.pausedAt) {
      const pausedDuration = new Date().getTime() - timeEntry.pausedAt.getTime();
      timeEntry.pausedDuration += pausedDuration;
    }

    timeEntry.status = 'running';
    timeEntry.pausedAt = null;
    await timeEntry.save();
    await timeEntry.populate('activity', 'name description');

    // Emit real-time update
    req.app.get('io').emit('timeEntryResumed', {
      userId: req.user._id,
      username: req.user.username,
      timeEntry
    });

    res.json(timeEntry);
  } catch (error) {
    console.error('Resume time entry error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Stop time entry
router.put('/:id/stop', auth, async (req, res) => {
  try {
    const { notes } = req.body;
    
    const timeEntry = await TimeEntry.findOne({
      _id: req.params.id,
      user: req.user._id,
      status: { $in: ['running', 'paused'] }
    });

    if (!timeEntry) {
      return res.status(404).json({ message: 'Active time entry not found' });
    }

    // If it was paused, add the final paused duration
    if (timeEntry.status === 'paused' && timeEntry.pausedAt) {
      const pausedDuration = new Date().getTime() - timeEntry.pausedAt.getTime();
      timeEntry.pausedDuration += pausedDuration;
    }

    timeEntry.endTime = new Date();
    timeEntry.status = 'stopped';
    if (notes) timeEntry.notes = notes.trim();
    timeEntry.calculateDuration();
    
    await timeEntry.save();
    await timeEntry.populate('activity', 'name description');

    // Emit real-time update
    req.app.get('io').emit('timeEntryStopped', {
      userId: req.user._id,
      username: req.user.username,
      timeEntry
    });

    res.json(timeEntry);
  } catch (error) {
    console.error('Stop time entry error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Complete time entry
router.put('/:id/complete', auth, async (req, res) => {
  try {
    const { notes } = req.body;
    
    const timeEntry = await TimeEntry.findOne({
      _id: req.params.id,
      user: req.user._id,
      status: { $in: ['running', 'paused'] }
    });

    if (!timeEntry) {
      return res.status(404).json({ message: 'Active time entry not found' });
    }

    // If it was paused, add the final paused duration
    if (timeEntry.status === 'paused' && timeEntry.pausedAt) {
      const pausedDuration = new Date().getTime() - timeEntry.pausedAt.getTime();
      timeEntry.pausedDuration += pausedDuration;
    }

    timeEntry.endTime = new Date();
    timeEntry.status = 'completed';
    if (notes) timeEntry.notes = notes.trim();
    timeEntry.calculateDuration();
    
    await timeEntry.save();
    await timeEntry.populate('activity', 'name description');

    // Emit real-time update
    req.app.get('io').emit('timeEntryCompleted', {
      userId: req.user._id,
      username: req.user.username,
      timeEntry
    });

    res.json(timeEntry);
  } catch (error) {
    console.error('Complete time entry error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update notes for time entry
router.put('/:id/notes', auth, async (req, res) => {
  try {
    const { notes } = req.body;
    
    const timeEntry = await TimeEntry.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!timeEntry) {
      return res.status(404).json({ message: 'Time entry not found' });
    }

    timeEntry.notes = notes?.trim() || '';
    await timeEntry.save();
    await timeEntry.populate('activity', 'name description');

    res.json(timeEntry);
  } catch (error) {
    console.error('Update notes error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
