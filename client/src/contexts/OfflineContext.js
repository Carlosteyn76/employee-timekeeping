import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  isOnline, 
  setupOfflineListeners, 
  syncPendingActions, 
  getPendingActions,
  storePendingAction,
  storeOfflineData,
  getOfflineData
} from '../utils/offline';
import * as api from '../utils/api';

const OfflineContext = createContext();

export const OfflineProvider = ({ children }) => {
  const [online, setOnline] = useState(isOnline());
  const [pendingActions, setPendingActions] = useState([]);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    // Load pending actions on mount
    setPendingActions(getPendingActions());

    // Set up online/offline listeners
    const cleanup = setupOfflineListeners(
      () => {
        setOnline(true);
        handleOnline();
      },
      () => {
        setOnline(false);
        handleOffline();
      }
    );

    return cleanup;
  }, []);

  const handleOnline = async () => {
    console.log('Back online - syncing pending actions');
    setSyncing(true);
    
    try {
      const syncResults = await syncPendingActions(api);
      console.log('Sync results:', syncResults);
      
      // Update pending actions list
      setPendingActions(getPendingActions());
      
      // Show notification about sync results
      const successCount = syncResults.filter(r => r.success).length;
      const failureCount = syncResults.filter(r => !r.success).length;
      
      if (successCount > 0) {
        console.log(`Successfully synced ${successCount} actions`);
      }
      if (failureCount > 0) {
        console.warn(`Failed to sync ${failureCount} actions`);
      }
    } catch (error) {
      console.error('Error during sync:', error);
    } finally {
      setSyncing(false);
    }
  };

  const handleOffline = () => {
    console.log('Gone offline - enabling offline mode');
  };

  const addPendingAction = (action) => {
    storePendingAction(action);
    setPendingActions(getPendingActions());
  };

  const cacheData = (key, data) => {
    storeOfflineData(key, data);
  };

  const getCachedData = (key) => {
    return getOfflineData(key);
  };

  const value = {
    online,
    syncing,
    pendingActions: pendingActions.length,
    addPendingAction,
    cacheData,
    getCachedData,
  };

  return (
    <OfflineContext.Provider value={value}>
      {children}
    </OfflineContext.Provider>
  );
};

export const useOffline = () => {
  const context = useContext(OfflineContext);
  if (!context) {
    throw new Error('useOffline must be used within an OfflineProvider');
  }
  return context;
};
