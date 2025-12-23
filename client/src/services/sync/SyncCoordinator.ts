/**
 * SyncCoordinator - Orchestrates the sync process
 */

import OutboxProcessor from './OutboxProcessor';
import DeltaPuller from './DeltaPuller';
import NotificationService from '../notifications/NotificationService';
import { getTasks } from '../db/tasks';
import { getHabits } from '../db/habits';

export class SyncCoordinator {
  private isSyncing = false;
  private lastSyncTime: Date | null = null;

  /**
   * Perform full sync (push then pull)
   */
  async sync(userId?: string): Promise<void> {
    if (this.isSyncing) {
      console.log('[SyncCoordinator] Sync already in progress, skipping');
      return;
    }

    this.isSyncing = true;

    try {
      console.log('[SyncCoordinator] Starting sync...');

      // Step 1: Push local changes to server
      console.log('[SyncCoordinator] Step 1: Pushing local changes');
      await OutboxProcessor.process();

      // Step 2: Pull remote changes from server
      console.log('[SyncCoordinator] Step 2: Pulling remote changes');
      await DeltaPuller.pull();

      // Step 3: Reconcile notifications
      if (userId) {
        console.log('[SyncCoordinator] Step 3: Reconciling notifications');
        const tasks = getTasks(userId);
        const habits = getHabits(userId);

        await NotificationService.reconcileTaskNotifications(tasks);
        await NotificationService.reconcileHabitNotifications(habits);
      }

      this.lastSyncTime = new Date();

      console.log('[SyncCoordinator] Sync completed successfully');
    } catch (error) {
      console.error('[SyncCoordinator] Sync failed:', error);
      throw error;
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Get sync status
   */
  getSyncStatus(): {
    isSyncing: boolean;
    lastSyncTime: Date | null;
  } {
    return {
      isSyncing: this.isSyncing,
      lastSyncTime: this.lastSyncTime,
    };
  }

  /**
   * Check if sync is in progress
   */
  isCurrentlySyncing(): boolean {
    return this.isSyncing;
  }

  /**
   * Get last sync time
   */
  getLastSyncTime(): Date | null {
    return this.lastSyncTime;
  }
}

export default new SyncCoordinator();
