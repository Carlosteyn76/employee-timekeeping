# Employee Timekeeping Application

A modern web-based employee timekeeping application built with the MERN stack (MongoDB, Express.js, React, Node.js). This application allows employees to track their work activities with real-time updates and comprehensive reporting features.

## Features

### 🔐 Authentication & Authorization
- Simple username/password authentication
- Two user roles: Admin and Employee
- Admin-only user management

### ⏱️ Time Tracking
- Start, pause, resume, stop, and complete activities
- Multiple concurrent activities per employee
- Real-time updates via WebSockets
- Automatic pausing at 17:00 local time
- Notes support for all time entries
- No time editing (prevents manipulation)

### 📊 Reporting
- Daily summaries
- Weekly timesheets
- Custom date range reports
- PDF export functionality
- Real-time admin dashboard

### 👥 User Management (Admin)
- Create and manage employee accounts
- Reset user passwords
- Activate/deactivate users
- Role management

### 🎯 Activity Management (Admin)
- Create and manage work activities
- All activities available to all employees
- Includes "Other" fallback activity
- Activate/deactivate activities

### 🔧 Technical Features
- Responsive design (mobile-friendly)
- Real-time updates
- 12-month data retention policy
- Modern UI with Tailwind CSS
- RESTful API architecture

## Tech Stack

- **Frontend**: React 18, Tailwind CSS, Lucide React Icons
- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Real-time**: Socket.IO
- **Authentication**: JWT
- **PDF Generation**: jsPDF
- **Date Handling**: Moment.js

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- npm or yarn package manager

## Installation

### 1. Clone the repository
```bash
git clone <repository-url>
cd Timekeeping
```

### 2. Install dependencies
```bash
# Install root dependencies
npm install

# Install server dependencies
npm run install-server

# Install client dependencies
npm run install-client
```

### 3. Environment Setup

Create a `.env` file in the `server` directory:
```bash
cp server/.env.example server/.env
```

Edit `server/.env` with your configuration:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/timekeeping
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
NODE_ENV=development
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```

### 4. Database Setup

Make sure MongoDB is running on your system. The application will automatically:
- Create the database and collections
- Seed initial data including default admin user and activities

## Running the Application

### Development Mode
```bash
# Run both frontend and backend concurrently
npm run dev
```

This will start:
- Backend server on http://localhost:5000
- Frontend development server on http://localhost:3000

### Production Mode
```bash
# Build the frontend
npm run build

# Start the production server
npm start
```

## Default Credentials

The application creates a default admin user:
- **Username**: admin
- **Password**: admin123

⚠️ **Important**: Change these credentials immediately after first login in production!

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh` - Refresh token

### Users (Admin only)
- `GET /api/users` - Get all users
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `POST /api/users/:id/reset-password` - Reset password

### Activities
- `GET /api/activities` - Get active activities
- `GET /api/activities/all` - Get all activities (admin)
- `POST /api/activities` - Create activity (admin)
- `PUT /api/activities/:id` - Update activity (admin)
- `DELETE /api/activities/:id` - Deactivate activity (admin)

### Time Entries
- `GET /api/time-entries` - Get user's time entries
- `GET /api/time-entries/all` - Get all time entries (admin)
- `GET /api/time-entries/running` - Get running entries
- `POST /api/time-entries/start` - Start activity
- `PUT /api/time-entries/:id/pause` - Pause entry
- `PUT /api/time-entries/:id/resume` - Resume entry
- `PUT /api/time-entries/:id/stop` - Stop entry
- `PUT /api/time-entries/:id/complete` - Complete entry

### Reports
- `GET /api/reports/daily/:date?` - Daily summary
- `GET /api/reports/weekly/:weekStart?` - Weekly timesheet
- `GET /api/reports/range` - Custom range report
- `GET /api/reports/users-summary` - Users summary (admin)
- `GET /api/reports/dashboard` - Real-time dashboard (admin)

## Deployment

### Cloud Deployment Options

1. **Railway** (Recommended for free tier)
2. **Render**
3. **Heroku**
4. **Vercel** (frontend) + **Railway/Render** (backend)

### Environment Variables for Production
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=your-mongodb-connection-string
JWT_SECRET=your-production-jwt-secret
CLIENT_URL=https://your-frontend-domain.com
```

## Project Structure

```
Timekeeping/
├── client/                 # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── contexts/       # React contexts
│   │   ├── utils/          # Utility functions
│   │   └── ...
│   └── package.json
├── server/                 # Node.js backend
│   ├── models/            # Mongoose models
│   ├── routes/            # Express routes
│   ├── middleware/        # Custom middleware
│   ├── utils/             # Utility functions
│   └── package.json
├── package.json           # Root package.json
└── README.md
```

## Features in Detail

### Time Tracking Workflow
1. Employee logs in
2. Selects an activity from the dropdown
3. Adds optional notes
4. Starts tracking time
5. Can pause/resume as needed
6. Stops or completes the activity
7. All actions are logged and tracked

### Admin Features
- **Real-time Dashboard**: See all active employees and their current activities
- **User Management**: Create, edit, deactivate users and reset passwords
- **Activity Management**: Create and manage available activities
- **Comprehensive Reports**: View detailed reports for any employee or date range

### Automatic Features
- **Auto-pause at 17:00**: All running activities automatically pause at 5 PM
- **Data Retention**: Automatically removes data older than 12 months
- **Real-time Updates**: All changes are immediately reflected across all connected clients

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- Input validation and sanitization
- CORS protection
- Helmet.js security headers

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support or questions, please create an issue in the repository or contact the development team.

---

**Note**: This application is designed for internal company use. Ensure proper security measures are in place before deploying to production.
