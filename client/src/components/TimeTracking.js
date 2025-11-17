import React, { useState, useEffect } from 'react';
import { timeEntriesAPI, activitiesAPI } from '../utils/api';
import { formatDuration, formatDateTime, getStatusColor, formatStatus } from '../utils/formatters';
import { Play, Pause, Square, CheckCircle, Plus, Clock, MessageSquare } from 'lucide-react';
import LoadingSpinner from './common/LoadingSpinner';
import Modal from './common/Modal';
import LiveTimer from './common/LiveTimer';
import socketService from '../utils/socket';

const TimeTracking = () => {
  const [activities, setActivities] = useState([]);
  const [runningEntries, setRunningEntries] = useState([]);
  const [recentEntries, setRecentEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [error, setError] = useState('');
  const [showStartModal, setShowStartModal] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState('');
  const [notes, setNotes] = useState('');
  const [currentEntry, setCurrentEntry] = useState(null);

  useEffect(() => {
    fetchData();
    
    // Set up socket listeners for real-time updates
    const handleTimeEntryUpdate = () => {
      fetchData();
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

  const fetchData = async () => {
    try {
      setLoading(true);
      const [activitiesResponse, runningResponse, recentResponse] = await Promise.all([
        activitiesAPI.getAll(),
        timeEntriesAPI.getRunning(),
        timeEntriesAPI.getAll({ limit: 10 }),
      ]);

      setActivities(activitiesResponse.data);
      setRunningEntries(runningResponse.data);
      setRecentEntries(recentResponse.data);
      setError('');
    } catch (err) {
      console.error('Time tracking fetch error:', err);
      setError('Failed to load time tracking data');
    } finally {
      setLoading(false);
    }
  };

  const handleStartActivity = async () => {
    if (!selectedActivity) {
      setError('Please select an activity');
      return;
    }

    try {
      setActionLoading({ start: true });
      await timeEntriesAPI.start({
        activityId: selectedActivity,
        notes: notes.trim(),
      });
      
      setShowStartModal(false);
      setSelectedActivity('');
      setNotes('');
      setError('');
    } catch (err) {
      console.error('Start activity error:', err);
      setError(err.response?.data?.message || 'Failed to start activity');
    } finally {
      setActionLoading({});
    }
  };

  const handlePauseEntry = async (entryId, notes = '') => {
    try {
      setActionLoading({ [entryId]: 'pause' });
      await timeEntriesAPI.pause(entryId, notes);
      setShowNotesModal(false);
      setCurrentEntry(null);
      setNotes('');
      setError('');
    } catch (err) {
      console.error('Pause entry error:', err);
      setError(err.response?.data?.message || 'Failed to pause activity');
    } finally {
      setActionLoading({});
    }
  };

  const handleResumeEntry = async (entryId) => {
    try {
      setActionLoading({ [entryId]: 'resume' });
      await timeEntriesAPI.resume(entryId);
      setError('');
    } catch (err) {
      console.error('Resume entry error:', err);
      setError(err.response?.data?.message || 'Failed to resume activity');
    } finally {
      setActionLoading({});
    }
  };

  const handleStopEntry = async (entryId, stopNotes = '') => {
    try {
      setActionLoading({ [entryId]: 'stop' });
      await timeEntriesAPI.stop(entryId, stopNotes);
      setShowNotesModal(false);
      setCurrentEntry(null);
      setNotes('');
      setError('');
    } catch (err) {
      console.error('Stop entry error:', err);
      setError(err.response?.data?.message || 'Failed to stop activity');
    } finally {
      setActionLoading({});
    }
  };

  const handleCompleteEntry = async (entryId, completeNotes = '') => {
    try {
      setActionLoading({ [entryId]: 'complete' });
      await timeEntriesAPI.complete(entryId, completeNotes);
      setShowNotesModal(false);
      setCurrentEntry(null);
      setNotes('');
      setError('');
    } catch (err) {
      console.error('Complete entry error:', err);
      setError(err.response?.data?.message || 'Failed to complete activity');
    } finally {
      setActionLoading({});
    }
  };

  const openNotesModal = (entry, action) => {
    setCurrentEntry({ ...entry, action });
    setNotes(entry.notes || '');
    setShowNotesModal(true);
  };

  const handleNotesSubmit = () => {
    if (currentEntry.action === 'pause') {
      handlePauseEntry(currentEntry._id, notes);
    } else if (currentEntry.action === 'stop') {
      handleStopEntry(currentEntry._id, notes);
    } else if (currentEntry.action === 'complete') {
      handleCompleteEntry(currentEntry._id, notes);
    }
  };

  const getActionButton = (entry) => {
    const entryLoading = actionLoading[entry._id];
    
    if (entry.status === 'running') {
      return (
        <div className="flex space-x-2">
          <button
            onClick={() => openNotesModal(entry, 'pause')}
            disabled={!!entryLoading}
            className="btn btn-secondary text-xs"
          >
            <Pause className="h-3 w-3 mr-1" />
            Pause
          </button>
          <button
            onClick={() => openNotesModal(entry, 'stop')}
            disabled={!!entryLoading}
            className="btn btn-warning text-xs"
          >
            <Square className="h-3 w-3 mr-1" />
            Stop
          </button>
          <button
            onClick={() => openNotesModal(entry, 'complete')}
            disabled={!!entryLoading}
            className="btn btn-success text-xs"
          >
            <CheckCircle className="h-3 w-3 mr-1" />
            Complete
          </button>
        </div>
      );
    } else if (entry.status === 'paused') {
      return (
        <div className="flex space-x-2">
          <button
            onClick={() => handleResumeEntry(entry._id)}
            disabled={!!entryLoading}
            className="btn btn-primary text-xs"
          >
            {entryLoading === 'resume' ? (
              <LoadingSpinner size="small" text="" />
            ) : (
              <>
                <Play className="h-3 w-3 mr-1" />
                Resume
              </>
            )}
          </button>
          <button
            onClick={() => openNotesModal(entry, 'stop')}
            disabled={!!entryLoading}
            className="btn btn-warning text-xs"
          >
            <Square className="h-3 w-3 mr-1" />
            Stop
          </button>
          <button
            onClick={() => openNotesModal(entry, 'complete')}
            disabled={!!entryLoading}
            className="btn btn-success text-xs"
          >
            <CheckCircle className="h-3 w-3 mr-1" />
            Complete
          </button>
        </div>
      );
    } else if (entry.status === 'stopped') {
      return (
        <div className="flex space-x-2">
          <button
            onClick={() => handleResumeEntry(entry._id)}
            disabled={!!entryLoading}
            className="btn btn-primary text-xs"
          >
            {entryLoading === 'resume' ? (
              <LoadingSpinner size="small" text="" />
            ) : (
              <>
                <Play className="h-3 w-3 mr-1" />
                Resume
              </>
            )}
          </button>
          <button
            onClick={() => openNotesModal(entry, 'complete')}
            disabled={!!entryLoading}
            className="btn btn-success text-xs"
          >
            <CheckCircle className="h-3 w-3 mr-1" />
            Complete
          </button>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return <LoadingSpinner text="Loading time tracking..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Time Tracking</h1>
          <p className="mt-1 text-sm text-gray-600">
            Start, pause, and manage your work activities
          </p>
        </div>
        <button
          onClick={() => setShowStartModal(true)}
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4 mr-2" />
          Start Activity
        </button>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* Currently Running Activities */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900">Active Tasks</h2>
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
              Click "Start Activity" to begin tracking your time
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {runningEntries.map((entry) => (
              <div
                key={entry._id}
                className="border border-gray-200 rounded-lg p-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h3 className="text-sm font-medium text-gray-900">
                        {entry.activity.name}
                      </h3>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                          entry.status
                        )}`}
                      >
                        {formatStatus(entry.status)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 mt-1">
                      <p className="text-xs text-gray-500">
                        Started: {formatDateTime(entry.startTime)}
                      </p>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-3 w-3 text-gray-400" />
                        <LiveTimer 
                          startTime={entry.startTime}
                          pausedDuration={entry.pausedDuration || 0}
                          status={entry.status}
                          className="text-primary-600 font-medium"
                        />
                      </div>
                    </div>
                    {entry.notes && (
                      <p className="text-sm text-gray-600 mt-2">
                        <MessageSquare className="h-3 w-3 inline mr-1" />
                        {entry.notes}
                      </p>
                    )}
                  </div>
                  <div className="ml-4">
                    {getActionButton(entry)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Entries */}
      <div className="card">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Recent Entries</h2>
        {recentEntries.length === 0 ? (
          <p className="text-sm text-gray-500">No recent entries</p>
        ) : (
          <div className="space-y-3">
            {recentEntries.slice(0, 5).map((entry) => (
              <div
                key={entry._id}
                className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {entry.activity.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatDateTime(entry.startTime)}
                    {entry.endTime && ` - ${formatDateTime(entry.endTime)}`}
                  </p>
                  {entry.notes && (
                    <p className="text-xs text-gray-600 mt-1">
                      {entry.notes}
                    </p>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                      entry.status
                    )}`}
                  >
                    {formatStatus(entry.status)}
                  </span>
                  {entry.totalDuration > 0 && (
                    <span className="text-xs text-gray-500">
                      {formatDuration(entry.totalDuration)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Start Activity Modal */}
      <Modal
        isOpen={showStartModal}
        onClose={() => {
          setShowStartModal(false);
          setSelectedActivity('');
          setNotes('');
        }}
        title="Start New Activity"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="activity" className="block text-sm font-medium text-gray-700">
              Activity
            </label>
            <select
              id="activity"
              value={selectedActivity}
              onChange={(e) => setSelectedActivity(e.target.value)}
              className="input mt-1"
            >
              <option value="">Select an activity</option>
              {activities.map((activity) => (
                <option key={activity._id} value={activity._id}>
                  {activity.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700">
              Notes (optional)
            </label>
            <textarea
              id="notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input mt-1"
              placeholder="Add any notes about this task..."
            />
          </div>

          <div className="flex justify-end space-x-3">
            <button
              onClick={() => {
                setShowStartModal(false);
                setSelectedActivity('');
                setNotes('');
              }}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={handleStartActivity}
              disabled={actionLoading.start}
              className="btn btn-primary"
            >
              {actionLoading.start ? (
                <LoadingSpinner size="small" text="" />
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Start Activity
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Notes Modal for Stop/Complete */}
      <Modal
        isOpen={showNotesModal}
        onClose={() => {
          setShowNotesModal(false);
          setCurrentEntry(null);
          setNotes('');
        }}
        title={`${currentEntry?.action === 'complete' ? 'Complete' : 'Stop'} Activity`}
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-600">
              {currentEntry?.action === 'complete' 
                ? 'Mark this activity as completed and add any final notes.'
                : 'Stop this activity and add any notes about the work done.'
              }
            </p>
            <p className="text-sm font-medium text-gray-900 mt-2">
              Activity: {currentEntry?.activity?.name}
            </p>
          </div>

          <div>
            <label htmlFor="stopNotes" className="block text-sm font-medium text-gray-700">
              Notes
            </label>
            <textarea
              id="stopNotes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input mt-1"
              placeholder="Add notes about the work completed..."
            />
          </div>

          <div className="flex justify-end space-x-3">
            <button
              onClick={() => {
                setShowNotesModal(false);
                setCurrentEntry(null);
                setNotes('');
              }}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={handleNotesSubmit}
              disabled={actionLoading[currentEntry?._id]}
              className={`btn ${currentEntry?.action === 'complete' ? 'btn-success' : 'btn-secondary'}`}
            >
              {actionLoading[currentEntry?._id] ? (
                <LoadingSpinner size="small" text="" />
              ) : (
                <>
                  {currentEntry?.action === 'complete' ? (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  ) : (
                    <Square className="h-4 w-4 mr-2" />
                  )}
                  {currentEntry?.action === 'complete' ? 'Complete' : 'Stop'}
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TimeTracking;
