const express = require('express');
const moment = require('moment-timezone');
const TimeEntry = require('../models/TimeEntry');
const User = require('../models/User');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// Helper function to format duration
const formatDuration = (milliseconds) => {
  const hours = Math.floor(milliseconds / (1000 * 60 * 60));
  const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m`;
};

// Get daily summary for user
router.get('/daily/:date?', auth, async (req, res) => {
  try {
    const date = req.params.date || moment().format('YYYY-MM-DD');
    const startOfDay = moment(date).startOf('day').toDate();
    const endOfDay = moment(date).endOf('day').toDate();

    const timeEntries = await TimeEntry.find({
      user: req.user._id,
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    })
    .populate('activity', 'name description')
    .sort({ startTime: 1 });

    // Calculate totals by activity
    const activitySummary = {};
    let totalDuration = 0;

    timeEntries.forEach(entry => {
      const activityName = entry.activity.name;
      const duration = entry.totalDuration || 0;
      
      if (!activitySummary[activityName]) {
        activitySummary[activityName] = {
          name: activityName,
          totalDuration: 0,
          entries: 0,
          completed: 0,
          running: 0,
          paused: 0,
          stopped: 0
        };
      }
      
      activitySummary[activityName].totalDuration += duration;
      activitySummary[activityName].entries++;
      activitySummary[activityName][entry.status]++;
      totalDuration += duration;
    });

    res.json({
      date,
      totalDuration,
      totalDurationFormatted: formatDuration(totalDuration),
      totalEntries: timeEntries.length,
      activities: Object.values(activitySummary).map(activity => ({
        ...activity,
        durationFormatted: formatDuration(activity.totalDuration)
      })),
      entries: timeEntries
    });
  } catch (error) {
    console.error('Daily summary error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get weekly timesheet for user
router.get('/weekly/:weekStart?', auth, async (req, res) => {
  try {
    const weekStart = req.params.weekStart || moment().startOf('week').format('YYYY-MM-DD');
    const startOfWeek = moment(weekStart).startOf('day').toDate();
    const endOfWeek = moment(weekStart).add(6, 'days').endOf('day').toDate();

    const timeEntries = await TimeEntry.find({
      user: req.user._id,
      createdAt: { $gte: startOfWeek, $lte: endOfWeek }
    })
    .populate('activity', 'name description')
    .sort({ startTime: 1 });

    // Group by day
    const dailySummary = {};
    let totalWeekDuration = 0;

    for (let i = 0; i < 7; i++) {
      const day = moment(weekStart).add(i, 'days').format('YYYY-MM-DD');
      dailySummary[day] = {
        date: day,
        dayName: moment(day).format('dddd'),
        totalDuration: 0,
        activities: {},
        entries: []
      };
    }

    timeEntries.forEach(entry => {
      const day = moment(entry.createdAt).format('YYYY-MM-DD');
      const activityName = entry.activity.name;
      const duration = entry.totalDuration || 0;

      if (dailySummary[day]) {
        dailySummary[day].totalDuration += duration;
        dailySummary[day].entries.push(entry);
        
        if (!dailySummary[day].activities[activityName]) {
          dailySummary[day].activities[activityName] = 0;
        }
        dailySummary[day].activities[activityName] += duration;
        
        totalWeekDuration += duration;
      }
    });

    // Format durations
    Object.values(dailySummary).forEach(day => {
      day.totalDurationFormatted = formatDuration(day.totalDuration);
      day.activitiesFormatted = Object.entries(day.activities).map(([name, duration]) => ({
        name,
        duration,
        durationFormatted: formatDuration(duration)
      }));
    });

    res.json({
      weekStart,
      weekEnd: moment(weekStart).add(6, 'days').format('YYYY-MM-DD'),
      totalWeekDuration,
      totalWeekDurationFormatted: formatDuration(totalWeekDuration),
      totalEntries: timeEntries.length,
      days: Object.values(dailySummary)
    });
  } catch (error) {
    console.error('Weekly timesheet error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get custom date range report
router.get('/range', auth, async (req, res) => {
  try {
    const { startDate, endDate, userId } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'Start date and end date are required' });
    }

    // Admin can view any user's report, employees can only view their own
    const targetUserId = req.user.role === 'admin' && userId ? userId : req.user._id;

    const start = moment(startDate).startOf('day').toDate();
    const end = moment(endDate).endOf('day').toDate();

    const timeEntries = await TimeEntry.find({
      user: targetUserId,
      createdAt: { $gte: start, $lte: end }
    })
    .populate('activity', 'name description')
    .populate('user', 'username')
    .sort({ startTime: 1 });

    // Calculate summary
    const activitySummary = {};
    let totalDuration = 0;

    timeEntries.forEach(entry => {
      const activityName = entry.activity.name;
      const duration = entry.totalDuration || 0;
      
      if (!activitySummary[activityName]) {
        activitySummary[activityName] = {
          name: activityName,
          totalDuration: 0,
          entries: 0,
          completed: 0,
          running: 0,
          paused: 0,
          stopped: 0
        };
      }
      
      activitySummary[activityName].totalDuration += duration;
      activitySummary[activityName].entries++;
      activitySummary[activityName][entry.status]++;
      totalDuration += duration;
    });

    res.json({
      startDate,
      endDate,
      user: timeEntries.length > 0 ? timeEntries[0].user : null,
      totalDuration,
      totalDurationFormatted: formatDuration(totalDuration),
      totalEntries: timeEntries.length,
      activities: Object.values(activitySummary).map(activity => ({
        ...activity,
        durationFormatted: formatDuration(activity.totalDuration)
      })),
      entries: timeEntries
    });
  } catch (error) {
    console.error('Range report error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all users summary (admin only)
router.get('/users-summary', adminAuth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? moment(startDate).startOf('day').toDate() : moment().startOf('month').toDate();
    const end = endDate ? moment(endDate).endOf('day').toDate() : moment().endOf('month').toDate();

    const users = await User.find({ role: 'employee', isActive: true }).select('username');
    const usersSummary = [];

    for (const user of users) {
      const timeEntries = await TimeEntry.find({
        user: user._id,
        createdAt: { $gte: start, $lte: end }
      }).populate('activity', 'name');

      let totalDuration = 0;
      const activityCount = {};

      timeEntries.forEach(entry => {
        totalDuration += entry.totalDuration || 0;
        const activityName = entry.activity.name;
        activityCount[activityName] = (activityCount[activityName] || 0) + 1;
      });

      usersSummary.push({
        userId: user._id,
        username: user.username,
        totalDuration,
        totalDurationFormatted: formatDuration(totalDuration),
        totalEntries: timeEntries.length,
        topActivities: Object.entries(activityCount)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 3)
          .map(([name, count]) => ({ name, count }))
      });
    }

    res.json({
      startDate: moment(start).format('YYYY-MM-DD'),
      endDate: moment(end).format('YYYY-MM-DD'),
      users: usersSummary.sort((a, b) => b.totalDuration - a.totalDuration)
    });
  } catch (error) {
    console.error('Users summary error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get real-time dashboard data (admin only)
router.get('/dashboard', adminAuth, async (req, res) => {
  try {
    // Get currently active entries
    const activeEntries = await TimeEntry.find({
      status: { $in: ['running', 'paused'] }
    })
    .populate('user', 'username')
    .populate('activity', 'name description')
    .sort({ startTime: -1 });

    // Get today's summary
    const startOfDay = moment().startOf('day').toDate();
    const endOfDay = moment().endOf('day').toDate();

    const todayEntries = await TimeEntry.find({
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    })
    .populate('user', 'username')
    .populate('activity', 'name');

    const todaySummary = {
      totalEntries: todayEntries.length,
      totalDuration: todayEntries.reduce((sum, entry) => sum + (entry.totalDuration || 0), 0),
      activeUsers: new Set(activeEntries.map(entry => entry.user._id.toString())).size,
      completedToday: todayEntries.filter(entry => entry.status === 'completed').length
    };

    res.json({
      activeEntries,
      todaySummary: {
        ...todaySummary,
        totalDurationFormatted: formatDuration(todaySummary.totalDuration)
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
