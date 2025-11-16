import React, { useState, useEffect } from 'react';
import { activitiesAPI } from '../../utils/api';
import { formatDateTime } from '../../utils/formatters';
import { Plus, Edit, Trash2, Activity, Eye, EyeOff } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import Modal from '../common/Modal';

const AdminActivities = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isActive: true,
  });

  useEffect(() => {
    fetchActivities();
  }, []);

  const fetchActivities = async () => {
    try {
      setLoading(true);
      const response = await activitiesAPI.getAllAdmin();
      setActivities(response.data);
      setError('');
    } catch (err) {
      console.error('Fetch activities error:', err);
      setError('Failed to load activities');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateActivity = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setError('Activity name is required');
      return;
    }

    try {
      setActionLoading({ create: true });
      await activitiesAPI.create({
        name: formData.name.trim(),
        description: formData.description.trim(),
      });
      
      setShowCreateModal(false);
      resetForm();
      fetchActivities();
      setError('');
    } catch (err) {
      console.error('Create activity error:', err);
      setError(err.response?.data?.message || 'Failed to create activity');
    } finally {
      setActionLoading({});
    }
  };

  const handleUpdateActivity = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setError('Activity name is required');
      return;
    }

    try {
      setActionLoading({ update: true });
      await activitiesAPI.update(selectedActivity._id, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        isActive: formData.isActive,
      });
      
      setShowEditModal(false);
      setSelectedActivity(null);
      resetForm();
      fetchActivities();
      setError('');
    } catch (err) {
      console.error('Update activity error:', err);
      setError(err.response?.data?.message || 'Failed to update activity');
    } finally {
      setActionLoading({});
    }
  };

  const handleDeleteActivity = async (activityId) => {
    if (!window.confirm('Are you sure you want to deactivate this activity? It will no longer be available for new time entries.')) {
      return;
    }

    try {
      setActionLoading({ [activityId]: 'delete' });
      await activitiesAPI.delete(activityId);
      fetchActivities();
      setError('');
    } catch (err) {
      console.error('Delete activity error:', err);
      setError(err.response?.data?.message || 'Failed to deactivate activity');
    } finally {
      setActionLoading({});
    }
  };

  const openEditModal = (activity) => {
    setSelectedActivity(activity);
    setFormData({
      name: activity.name,
      description: activity.description || '',
      isActive: activity.isActive,
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      isActive: true,
    });
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    
    if (error) setError('');
  };

  if (loading) {
    return <LoadingSpinner text="Loading activities..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Activities</h1>
          <p className="mt-1 text-sm text-gray-600">
            Create and manage activities that employees can track time for
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Activity
        </button>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* Activities Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {activities.map((activity) => (
          <div
            key={activity._id}
            className={`card relative ${!activity.isActive ? 'opacity-60' : ''}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center">
                <Activity className={`h-8 w-8 ${activity.isActive ? 'text-primary-600' : 'text-gray-400'}`} />
                <div className="ml-3">
                  <h3 className="text-lg font-medium text-gray-900">
                    {activity.name}
                  </h3>
                  <p className="text-sm text-gray-500">
                    Created {formatDateTime(activity.createdAt, 'MMM DD, YYYY')}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-1">
                {activity.isActive ? (
                  <Eye className="h-4 w-4 text-green-500" title="Active" />
                ) : (
                  <EyeOff className="h-4 w-4 text-red-500" title="Inactive" />
                )}
              </div>
            </div>

            {activity.description && (
              <p className="mt-3 text-sm text-gray-600">
                {activity.description}
              </p>
            )}

            <div className="mt-4 flex items-center justify-between">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                activity.isActive 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {activity.isActive ? 'Active' : 'Inactive'}
              </span>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => openEditModal(activity)}
                  disabled={actionLoading[activity._id]}
                  className="text-primary-600 hover:text-primary-900"
                  title="Edit activity"
                >
                  <Edit className="h-4 w-4" />
                </button>
                {activity.isActive && (
                  <button
                    onClick={() => handleDeleteActivity(activity._id)}
                    disabled={actionLoading[activity._id]}
                    className="text-red-600 hover:text-red-900"
                    title="Deactivate activity"
                  >
                    {actionLoading[activity._id] === 'delete' ? (
                      <LoadingSpinner size="small" text="" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="mt-3 text-xs text-gray-500">
              Created by: {activity.createdBy?.username || 'Unknown'}
            </div>
          </div>
        ))}
      </div>

      {activities.length === 0 && (
        <div className="text-center py-12">
          <Activity className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No activities</h3>
          <p className="mt-1 text-sm text-gray-500">
            Get started by creating your first activity
          </p>
          <div className="mt-6">
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Activity
            </button>
          </div>
        </div>
      )}

      {/* Create Activity Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          resetForm();
          setError('');
        }}
        title="Create New Activity"
      >
        <form onSubmit={handleCreateActivity} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700">
              Activity Name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="input mt-1"
              placeholder="e.g., Development, Testing, Documentation"
              required
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700">
              Description (optional)
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleChange}
              className="input mt-1"
              placeholder="Brief description of this activity..."
            />
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => {
                setShowCreateModal(false);
                resetForm();
                setError('');
              }}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading.create}
              className="btn btn-primary"
            >
              {actionLoading.create ? (
                <LoadingSpinner size="small" text="" />
              ) : (
                'Create Activity'
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Activity Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedActivity(null);
          resetForm();
          setError('');
        }}
        title="Edit Activity"
      >
        <form onSubmit={handleUpdateActivity} className="space-y-4">
          <div>
            <label htmlFor="editName" className="block text-sm font-medium text-gray-700">
              Activity Name
            </label>
            <input
              type="text"
              id="editName"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="input mt-1"
              required
            />
          </div>

          <div>
            <label htmlFor="editDescription" className="block text-sm font-medium text-gray-700">
              Description (optional)
            </label>
            <textarea
              id="editDescription"
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleChange}
              className="input mt-1"
              placeholder="Brief description of this activity..."
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="isActive"
              name="isActive"
              checked={formData.isActive}
              onChange={handleChange}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
              Active (available for time tracking)
            </label>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => {
                setShowEditModal(false);
                setSelectedActivity(null);
                resetForm();
                setError('');
              }}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading.update}
              className="btn btn-primary"
            >
              {actionLoading.update ? (
                <LoadingSpinner size="small" text="" />
              ) : (
                'Update Activity'
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminActivities;
