const cron = require('node-cron');
const moment = require('moment-timezone');
const TimeEntry = require('../models/TimeEntry');

// Auto-pause all running activities at 17:00 local time
const setupAutoPause = (io) => {
  // Run every minute to check for 17:00
  cron.schedule('* * * * *', async () => {
    try {
      const now = moment();
      const hour = now.hour();
      const minute = now.minute();
      
      // Check if it's exactly 17:00
      if (hour === 17 && minute === 0) {
        console.log('Auto-pausing all running activities at 17:00');
        
        // Find all running time entries
        const runningEntries = await TimeEntry.find({ status: 'running' })
          .populate('user', 'username')
          .populate('activity', 'name');
        
        // Pause each running entry
        for (const entry of runningEntries) {
          entry.status = 'paused';
          entry.pausedAt = new Date();
          await entry.save();
          
          // Emit real-time update
          io.emit('timeEntryAutoPaused', {
            userId: entry.user._id,
            username: entry.user.username,
            timeEntry: entry
          });
        }
        
        if (runningEntries.length > 0) {
          console.log(`Auto-paused ${runningEntries.length} running activities`);
        }
      }
    } catch (error) {
      console.error('Auto-pause scheduler error:', error);
    }
  });
};

// Clean up old time entries (12 months retention)
const setupDataCleanup = () => {
  // Run daily at 2:00 AM
  cron.schedule('0 2 * * *', async () => {
    try {
      const twelveMonthsAgo = moment().subtract(12, 'months').toDate();
      
      const result = await TimeEntry.deleteMany({
        createdAt: { $lt: twelveMonthsAgo }
      });
      
      if (result.deletedCount > 0) {
        console.log(`Cleaned up ${result.deletedCount} old time entries`);
      }
    } catch (error) {
      console.error('Data cleanup scheduler error:', error);
    }
  });
};

module.exports = {
  setupAutoPause,
  setupDataCleanup
};
