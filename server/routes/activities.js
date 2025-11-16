const express = require('express');
const Activity = require('../models/Activity');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// Get all active activities (all authenticated users)
router.get('/', auth, async (req, res) => {
  try {
    const activities = await Activity.find({ isActive: true })
      .populate('createdBy', 'username')
      .sort({ name: 1 });
    
    res.json(activities);
  } catch (error) {
    console.error('Get activities error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all activities including inactive (admin only)
router.get('/all', adminAuth, async (req, res) => {
  try {
    const activities = await Activity.find()
      .populate('createdBy', 'username')
      .sort({ createdAt: -1 });
    
    res.json(activities);
  } catch (error) {
    console.error('Get all activities error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new activity (admin only)
router.post('/', adminAuth, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ message: 'Activity name is required' });
    }

    // Check if activity already exists
    const existingActivity = await Activity.findOne({ 
      name: name.trim(),
      isActive: true 
    });
    if (existingActivity) {
      return res.status(400).json({ message: 'Activity with this name already exists' });
    }

    const activity = new Activity({
      name: name.trim(),
      description: description?.trim() || '',
      createdBy: req.user._id
    });

    await activity.save();
    await activity.populate('createdBy', 'username');
    
    res.status(201).json(activity);
  } catch (error) {
    console.error('Create activity error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update activity (admin only)
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const { name, description, isActive } = req.body;
    const activityId = req.params.id;

    const activity = await Activity.findById(activityId);
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    if (name) {
      // Check if new name already exists
      const existingActivity = await Activity.findOne({ 
        name: name.trim(),
        _id: { $ne: activityId },
        isActive: true
      });
      if (existingActivity) {
        return res.status(400).json({ message: 'Activity with this name already exists' });
      }
      activity.name = name.trim();
    }

    if (description !== undefined) activity.description = description.trim();
    if (typeof isActive === 'boolean') activity.isActive = isActive;

    await activity.save();
    await activity.populate('createdBy', 'username');
    
    res.json(activity);
  } catch (error) {
    console.error('Update activity error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete activity (admin only)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const activityId = req.params.id;

    const activity = await Activity.findById(activityId);
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    // Instead of hard delete, mark as inactive
    activity.isActive = false;
    await activity.save();

    res.json({ message: 'Activity deactivated successfully' });
  } catch (error) {
    console.error('Delete activity error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
