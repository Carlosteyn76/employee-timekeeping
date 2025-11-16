# 🚀 START HERE - Employee Timekeeping Application

## 📋 Project Overview
Employee timekeeping application built with MERN stack (MongoDB, Express, React, Node.js) with real-time updates and comprehensive reporting.

## 🔧 Database Configuration

### MongoDB Atlas (Cloud Database)
- **Cluster**: Clustrt0
- **Username**: csteyn76_db_user
- **Password**: QIpxYdCNWym6fNBq
- **Connection String**: `mongodb+srv://csteyn76_db_user:QIpxYdCNWym6fNBq@cluster0.dalsq0i.mongodb.net/timekeeping?retryWrites=true&w=majority&appName=Cluster0`

## ⚙️ Environment Setup

### Required Environment Variables (server/.env)
```env
PORT=5000
MONGODB_URI=mongodb+srv://csteyn76_db_user:QIpxYdCNWym6fNBq@cluster0.dalsq0i.mongodb.net/timekeeping?retryWrites=true&w=majority&appName=Cluster0
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-please-use-a-long-random-string
NODE_ENV=development
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```

## 🏃‍♂️ Quick Start

### 1. Install Dependencies
```bash
npm install
npm run install-all
```

### 2. Update Environment File
Edit `server/.env` with the MongoDB connection string above.

### 3. Start Application
```bash
npm run dev
```

### 4. Access Application
- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:5000
- **Default Login**: admin / admin123

## 🔐 Default Credentials
- **Username**: admin
- **Password**: admin123
- **⚠️ IMPORTANT**: Change these credentials immediately after first login!

## 📊 Features Included
- ✅ User authentication (Admin/Employee roles)
- ✅ Time tracking (start/pause/resume/stop/complete)
- ✅ Multiple concurrent activities
- ✅ Real-time updates via WebSockets
- ✅ Auto-pause at 17:00 local time
- ✅ Daily/weekly/custom reports
- ✅ PDF export functionality
- ✅ Admin dashboard with real-time monitoring
- ✅ User and activity management
- ✅ Offline capability with sync
- ✅ Mobile-responsive design

## 🗂️ Default Activities
The system automatically creates these activities:
- Development
- Testing
- Documentation
- Meetings
- Research
- Other

## 🚨 Troubleshooting

### Common Issues
1. **MongoDB Connection**: Ensure the connection string in `.env` is correct
2. **Port Conflicts**: Frontend runs on 3001, backend on 5000
3. **Dependencies**: Run `npm run install-all` if packages are missing

### Support
- Check console logs for detailed error messages
- Ensure MongoDB Atlas cluster is running
- Verify environment variables are set correctly

## 📝 Development Notes
- Frontend: React with Tailwind CSS
- Backend: Express.js with Socket.IO
- Database: MongoDB with Mongoose ODM
- Authentication: JWT tokens
- Real-time: WebSocket connections
- Deployment: Ready for Railway, Render, or similar platforms

---
**Last Updated**: November 16, 2025
**Status**: Ready for development and testing
