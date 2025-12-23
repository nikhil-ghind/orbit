/**
 * Outbox database operations for offline sync
 */

import { getDatabase } from './init';
import { OutboxEntry } from '../../types/entities';

/**
 * Add a mutation to the outbox
 */
export const addToOutbox = (
  entity: string,
  operation: 'upsert' | 'delete',
  entityId: string,
  data: Record<string, any>
): void => {
  const db = getDatabase();

  const now = new Date().toISOString();

  db.execute(
    `INSERT INTO outbox (entity, operation, entity_id, data, updated_at, synced)
     VALUES (?, ?, ?, ?, ?, 0)`,
    [entity, operation, entityId, JSON.stringify(data), now]
  );

  console.log(`[Outbox] Added ${operation} mutation for ${entity}:${entityId}`);
};

/**
 * Get all unsynced outbox entries
 */
export const getUnsyncedEntries = (): OutboxEntry[] => {
  const db = getDatabase();

  const result = db.execute(
    'SELECT * FROM outbox WHERE synced = 0 ORDER BY id ASC'
  );

  return result.rows?._array || [];
};

/**
 * Mark an outbox entry as synced
 */
export const markAsSynced = (id: number): void => {
  const db = getDatabase();

  db.execute('UPDATE outbox SET synced = 1 WHERE id = ?', [id]);

  console.log(`[Outbox] Marked entry ${id} as synced`);
};

/**
 * Delete synced outbox entries
 */
export const clearSyncedEntries = (): void => {
  const db = getDatabase();

  db.execute('DELETE FROM outbox WHERE synced = 1');

  console.log('[Outbox] Cleared synced entries');
};

/**
 * Get the sync cursor
 */
export const getSyncCursor = (): string | null => {
  const db = getDatabase();

  const result = db.execute('SELECT cursor FROM sync_cursor WHERE id = 1');

  return result.rows?._array[0]?.cursor || null;
};

/**
 * Update the sync cursor
 */
export const updateSyncCursor = (cursor: string): void => {
  const db = getDatabase();

  // Upsert cursor
  db.execute(
    `INSERT INTO sync_cursor (id, cursor) VALUES (1, ?)
     ON CONFLICT(id) DO UPDATE SET cursor = ?`,
    [cursor, cursor]
  );

  console.log(`[Outbox] Updated sync cursor: ${cursor}`);
};
