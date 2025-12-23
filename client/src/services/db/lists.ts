/**
 * Lists and list items database operations
 */

import { getDatabase } from './init';
import { List, ListItem } from '../../types/entities';
import { generateUUID, getCurrentTimestamp } from './utils';
import { addToOutbox } from './outbox';

/**
 * Get all lists for a user
 */
export const getLists = (userId: string, includeDeleted = false): List[] => {
  const db = getDatabase();

  let query = `
    SELECT * FROM lists
    WHERE user_id = ?
  `;

  if (!includeDeleted) {
    query += ' AND deleted_at IS NULL';
  }

  query += ' ORDER BY created_at DESC';

  try {
    const result = db.execute(query, [userId]);
    return result.rows?._array || [];
  } catch (error) {
    console.error('[DB] Error fetching lists:', error);
    return [];
  }
};

/**
 * Get a single list by ID
 */
export const getListById = (id: string): List | null => {
  const db = getDatabase();

  try {
    const result = db.execute(
      'SELECT * FROM lists WHERE id = ? LIMIT 1',
      [id]
    );

    return result.rows?._array[0] || null;
  } catch (error) {
    console.error('[DB] Error fetching list:', error);
    return null;
  }
};

/**
 * Create a new list
 */
export const createList = (
  listData: Omit<List, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>
): List => {
  const db = getDatabase();

  const id = generateUUID();
  const now = getCurrentTimestamp();

  const newList: List = {
    id,
    created_at: now,
    updated_at: now,
    deleted_at: undefined,
    ...listData,
  };

  try {
    db.execute(
      `INSERT INTO lists (
        id, user_id, name, description, color, icon,
        created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newList.id,
        newList.user_id,
        newList.name,
        newList.description || null,
        newList.color || null,
        newList.icon || null,
        newList.created_at,
        newList.updated_at,
        newList.deleted_at || null,
      ]
    );

    // Add to outbox for sync
    addToOutbox('lists', 'upsert', newList.id, newList);

    console.log('[DB] List created:', newList.id);

    return newList;
  } catch (error) {
    console.error('[DB] Error creating list:', error);
    throw error;
  }
};

/**
 * Update an existing list
 */
export const updateList = (id: string, updates: Partial<List>): List | null => {
  const db = getDatabase();

  const list = getListById(id);
  if (!list) {
    console.error('[DB] List not found:', id);
    return null;
  }

  const now = getCurrentTimestamp();
  const updatedList: List = {
    ...list,
    ...updates,
    id: list.id,
    user_id: list.user_id,
    updated_at: now,
  };

  try {
    db.execute(
      `UPDATE lists SET
        name = ?,
        description = ?,
        color = ?,
        icon = ?,
        updated_at = ?,
        deleted_at = ?
      WHERE id = ?`,
      [
        updatedList.name,
        updatedList.description || null,
        updatedList.color || null,
        updatedList.icon || null,
        updatedList.updated_at,
        updatedList.deleted_at || null,
        id,
      ]
    );

    // Add to outbox for sync
    addToOutbox('lists', 'upsert', updatedList.id, updatedList);

    console.log('[DB] List updated:', id);

    return updatedList;
  } catch (error) {
    console.error('[DB] Error updating list:', error);
    throw error;
  }
};

/**
 * Delete a list (soft delete)
 */
export const deleteList = (id: string): boolean => {
  const db = getDatabase();

  const list = getListById(id);
  if (!list) {
    return false;
  }

  const now = getCurrentTimestamp();

  try {
    db.execute(
      'UPDATE lists SET deleted_at = ?, updated_at = ? WHERE id = ?',
      [now, now, id]
    );

    // Add to outbox for sync
    addToOutbox('lists', 'delete', id, { ...list, deleted_at: now, updated_at: now });

    console.log('[DB] List deleted:', id);

    return true;
  } catch (error) {
    console.error('[DB] Error deleting list:', error);
    throw error;
  }
};

/**
 * Get all list items for a specific list
 */
export const getListItems = (listId: string, includeDeleted = false): ListItem[] => {
  const db = getDatabase();

  let query = `
    SELECT * FROM list_items
    WHERE list_id = ?
  `;

  if (!includeDeleted) {
    query += ' AND deleted_at IS NULL';
  }

  query += ' ORDER BY sort_order ASC, created_at ASC';

  try {
    const result = db.execute(query, [listId]);
    return result.rows?._array || [];
  } catch (error) {
    console.error('[DB] Error fetching list items:', error);
    return [];
  }
};

/**
 * Get a single list item by ID
 */
export const getListItemById = (id: string): ListItem | null => {
  const db = getDatabase();

  try {
    const result = db.execute(
      'SELECT * FROM list_items WHERE id = ? LIMIT 1',
      [id]
    );

    return result.rows?._array[0] || null;
  } catch (error) {
    console.error('[DB] Error fetching list item:', error);
    return null;
  }
};

/**
 * Create a new list item
 */
export const createListItem = (
  itemData: Omit<ListItem, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>
): ListItem => {
  const db = getDatabase();

  const id = generateUUID();
  const now = getCurrentTimestamp();

  const newItem: ListItem = {
    id,
    created_at: now,
    updated_at: now,
    deleted_at: undefined,
    checked: false,
    ...itemData,
  };

  try {
    db.execute(
      `INSERT INTO list_items (
        id, user_id, list_id, content, checked, sort_order,
        created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newItem.id,
        newItem.user_id,
        newItem.list_id,
        newItem.content,
        newItem.checked ? 1 : 0,
        newItem.sort_order || null,
        newItem.created_at,
        newItem.updated_at,
        newItem.deleted_at || null,
      ]
    );

    // Add to outbox for sync
    addToOutbox('list_items', 'upsert', newItem.id, newItem);

    console.log('[DB] List item created:', newItem.id);

    return newItem;
  } catch (error) {
    console.error('[DB] Error creating list item:', error);
    throw error;
  }
};

/**
 * Update an existing list item
 */
export const updateListItem = (id: string, updates: Partial<ListItem>): ListItem | null => {
  const db = getDatabase();

  const item = getListItemById(id);
  if (!item) {
    console.error('[DB] List item not found:', id);
    return null;
  }

  const now = getCurrentTimestamp();
  const updatedItem: ListItem = {
    ...item,
    ...updates,
    id: item.id,
    user_id: item.user_id,
    list_id: item.list_id,
    updated_at: now,
  };

  try {
    db.execute(
      `UPDATE list_items SET
        content = ?,
        checked = ?,
        sort_order = ?,
        updated_at = ?,
        deleted_at = ?
      WHERE id = ?`,
      [
        updatedItem.content,
        updatedItem.checked ? 1 : 0,
        updatedItem.sort_order || null,
        updatedItem.updated_at,
        updatedItem.deleted_at || null,
        id,
      ]
    );

    // Add to outbox for sync
    addToOutbox('list_items', 'upsert', updatedItem.id, updatedItem);

    console.log('[DB] List item updated:', id);

    return updatedItem;
  } catch (error) {
    console.error('[DB] Error updating list item:', error);
    throw error;
  }
};

/**
 * Delete a list item (soft delete)
 */
export const deleteListItem = (id: string): boolean => {
  const db = getDatabase();

  const item = getListItemById(id);
  if (!item) {
    return false;
  }

  const now = getCurrentTimestamp();

  try {
    db.execute(
      'UPDATE list_items SET deleted_at = ?, updated_at = ? WHERE id = ?',
      [now, now, id]
    );

    // Add to outbox for sync
    addToOutbox('list_items', 'delete', id, { ...item, deleted_at: now, updated_at: now });

    console.log('[DB] List item deleted:', id);

    return true;
  } catch (error) {
    console.error('[DB] Error deleting list item:', error);
    throw error;
  }
};

/**
 * Toggle list item checked state
 */
export const toggleListItem = (id: string): ListItem | null => {
  const item = getListItemById(id);
  if (!item) {
    return null;
  }

  return updateListItem(id, { checked: !item.checked });
};

/**
 * Upsert a list (used by sync)
 */
export const upsertList = (list: List): void => {
  const db = getDatabase();

  const existing = getListById(list.id);

  if (existing) {
    // Update if incoming is newer
    if (new Date(list.updated_at) > new Date(existing.updated_at)) {
      try {
        db.execute(
          `UPDATE lists SET
            user_id = ?,
            name = ?,
            description = ?,
            color = ?,
            icon = ?,
            created_at = ?,
            updated_at = ?,
            deleted_at = ?
          WHERE id = ?`,
          [
            list.user_id,
            list.name,
            list.description || null,
            list.color || null,
            list.icon || null,
            list.created_at,
            list.updated_at,
            list.deleted_at || null,
            list.id,
          ]
        );

        console.log('[DB] List upserted (updated):', list.id);
      } catch (error) {
        console.error('[DB] Error upserting list:', error);
        throw error;
      }
    }
  } else {
    // Insert new list
    try {
      db.execute(
        `INSERT INTO lists (
          id, user_id, name, description, color, icon,
          created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          list.id,
          list.user_id,
          list.name,
          list.description || null,
          list.color || null,
          list.icon || null,
          list.created_at,
          list.updated_at,
          list.deleted_at || null,
        ]
      );

      console.log('[DB] List upserted (inserted):', list.id);
    } catch (error) {
      console.error('[DB] Error upserting list:', error);
      throw error;
    }
  }
};

/**
 * Upsert a list item (used by sync)
 */
export const upsertListItem = (item: ListItem): void => {
  const db = getDatabase();

  const existing = getListItemById(item.id);

  if (existing) {
    // Update if incoming is newer
    if (new Date(item.updated_at) > new Date(existing.updated_at)) {
      try {
        db.execute(
          `UPDATE list_items SET
            user_id = ?,
            list_id = ?,
            content = ?,
            checked = ?,
            sort_order = ?,
            created_at = ?,
            updated_at = ?,
            deleted_at = ?
          WHERE id = ?`,
          [
            item.user_id,
            item.list_id,
            item.content,
            item.checked ? 1 : 0,
            item.sort_order || null,
            item.created_at,
            item.updated_at,
            item.deleted_at || null,
            item.id,
          ]
        );

        console.log('[DB] List item upserted (updated):', item.id);
      } catch (error) {
        console.error('[DB] Error upserting list item:', error);
        throw error;
      }
    }
  } else {
    // Insert new item
    try {
      db.execute(
        `INSERT INTO list_items (
          id, user_id, list_id, content, checked, sort_order,
          created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.user_id,
          item.list_id,
          item.content,
          item.checked ? 1 : 0,
          item.sort_order || null,
          item.created_at,
          item.updated_at,
          item.deleted_at || null,
        ]
      );

      console.log('[DB] List item upserted (inserted):', item.id);
    } catch (error) {
      console.error('[DB] Error upserting list item:', error);
      throw error;
    }
  }
};
