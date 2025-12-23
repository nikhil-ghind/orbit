/**
 * Sync context provider
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import SyncCoordinator from '../services/sync/SyncCoordinator';
import { useAuth } from './AuthContext';

interface SyncContextType {
  isSyncing: boolean;
  lastSyncTime: Date | null;
  sync: () => Promise<void>;
}

const SyncContext = createContext<SyncContextType | undefined>(undefined);

interface SyncProviderProps {
  children: ReactNode;
}

export const SyncProvider: React.FC<SyncProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  const sync = useCallback(async () => {
    try {
      setIsSyncing(true);

      await SyncCoordinator.sync(user?.id);

      const status = SyncCoordinator.getSyncStatus();
      setLastSyncTime(status.lastSyncTime);

      console.log('[SyncContext] Sync successful');
    } catch (error) {
      console.error('[SyncContext] Sync error:', error);
      throw error;
    } finally {
      setIsSyncing(false);
    }
  }, [user?.id]);

  return (
    <SyncContext.Provider
      value={{
        isSyncing,
        lastSyncTime,
        sync,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
};

export const useSync = () => {
  const context = useContext(SyncContext);

  if (context === undefined) {
    throw new Error('useSync must be used within a SyncProvider');
  }

  return context;
};
