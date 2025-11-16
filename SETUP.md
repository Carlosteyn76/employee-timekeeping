# Quick Setup Guide

## Prerequisites
- Node.js (v16+)
- MongoDB (local or cloud)
- Git

## 1. Install Dependencies
```bash
npm install
npm run install-all
```

## 2. Environment Setup
The `.env` file is already created in the server directory with default values:
- Default admin: `admin` / `admin123`
- MongoDB: `mongodb://localhost:27017/timekeeping`
- Port: `5000`

## 3. Start MongoDB
Make sure MongoDB is running on your system.

## 4. Run the Application
```bash
npm run dev
```

This starts both frontend (http://localhost:3001) and backend (http://localhost:5000).

## 5. Login
- Open http://localhost:3001
- Login with: `admin` / `admin123`
- Create employees and activities through the admin interface

## Cloud Deployment

### Railway (Recommended)
1. Push to GitHub
2. Connect to Railway
3. Add MongoDB service
4. Set environment variables
5. Deploy

### Render
1. Push to GitHub
2. Use the included `render.yaml`
3. Deploy via Render dashboard

## Default Data
The app automatically creates:
- Admin user (admin/admin123)
- Default activities (Development, Testing, Documentation, Meetings, Research, Other)

**Change the admin password immediately after first login!**
