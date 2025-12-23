/**
 * Task database operations
 */

import { getDatabase } from './init';
import { Task } from '../../types/entities';
import { generateUUID, getCurrentTimestamp } from './utils';
import { addToOutbox } from './outbox';
import NotificationService from '../notifications/NotificationService';

/**
 * Get all tasks for a user
 */
export const getTasks = (userId: string, includeDeleted = false): Task[] => {
  const db = getDatabase();

  let query = `
    SELECT * FROM tasks
    WHERE user_id = ?
  `;

  if (!includeDeleted) {
    query += ' AND deleted_at IS NULL';
  }

  query += ' ORDER BY sort_order ASC, created_at DESC';

  try {
    const result = db.execute(query, [userId]);
    return result.rows?._array || [];
  } catch (error) {
    console.error('[DB] Error fetching tasks:', error);
    return [];
  }
};

/**
 * Get a single task by ID
 */
export const getTaskById = (id: string): Task | null => {
  const db = getDatabase();

  try {
    const result = db.execute(
      'SELECT * FROM tasks WHERE id = ? LIMIT 1',
      [id]
    );

    return result.rows?._array[0] || null;
  } catch (error) {
    console.error('[DB] Error fetching task:', error);
    return null;
  }
};

/**
 * Create a new task
 */
export const createTask = (
  taskData: Omit<Task, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>
): Task => {
  const db = getDatabase();

  const id = generateUUID();
  const now = getCurrentTimestamp();

  const newTask: Task = {
    id,
    created_at: now,
    updated_at: now,
    deleted_at: undefined,
    ...taskData,
  };

  try {
    db.execute(
      `INSERT INTO tasks (
        id, user_id, category_id, title, description,
        due_date, reminder_time, completed_at, sort_order,
        created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newTask.id,
        newTask.user_id,
        newTask.category_id || null,
        newTask.title,
        newTask.description || null,
        newTask.due_date || null,
        newTask.reminder_time || null,
        newTask.completed_at || null,
        newTask.sort_order || null,
        newTask.created_at,
        newTask.updated_at,
        newTask.deleted_at || null,
      ]
    );

    // Add to outbox for sync
    addToOutbox('tasks', 'upsert', newTask.id, newTask);

    // Schedule notification if reminder is set
    NotificationService.scheduleTaskNotification(newTask);

    console.log('[DB] Task created:', newTask.id);

    return newTask;
  } catch (error) {
    console.error('[DB] Error creating task:', error);
    throw error;
  }
};

/**
 * Update an existing task
 */
export const updateTask = (id: string, updates: Partial<Task>): Task | null => {
  const db = getDatabase();

  const task = getTaskById(id);
  if (!task) {
    console.error('[DB] Task not found:', id);
    return null;
  }

  const now = getCurrentTimestamp();
  const updatedTask: Task = {
    ...task,
    ...updates,
    id: task.id, // Ensure ID doesn't change
    user_id: task.user_id, // Ensure user_id doesn't change
    updated_at: now,
  };

  try {
    db.execute(
      `UPDATE tasks SET
        category_id = ?,
        title = ?,
        description = ?,
        due_date = ?,
        reminder_time = ?,
        completed_at = ?,
        sort_order = ?,
        updated_at = ?,
        deleted_at = ?
      WHERE id = ?`,
      [
        updatedTask.category_id || null,
        updatedTask.title,
        updatedTask.description || null,
        updatedTask.due_date || null,
        updatedTask.reminder_time || null,
        updatedTask.completed_at || null,
        updatedTask.sort_order || null,
        updatedTask.updated_at,
        updatedTask.deleted_at || null,
        id,
      ]
    );

    // Add to outbox for sync
    addToOutbox('tasks', 'upsert', updatedTask.id, updatedTask);

    // Update notification (will cancel if completed or no reminder)
    NotificationService.scheduleTaskNotification(updatedTask);

    console.log('[DB] Task updated:', id);

    return updatedTask;
  } catch (error) {
    console.error('[DB] Error updating task:', error);
    throw error;
  }
};

/**
 * Delete a task (soft delete)
 */
export const deleteTask = (id: string): boolean => {
  const db = getDatabase();

  const task = getTaskById(id);
  if (!task) {
    return false;
  }

  const now = getCurrentTimestamp();

  try {
    db.execute(
      'UPDATE tasks SET deleted_at = ?, updated_at = ? WHERE id = ?',
      [now, now, id]
    );

    // Add to outbox for sync
    addToOutbox('tasks', 'delete', id, { ...task, deleted_at: now, updated_at: now });

    // Cancel notification
    NotificationService.cancelTaskNotification(id);

    console.log('[DB] Task deleted:', id);

    return true;
  } catch (error) {
    console.error('[DB] Error deleting task:', error);
    throw error;
  }
};

/**
 * Toggle task completion
 */
export const toggleTaskComplete = (id: string): Task | null => {
  const task = getTaskById(id);
  if (!task) {
    return null;
  }

  const isCompleted = !!task.completed_at;
  const now = getCurrentTimestamp();

  return updateTask(id, {
    completed_at: isCompleted ? undefined : now,
  });
};

/**
 * Upsert a task (used by sync)
 */
export const upsertTask = (task: Task): void => {
  const db = getDatabase();

  const existing = getTaskById(task.id);

  if (existing) {
    // Update if incoming is newer
    if (new Date(task.updated_at) > new Date(existing.updated_at)) {
      try {
        db.execute(
          `UPDATE tasks SET
            user_id = ?,
            category_id = ?,
            title = ?,
            description = ?,
            due_date = ?,
            reminder_time = ?,
            completed_at = ?,
            sort_order = ?,
            created_at = ?,
            updated_at = ?,
            deleted_at = ?
          WHERE id = ?`,
          [
            task.user_id,
            task.category_id || null,
            task.title,
            task.description || null,
            task.due_date || null,
            task.reminder_time || null,
            task.completed_at || null,
            task.sort_order || null,
            task.created_at,
            task.updated_at,
            task.deleted_at || null,
            task.id,
          ]
        );

        console.log('[DB] Task upserted (updated):', task.id);
      } catch (error) {
        console.error('[DB] Error upserting task:', error);
        throw error;
      }
    }
  } else {
    // Insert new task
    try {
      db.execute(
        `INSERT INTO tasks (
          id, user_id, category_id, title, description,
          due_date, reminder_time, completed_at, sort_order,
          created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          task.id,
          task.user_id,
          task.category_id || null,
          task.title,
          task.description || null,
          task.due_date || null,
          task.reminder_time || null,
          task.completed_at || null,
          task.sort_order || null,
          task.created_at,
          task.updated_at,
          task.deleted_at || null,
        ]
      );

      console.log('[DB] Task upserted (inserted):', task.id);
    } catch (error) {
      console.error('[DB] Error upserting task:', error);
      throw error;
    }
  }
};
