// Offline functionality and service worker utilities

const CACHE_NAME = 'timekeeper-v1';
const API_CACHE_NAME = 'timekeeper-api-v1';

// Check if the app is online
export const isOnline = () => {
  return navigator.onLine;
};

// Store data in localStorage for offline access
export const storeOfflineData = (key, data) => {
  try {
    localStorage.setItem(`offline_${key}`, JSON.stringify({
      data,
      timestamp: Date.now()
    }));
  } catch (error) {
    console.error('Failed to store offline data:', error);
  }
};

// Retrieve data from localStorage
export const getOfflineData = (key) => {
  try {
    const stored = localStorage.getItem(`offline_${key}`);
    if (stored) {
      const parsed = JSON.parse(stored);
      return parsed.data;
    }
  } catch (error) {
    console.error('Failed to retrieve offline data:', error);
  }
  return null;
};

// Store pending actions for when back online
export const storePendingAction = (action) => {
  try {
    const pending = JSON.parse(localStorage.getItem('pending_actions') || '[]');
    pending.push({
      ...action,
      id: Date.now().toString(),
      timestamp: Date.now()
    });
    localStorage.setItem('pending_actions', JSON.stringify(pending));
  } catch (error) {
    console.error('Failed to store pending action:', error);
  }
};

// Get all pending actions
export const getPendingActions = () => {
  try {
    return JSON.parse(localStorage.getItem('pending_actions') || '[]');
  } catch (error) {
    console.error('Failed to get pending actions:', error);
    return [];
  }
};

// Remove a pending action
export const removePendingAction = (actionId) => {
  try {
    const pending = getPendingActions();
    const filtered = pending.filter(action => action.id !== actionId);
    localStorage.setItem('pending_actions', JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to remove pending action:', error);
  }
};

// Clear all pending actions
export const clearPendingActions = () => {
  try {
    localStorage.removeItem('pending_actions');
  } catch (error) {
    console.error('Failed to clear pending actions:', error);
  }
};

// Sync pending actions when back online
export const syncPendingActions = async (api) => {
  if (!isOnline()) return;

  const pendingActions = getPendingActions();
  const syncResults = [];

  for (const action of pendingActions) {
    try {
      let result;
      
      switch (action.type) {
        case 'START_TIME_ENTRY':
          result = await api.timeEntriesAPI.start(action.data);
          break;
        case 'PAUSE_TIME_ENTRY':
          result = await api.timeEntriesAPI.pause(action.data.id);
          break;
        case 'RESUME_TIME_ENTRY':
          result = await api.timeEntriesAPI.resume(action.data.id);
          break;
        case 'STOP_TIME_ENTRY':
          result = await api.timeEntriesAPI.stop(action.data.id, action.data.notes);
          break;
        case 'COMPLETE_TIME_ENTRY':
          result = await api.timeEntriesAPI.complete(action.data.id, action.data.notes);
          break;
        case 'UPDATE_NOTES':
          result = await api.timeEntriesAPI.updateNotes(action.data.id, action.data.notes);
          break;
        default:
          console.warn('Unknown action type:', action.type);
          continue;
      }

      syncResults.push({ action, success: true, result });
      removePendingAction(action.id);
    } catch (error) {
      console.error('Failed to sync action:', action, error);
      syncResults.push({ action, success: false, error });
    }
  }

  return syncResults;
};

// Register service worker for offline functionality
export const registerServiceWorker = () => {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((registration) => {
          console.log('SW registered: ', registration);
        })
        .catch((registrationError) => {
          console.log('SW registration failed: ', registrationError);
        });
    });
  }
};

// Listen for online/offline events
export const setupOfflineListeners = (onOnline, onOffline) => {
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  
  // Return cleanup function
  return () => {
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
  };
};
