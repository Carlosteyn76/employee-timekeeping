import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { timeEntriesAPI, reportsAPI } from '../utils/api';
import { formatDuration, formatDateTime, getStatusColor, formatStatus } from '../utils/formatters';
import { Clock, Activity, CheckCircle, Square, Play, Pause } from 'lucide-react';
import LoadingSpinner from './common/LoadingSpinner';
import LiveTimer from './common/LiveTimer';
import socketService from '../utils/socket';

const Dashboard = () => {
  const { user } = useAuth();
  const [runningEntries, setRunningEntries] = useState([]);
  const [dailySummary, setDailySummary] = useState(null);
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
      const [runningResponse, dailyResponse] = await Promise.all([
        timeEntriesAPI.getRunning(),
        reportsAPI.getDailySummary(),
      ]);

      setRunningEntries(runningResponse.data);
      setDailySummary(dailyResponse.data);
      setError('');
    } catch (err) {
      console.error('Dashboard fetch error:', err);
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
      case 'stopped':
        return <Square className="h-4 w-4 text-gray-600" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-blue-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading dashboard..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.username}!
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Here's your activity overview for today
        </p>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* Quick Stats */}
      {dailySummary && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Clock className="h-8 w-8 text-primary-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Time Today
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {dailySummary.totalDurationFormatted}
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Activity className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Active Tasks
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {runningEntries.length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircle className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Entries
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {dailySummary.totalEntries}
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Square className="h-8 w-8 text-purple-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Activities
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {dailySummary.activities.length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Currently Running Activities */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900">Currently Active</h2>
          {runningEntries.length > 0 && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
              {runningEntries.length} active
            </span>
          )}
        </div>

        {runningEntries.length === 0 ? (
          <div className="text-center py-8">
            <Clock className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No active tasks</h3>
            <p className="mt-1 text-sm text-gray-500">
              Start tracking your time by going to the Time Tracking page
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {runningEntries.map((entry) => (
              <div
                key={entry._id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  {getStatusIcon(entry.status)}
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {entry.activity.name}
                    </p>
                    <div className="flex items-center space-x-3">
                      <p className="text-xs text-gray-500">
                        Started: {formatDateTime(entry.startTime)}
                      </p>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-3 w-3 text-gray-400" />
                        <LiveTimer 
                          startTime={entry.startTime}
                          pausedDuration={entry.pausedDuration || 0}
                          status={entry.status}
                          className="text-primary-600 font-medium text-xs"
                        />
                      </div>
                    </div>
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

      {/* Today's Activity Summary */}
      {dailySummary && dailySummary.activities.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Today's Activities</h2>
          <div className="space-y-3">
            {dailySummary.activities.map((activity, index) => (
              <div key={index} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">{activity.name}</p>
                  <p className="text-xs text-gray-500">
                    {activity.entries} {activity.entries === 1 ? 'entry' : 'entries'}
                    {activity.completed > 0 && ` • ${activity.completed} completed`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {activity.durationFormatted}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
