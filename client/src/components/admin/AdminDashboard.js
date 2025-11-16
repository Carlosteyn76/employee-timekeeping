import React, { useState, useEffect } from 'react';
import { reportsAPI } from '../../utils/api';
import { formatDuration, formatDateTime, getStatusColor, formatStatus } from '../../utils/formatters';
import { Users, Clock, Activity, TrendingUp, Play, Pause } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import socketService from '../../utils/socket';

const AdminDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [usersSummary, setUsersSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
    
    // Set up socket listeners for real-time updates
    const handleTimeEntryUpdate = () => {
      fetchDashboardData();
    };

    socketService.onTimeEntryStarted(handleTimeEntryUpdate);
    socketService.onTimeEntryPaused(handleTimeEntryUpdate);
    socketService.onTimeEntryResumed(handleTimeEntryUpdate);
    socketService.onTimeEntryStopped(handleTimeEntryUpdate);
    socketService.onTimeEntryCompleted(handleTimeEntryUpdate);
    socketService.onTimeEntryAutoPaused(handleTimeEntryUpdate);

    return () => {
      socketService.off('timeEntryStarted', handleTimeEntryUpdate);
      socketService.off('timeEntryPaused', handleTimeEntryUpdate);
      socketService.off('timeEntryResumed', handleTimeEntryUpdate);
      socketService.off('timeEntryStopped', handleTimeEntryUpdate);
      socketService.off('timeEntryCompleted', handleTimeEntryUpdate);
      socketService.off('timeEntryAutoPaused', handleTimeEntryUpdate);
    };
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [dashboardResponse, usersResponse] = await Promise.all([
        reportsAPI.getDashboard(),
        reportsAPI.getUsersSummary(),
      ]);

      setDashboardData(dashboardResponse.data);
      setUsersSummary(usersResponse.data);
      setError('');
    } catch (err) {
      console.error('Admin dashboard fetch error:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'running':
        return <Play className="h-4 w-4 text-green-600" />;
      case 'paused':
        return <Pause className="h-4 w-4 text-yellow-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading admin dashboard..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Real-time overview of employee activities and system metrics
        </p>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* Quick Stats */}
      {dashboardData && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-8 w-8 text-primary-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Active Users
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {dashboardData.todaySummary.activeUsers}
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Clock className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Time Today
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {dashboardData.todaySummary.totalDurationFormatted}
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Activity className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Active Tasks
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {dashboardData.activeEntries.length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <TrendingUp className="h-8 w-8 text-purple-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Completed Today
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {dashboardData.todaySummary.completedToday}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Real-time Active Tasks */}
      {dashboardData && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-gray-900">Real-time Activity</h2>
            {dashboardData.activeEntries.length > 0 && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                {dashboardData.activeEntries.length} active
              </span>
            )}
          </div>

          {dashboardData.activeEntries.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No active tasks</h3>
              <p className="mt-1 text-sm text-gray-500">
                No employees are currently tracking time
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {dashboardData.activeEntries.map((entry) => (
                <div
                  key={entry._id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(entry.status)}
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {entry.user.username}
                      </p>
                      <p className="text-sm text-gray-600">
                        {entry.activity.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        Started: {formatDateTime(entry.startTime)}
                      </p>
                      {entry.notes && (
                        <p className="text-xs text-gray-600 mt-1">
                          {entry.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                        entry.status
                      )}`}
                    >
                      {formatStatus(entry.status)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Employee Summary */}
      {usersSummary && (
        <div className="card">
          <h2 className="text-lg font-medium text-gray-900 mb-4">
            Employee Summary ({usersSummary.startDate} - {usersSummary.endDate})
          </h2>
          
          {usersSummary.users.length === 0 ? (
            <p className="text-sm text-gray-500">No employee data available</p>
          ) : (
            <div className="space-y-4">
              {usersSummary.users.map((user) => (
                <div
                  key={user.userId}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-medium text-gray-900">
                        {user.username}
                      </h3>
                      <span className="text-sm font-medium text-gray-900">
                        {user.totalDurationFormatted}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {user.totalEntries} {user.totalEntries === 1 ? 'entry' : 'entries'}
                    </p>
                    {user.topActivities.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-gray-600">Top activities:</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {user.topActivities.map((activity, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-800"
                            >
                              {activity.name} ({activity.count})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
