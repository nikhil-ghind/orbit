/**
 * Habit database operations
 */

import { getDatabase } from './init';
import { Habit, HabitEntry } from '../../types/entities';
import { generateUUID, getCurrentTimestamp } from './utils';
import { addToOutbox } from './outbox';
import NotificationService from '../notifications/NotificationService';

/**
 * Get all habits for a user
 */
export const getHabits = (userId: string, includeDeleted = false): Habit[] => {
  const db = getDatabase();

  let query = `
    SELECT * FROM habits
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
    console.error('[DB] Error fetching habits:', error);
    return [];
  }
};

/**
 * Get a single habit by ID
 */
export const getHabitById = (id: string): Habit | null => {
  const db = getDatabase();

  try {
    const result = db.execute(
      'SELECT * FROM habits WHERE id = ? LIMIT 1',
      [id]
    );

    return result.rows?._array[0] || null;
  } catch (error) {
    console.error('[DB] Error fetching habit:', error);
    return null;
  }
};

/**
 * Create a new habit
 */
export const createHabit = (
  habitData: Omit<Habit, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>
): Habit => {
  const db = getDatabase();

  const id = generateUUID();
  const now = getCurrentTimestamp();

  const newHabit: Habit = {
    id,
    created_at: now,
    updated_at: now,
    deleted_at: undefined,
    ...habitData,
  };

  try {
    db.execute(
      `INSERT INTO habits (
        id, user_id, name, description, reminder_time,
        color, icon, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newHabit.id,
        newHabit.user_id,
        newHabit.name,
        newHabit.description || null,
        newHabit.reminder_time || null,
        newHabit.color || null,
        newHabit.icon || null,
        newHabit.created_at,
        newHabit.updated_at,
        newHabit.deleted_at || null,
      ]
    );

    // Add to outbox for sync
    addToOutbox('habits', 'upsert', newHabit.id, newHabit);

    // Schedule notification if reminder is set
    NotificationService.scheduleHabitNotification(newHabit);

    console.log('[DB] Habit created:', newHabit.id);

    return newHabit;
  } catch (error) {
    console.error('[DB] Error creating habit:', error);
    throw error;
  }
};

/**
 * Update an existing habit
 */
export const updateHabit = (id: string, updates: Partial<Habit>): Habit | null => {
  const db = getDatabase();

  const habit = getHabitById(id);
  if (!habit) {
    console.error('[DB] Habit not found:', id);
    return null;
  }

  const now = getCurrentTimestamp();
  const updatedHabit: Habit = {
    ...habit,
    ...updates,
    id: habit.id,
    user_id: habit.user_id,
    updated_at: now,
  };

  try {
    db.execute(
      `UPDATE habits SET
        name = ?,
        description = ?,
        reminder_time = ?,
        color = ?,
        icon = ?,
        updated_at = ?,
        deleted_at = ?
      WHERE id = ?`,
      [
        updatedHabit.name,
        updatedHabit.description || null,
        updatedHabit.reminder_time || null,
        updatedHabit.color || null,
        updatedHabit.icon || null,
        updatedHabit.updated_at,
        updatedHabit.deleted_at || null,
        id,
      ]
    );

    // Add to outbox for sync
    addToOutbox('habits', 'upsert', updatedHabit.id, updatedHabit);

    // Update notification (will cancel if deleted or no reminder)
    NotificationService.scheduleHabitNotification(updatedHabit);

    console.log('[DB] Habit updated:', id);

    return updatedHabit;
  } catch (error) {
    console.error('[DB] Error updating habit:', error);
    throw error;
  }
};

/**
 * Delete a habit (soft delete)
 */
export const deleteHabit = (id: string): boolean => {
  const db = getDatabase();

  const habit = getHabitById(id);
  if (!habit) {
    return false;
  }

  const now = getCurrentTimestamp();

  try {
    db.execute(
      'UPDATE habits SET deleted_at = ?, updated_at = ? WHERE id = ?',
      [now, now, id]
    );

    // Add to outbox for sync
    addToOutbox('habits', 'delete', id, { ...habit, deleted_at: now, updated_at: now });

    // Cancel notification
    NotificationService.cancelHabitNotification(id);

    console.log('[DB] Habit deleted:', id);

    return true;
  } catch (error) {
    console.error('[DB] Error deleting habit:', error);
    throw error;
  }
};

/**
 * Get habit entries for a specific habit
 */
export const getHabitEntries = (
  habitId: string,
  startDate?: string,
  endDate?: string
): HabitEntry[] => {
  const db = getDatabase();

  let query = `
    SELECT * FROM habit_entries
    WHERE habit_id = ? AND deleted_at IS NULL
  `;

  const params: any[] = [habitId];

  if (startDate) {
    query += ' AND entry_date >= ?';
    params.push(startDate);
  }

  if (endDate) {
    query += ' AND entry_date <= ?';
    params.push(endDate);
  }

  query += ' ORDER BY entry_date DESC';

  try {
    const result = db.execute(query, params);
    return result.rows?._array || [];
  } catch (error) {
    console.error('[DB] Error fetching habit entries:', error);
    return [];
  }
};

/**
 * Get habit entry for a specific date
 */
export const getHabitEntryByDate = (
  habitId: string,
  date: string
): HabitEntry | null => {
  const db = getDatabase();

  try {
    const result = db.execute(
      'SELECT * FROM habit_entries WHERE habit_id = ? AND entry_date = ? AND deleted_at IS NULL LIMIT 1',
      [habitId, date]
    );

    return result.rows?._array[0] || null;
  } catch (error) {
    console.error('[DB] Error fetching habit entry:', error);
    return null;
  }
};

/**
 * Create or update a habit entry
 */
export const upsertHabitEntry = (
  userId: string,
  habitId: string,
  date: string,
  completed: boolean,
  notes?: string
): HabitEntry => {
  const db = getDatabase();

  const existing = getHabitEntryByDate(habitId, date);
  const now = getCurrentTimestamp();

  if (existing) {
    // Update existing entry
    const updatedEntry: HabitEntry = {
      ...existing,
      completed,
      notes: notes || existing.notes,
      updated_at: now,
    };

    try {
      db.execute(
        'UPDATE habit_entries SET completed = ?, notes = ?, updated_at = ? WHERE id = ?',
        [completed ? 1 : 0, notes || null, now, existing.id]
      );

      // Add to outbox for sync
      addToOutbox('habit_entries', 'upsert', updatedEntry.id, updatedEntry);

      console.log('[DB] Habit entry updated:', existing.id);

      return updatedEntry;
    } catch (error) {
      console.error('[DB] Error updating habit entry:', error);
      throw error;
    }
  } else {
    // Create new entry
    const id = generateUUID();
    const newEntry: HabitEntry = {
      id,
      user_id: userId,
      habit_id: habitId,
      entry_date: date,
      completed,
      notes,
      created_at: now,
      updated_at: now,
      deleted_at: undefined,
    };

    try {
      db.execute(
        `INSERT INTO habit_entries (
          id, user_id, habit_id, entry_date, completed,
          notes, created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newEntry.id,
          newEntry.user_id,
          newEntry.habit_id,
          newEntry.entry_date,
          newEntry.completed ? 1 : 0,
          newEntry.notes || null,
          newEntry.created_at,
          newEntry.updated_at,
          newEntry.deleted_at || null,
        ]
      );

      // Add to outbox for sync
      addToOutbox('habit_entries', 'upsert', newEntry.id, newEntry);

      console.log('[DB] Habit entry created:', newEntry.id);

      return newEntry;
    } catch (error) {
      console.error('[DB] Error creating habit entry:', error);
      throw error;
    }
  }
};

/**
 * Upsert a habit entry (used by sync)
 */
export const upsertHabitEntryFromSync = (entry: HabitEntry): void => {
  const db = getDatabase();

  const existing = db.execute(
    'SELECT * FROM habit_entries WHERE id = ? LIMIT 1',
    [entry.id]
  );

  const existingEntry = existing.rows?._array[0];

  if (existingEntry) {
    // Update if incoming is newer
    if (new Date(entry.updated_at) > new Date(existingEntry.updated_at)) {
      try {
        db.execute(
          `UPDATE habit_entries SET
            user_id = ?,
            habit_id = ?,
            entry_date = ?,
            completed = ?,
            notes = ?,
            created_at = ?,
            updated_at = ?,
            deleted_at = ?
          WHERE id = ?`,
          [
            entry.user_id,
            entry.habit_id,
            entry.entry_date,
            entry.completed ? 1 : 0,
            entry.notes || null,
            entry.created_at,
            entry.updated_at,
            entry.deleted_at || null,
            entry.id,
          ]
        );

        console.log('[DB] Habit entry upserted (updated):', entry.id);
      } catch (error) {
        console.error('[DB] Error upserting habit entry:', error);
        throw error;
      }
    }
  } else {
    // Insert new entry
    try {
      db.execute(
        `INSERT INTO habit_entries (
          id, user_id, habit_id, entry_date, completed,
          notes, created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          entry.id,
          entry.user_id,
          entry.habit_id,
          entry.entry_date,
          entry.completed ? 1 : 0,
          entry.notes || null,
          entry.created_at,
          entry.updated_at,
          entry.deleted_at || null,
        ]
      );

      console.log('[DB] Habit entry upserted (inserted):', entry.id);
    } catch (error) {
      console.error('[DB] Error upserting habit entry:', error);
      throw error;
    }
  }
};

/**
 * Upsert a habit (used by sync)
 */
export const upsertHabit = (habit: Habit): void => {
  const db = getDatabase();

  const existing = getHabitById(habit.id);

  if (existing) {
    // Update if incoming is newer
    if (new Date(habit.updated_at) > new Date(existing.updated_at)) {
      try {
        db.execute(
          `UPDATE habits SET
            user_id = ?,
            name = ?,
            description = ?,
            reminder_time = ?,
            color = ?,
            icon = ?,
            created_at = ?,
            updated_at = ?,
            deleted_at = ?
          WHERE id = ?`,
          [
            habit.user_id,
            habit.name,
            habit.description || null,
            habit.reminder_time || null,
            habit.color || null,
            habit.icon || null,
            habit.created_at,
            habit.updated_at,
            habit.deleted_at || null,
            habit.id,
          ]
        );

        console.log('[DB] Habit upserted (updated):', habit.id);
      } catch (error) {
        console.error('[DB] Error upserting habit:', error);
        throw error;
      }
    }
  } else {
    // Insert new habit
    try {
      db.execute(
        `INSERT INTO habits (
          id, user_id, name, description, reminder_time,
          color, icon, created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          habit.id,
          habit.user_id,
          habit.name,
          habit.description || null,
          habit.reminder_time || null,
          habit.color || null,
          habit.icon || null,
          habit.created_at,
          habit.updated_at,
          habit.deleted_at || null,
        ]
      );

      console.log('[DB] Habit upserted (inserted):', habit.id);
    } catch (error) {
      console.error('[DB] Error upserting habit:', error);
      throw error;
    }
  }
};
