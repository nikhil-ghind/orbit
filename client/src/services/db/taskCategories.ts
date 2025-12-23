/**
 * Task categories database operations
 */

import { getDatabase } from './init';
import { TaskCategory } from '../../types/entities';
import { generateUUID, getCurrentTimestamp } from './utils';
import { addToOutbox } from './outbox';

/**
 * Get all task categories for a user
 */
export const getTaskCategories = (userId: string, includeDeleted = false): TaskCategory[] => {
  const db = getDatabase();

  let query = `
    SELECT * FROM task_categories
    WHERE user_id = ?
  `;

  if (!includeDeleted) {
    query += ' AND deleted_at IS NULL';
  }

  query += ' ORDER BY created_at ASC';

  try {
    const result = db.execute(query, [userId]);
    return result.rows?._array || [];
  } catch (error) {
    console.error('[DB] Error fetching task categories:', error);
    return [];
  }
};

/**
 * Get a single task category by ID
 */
export const getTaskCategoryById = (id: string): TaskCategory | null => {
  const db = getDatabase();

  try {
    const result = db.execute(
      'SELECT * FROM task_categories WHERE id = ? LIMIT 1',
      [id]
    );

    return result.rows?._array[0] || null;
  } catch (error) {
    console.error('[DB] Error fetching task category:', error);
    return null;
  }
};

/**
 * Create a new task category
 */
export const createTaskCategory = (
  categoryData: Omit<TaskCategory, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>
): TaskCategory => {
  const db = getDatabase();

  const id = generateUUID();
  const now = getCurrentTimestamp();

  const newCategory: TaskCategory = {
    id,
    created_at: now,
    updated_at: now,
    deleted_at: undefined,
    ...categoryData,
  };

  try {
    db.execute(
      `INSERT INTO task_categories (
        id, user_id, name, color, icon,
        created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newCategory.id,
        newCategory.user_id,
        newCategory.name,
        newCategory.color || null,
        newCategory.icon || null,
        newCategory.created_at,
        newCategory.updated_at,
        newCategory.deleted_at || null,
      ]
    );

    // Add to outbox for sync
    addToOutbox('task_categories', 'upsert', newCategory.id, newCategory);

    console.log('[DB] Task category created:', newCategory.id);

    return newCategory;
  } catch (error) {
    console.error('[DB] Error creating task category:', error);
    throw error;
  }
};

/**
 * Update an existing task category
 */
export const updateTaskCategory = (id: string, updates: Partial<TaskCategory>): TaskCategory | null => {
  const db = getDatabase();

  const category = getTaskCategoryById(id);
  if (!category) {
    console.error('[DB] Task category not found:', id);
    return null;
  }

  const now = getCurrentTimestamp();
  const updatedCategory: TaskCategory = {
    ...category,
    ...updates,
    id: category.id,
    user_id: category.user_id,
    updated_at: now,
  };

  try {
    db.execute(
      `UPDATE task_categories SET
        name = ?,
        color = ?,
        icon = ?,
        updated_at = ?,
        deleted_at = ?
      WHERE id = ?`,
      [
        updatedCategory.name,
        updatedCategory.color || null,
        updatedCategory.icon || null,
        updatedCategory.updated_at,
        updatedCategory.deleted_at || null,
        id,
      ]
    );

    // Add to outbox for sync
    addToOutbox('task_categories', 'upsert', updatedCategory.id, updatedCategory);

    console.log('[DB] Task category updated:', id);

    return updatedCategory;
  } catch (error) {
    console.error('[DB] Error updating task category:', error);
    throw error;
  }
};

/**
 * Delete a task category (soft delete)
 */
export const deleteTaskCategory = (id: string): boolean => {
  const db = getDatabase();

  const category = getTaskCategoryById(id);
  if (!category) {
    return false;
  }

  const now = getCurrentTimestamp();

  try {
    db.execute(
      'UPDATE task_categories SET deleted_at = ?, updated_at = ? WHERE id = ?',
      [now, now, id]
    );

    // Add to outbox for sync
    addToOutbox('task_categories', 'delete', id, { ...category, deleted_at: now, updated_at: now });

    console.log('[DB] Task category deleted:', id);

    return true;
  } catch (error) {
    console.error('[DB] Error deleting task category:', error);
    throw error;
  }
};

/**
 * Upsert a task category (used by sync)
 */
export const upsertTaskCategory = (category: TaskCategory): void => {
  const db = getDatabase();

  const existing = getTaskCategoryById(category.id);

  if (existing) {
    // Update if incoming is newer
    if (new Date(category.updated_at) > new Date(existing.updated_at)) {
      try {
        db.execute(
          `UPDATE task_categories SET
            user_id = ?,
            name = ?,
            color = ?,
            icon = ?,
            created_at = ?,
            updated_at = ?,
            deleted_at = ?
          WHERE id = ?`,
          [
            category.user_id,
            category.name,
            category.color || null,
            category.icon || null,
            category.created_at,
            category.updated_at,
            category.deleted_at || null,
            category.id,
          ]
        );

        console.log('[DB] Task category upserted (updated):', category.id);
      } catch (error) {
        console.error('[DB] Error upserting task category:', error);
        throw error;
      }
    }
  } else {
    // Insert new category
    try {
      db.execute(
        `INSERT INTO task_categories (
          id, user_id, name, color, icon,
          created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          category.id,
          category.user_id,
          category.name,
          category.color || null,
          category.icon || null,
          category.created_at,
          category.updated_at,
          category.deleted_at || null,
        ]
      );

      console.log('[DB] Task category upserted (inserted):', category.id);
    } catch (error) {
      console.error('[DB] Error upserting task category:', error);
      throw error;
    }
  }
};
