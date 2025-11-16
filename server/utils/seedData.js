const User = require('../models/User');
const Activity = require('../models/Activity');

const seedInitialData = async () => {
  try {
    // Check if admin user already exists
    const adminExists = await User.findOne({ role: 'admin' });
    
    if (!adminExists) {
      // Create default admin user
      const adminUser = new User({
        username: process.env.ADMIN_USERNAME || 'admin',
        password: process.env.ADMIN_PASSWORD || 'admin123',
        role: 'admin'
      });
      
      await adminUser.save();
      console.log('Default admin user created');
      
      // Create default activities
      const defaultActivities = [
        {
          name: 'Development',
          description: 'Software development and coding tasks',
          createdBy: adminUser._id
        },
        {
          name: 'Testing',
          description: 'Quality assurance and testing activities',
          createdBy: adminUser._id
        },
        {
          name: 'Documentation',
          description: 'Writing and updating documentation',
          createdBy: adminUser._id
        },
        {
          name: 'Meetings',
          description: 'Team meetings and discussions',
          createdBy: adminUser._id
        },
        {
          name: 'Research',
          description: 'Research and learning activities',
          createdBy: adminUser._id
        },
        {
          name: 'Other',
          description: 'Other miscellaneous tasks',
          createdBy: adminUser._id
        }
      ];
      
      await Activity.insertMany(defaultActivities);
      console.log('Default activities created');
    }
  } catch (error) {
    console.error('Seed data error:', error);
  }
};

module.exports = { seedInitialData };
