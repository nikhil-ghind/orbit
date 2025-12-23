/**
 * OutboxProcessor - Pushes local changes to server
 */

import {
  getUnsyncedEntries,
  markAsSynced,
  clearSyncedEntries,
} from '../db/outbox';
import { pushMutations } from '../api/sync';
import { SyncMutation } from '../../types/api';
import { upsertTask } from '../db/tasks';
import { upsertTaskCategory } from '../db/taskCategories';
import { upsertHabit, upsertHabitEntryFromSync } from '../db/habits';
import { upsertList, upsertListItem } from '../db/lists';
import { upsertNote } from '../db/notes';

export class OutboxProcessor {
  /**
   * Process outbox entries and push to server
   */
  async process(): Promise<string | null> {
    try {
      // Get all unsynced entries
      const entries = getUnsyncedEntries();

      if (entries.length === 0) {
        console.log('[OutboxProcessor] No entries to sync');
        return null;
      }

      console.log(`[OutboxProcessor] Processing ${entries.length} entries`);

      // Define entity dependency order (parents before children)
      const entityOrder = [
        'task_categories',  // Must sync before tasks
        'tasks',
        'habits',           // Must sync before habit_entries
        'habit_entries',
        'lists',            // Must sync before list_items
        'list_items',
        'notes',
        'user_settings',
      ];

      // Convert outbox entries to mutations
      const mutations: SyncMutation[] = entries.map((entry) => ({
        entity: entry.entity,
        operation: entry.operation as 'upsert' | 'delete',
        id: entry.entity_id,
        data: JSON.parse(entry.data),
        updated_at: entry.updated_at,
      }));

      // Sort mutations by entity dependency order
      mutations.sort((a, b) => {
        const orderA = entityOrder.indexOf(a.entity);
        const orderB = entityOrder.indexOf(b.entity);
        return (orderA === -1 ? 999 : orderA) - (orderB === -1 ? 999 : orderB);
      });

      // Push mutations to server
      const response = await pushMutations({ mutations });

      // Process results
      for (let i = 0; i < response.results.length; i++) {
        const result = response.results[i];
        const entry = entries[i];

        if (result.status === 'accepted') {
          // Server accepted the mutation - mark as synced
          markAsSynced(entry.id);
          console.log(
            `[OutboxProcessor] Mutation accepted: ${entry.entity}:${entry.entity_id}`
          );
        } else if (result.status === 'conflict') {
          // Server has newer version - apply server version
          console.warn(
            `[OutboxProcessor] Conflict detected: ${entry.entity}:${entry.entity_id}`
          );

          if (result.server_version) {
            // Apply server version to local DB
            await this.applyServerVersion(entry.entity, result.server_version);
          }

          // Mark as synced (server version is now authoritative)
          markAsSynced(entry.id);
        } else if (result.status === 'rejected') {
          // Server rejected the mutation
          console.error(
            `[OutboxProcessor] Mutation rejected: ${entry.entity}:${entry.entity_id}`
          );

          // Mark as synced to prevent retry
          markAsSynced(entry.id);
        }
      }

      // Clean up synced entries
      clearSyncedEntries();

      console.log('[OutboxProcessor] Sync complete');

      return response.next_cursor;
    } catch (error) {
      console.error('[OutboxProcessor] Error processing outbox:', error);
      throw error;
    }
  }

  /**
   * Apply server version to local database
   */
  private async applyServerVersion(
    entity: string,
    serverData: any
  ): Promise<void> {
    try {
      switch (entity) {
        case 'tasks':
          upsertTask(serverData);
          break;
        case 'task_categories':
          upsertTaskCategory(serverData);
          break;
        case 'habits':
          upsertHabit(serverData);
          break;
        case 'habit_entries':
          upsertHabitEntryFromSync(serverData);
          break;
        case 'lists':
          upsertList(serverData);
          break;
        case 'list_items':
          upsertListItem(serverData);
          break;
        case 'notes':
          upsertNote(serverData);
          break;
        case 'user_settings':
          console.warn(`[OutboxProcessor] Upsert not implemented for user_settings`);
          break;
        default:
          console.warn(`[OutboxProcessor] Unknown entity: ${entity}`);
      }
    } catch (error) {
      console.error(
        `[OutboxProcessor] Error applying server version for ${entity}:`,
        error
      );
    }
  }
}

export default new OutboxProcessor();
