/**
 * Notes database operations
 */

import { getDatabase } from './init';
import { Note } from '../../types/entities';
import { generateUUID, getCurrentTimestamp } from './utils';
import { addToOutbox } from './outbox';

/**
 * Get all notes for a user
 */
export const getNotes = (userId: string, includeDeleted = false): Note[] => {
  const db = getDatabase();

  let query = `
    SELECT * FROM notes
    WHERE user_id = ?
  `;

  if (!includeDeleted) {
    query += ' AND deleted_at IS NULL';
  }

  // Pinned notes first, then by updated_at descending
  query += ' ORDER BY pinned DESC, updated_at DESC';

  try {
    const result = db.execute(query, [userId]);
    return result.rows?._array || [];
  } catch (error) {
    console.error('[DB] Error fetching notes:', error);
    return [];
  }
};

/**
 * Search notes by title or content
 */
export const searchNotes = (userId: string, searchTerm: string): Note[] => {
  const db = getDatabase();

  const query = `
    SELECT * FROM notes
    WHERE user_id = ?
    AND deleted_at IS NULL
    AND (
      title LIKE ? OR
      content LIKE ?
    )
    ORDER BY pinned DESC, updated_at DESC
  `;

  const searchPattern = `%${searchTerm}%`;

  try {
    const result = db.execute(query, [userId, searchPattern, searchPattern]);
    return result.rows?._array || [];
  } catch (error) {
    console.error('[DB] Error searching notes:', error);
    return [];
  }
};

/**
 * Get a single note by ID
 */
export const getNoteById = (id: string): Note | null => {
  const db = getDatabase();

  try {
    const result = db.execute(
      'SELECT * FROM notes WHERE id = ? LIMIT 1',
      [id]
    );

    return result.rows?._array[0] || null;
  } catch (error) {
    console.error('[DB] Error fetching note:', error);
    return null;
  }
};

/**
 * Create a new note
 */
export const createNote = (
  noteData: Omit<Note, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>
): Note => {
  const db = getDatabase();

  const id = generateUUID();
  const now = getCurrentTimestamp();

  const newNote: Note = {
    id,
    created_at: now,
    updated_at: now,
    deleted_at: undefined,
    pinned: false,
    ...noteData,
  };

  try {
    db.execute(
      `INSERT INTO notes (
        id, user_id, title, content, pinned, color,
        created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newNote.id,
        newNote.user_id,
        newNote.title,
        newNote.content || null,
        newNote.pinned ? 1 : 0,
        newNote.color || null,
        newNote.created_at,
        newNote.updated_at,
        newNote.deleted_at || null,
      ]
    );

    // Add to outbox for sync
    addToOutbox('notes', 'upsert', newNote.id, newNote);

    console.log('[DB] Note created:', newNote.id);

    return newNote;
  } catch (error) {
    console.error('[DB] Error creating note:', error);
    throw error;
  }
};

/**
 * Update an existing note
 */
export const updateNote = (id: string, updates: Partial<Note>): Note | null => {
  const db = getDatabase();

  const note = getNoteById(id);
  if (!note) {
    console.error('[DB] Note not found:', id);
    return null;
  }

  const now = getCurrentTimestamp();
  const updatedNote: Note = {
    ...note,
    ...updates,
    id: note.id,
    user_id: note.user_id,
    updated_at: now,
  };

  try {
    db.execute(
      `UPDATE notes SET
        title = ?,
        content = ?,
        pinned = ?,
        color = ?,
        updated_at = ?,
        deleted_at = ?
      WHERE id = ?`,
      [
        updatedNote.title,
        updatedNote.content || null,
        updatedNote.pinned ? 1 : 0,
        updatedNote.color || null,
        updatedNote.updated_at,
        updatedNote.deleted_at || null,
        id,
      ]
    );

    // Add to outbox for sync
    addToOutbox('notes', 'upsert', updatedNote.id, updatedNote);

    console.log('[DB] Note updated:', id);

    return updatedNote;
  } catch (error) {
    console.error('[DB] Error updating note:', error);
    throw error;
  }
};

/**
 * Delete a note (soft delete)
 */
export const deleteNote = (id: string): boolean => {
  const db = getDatabase();

  const note = getNoteById(id);
  if (!note) {
    return false;
  }

  const now = getCurrentTimestamp();

  try {
    db.execute(
      'UPDATE notes SET deleted_at = ?, updated_at = ? WHERE id = ?',
      [now, now, id]
    );

    // Add to outbox for sync
    addToOutbox('notes', 'delete', id, { ...note, deleted_at: now, updated_at: now });

    console.log('[DB] Note deleted:', id);

    return true;
  } catch (error) {
    console.error('[DB] Error deleting note:', error);
    throw error;
  }
};

/**
 * Toggle note pinned state
 */
export const toggleNotePin = (id: string): Note | null => {
  const note = getNoteById(id);
  if (!note) {
    return null;
  }

  return updateNote(id, { pinned: !note.pinned });
};

/**
 * Upsert a note (used by sync)
 */
export const upsertNote = (note: Note): void => {
  const db = getDatabase();

  const existing = getNoteById(note.id);

  if (existing) {
    // Update if incoming is newer
    if (new Date(note.updated_at) > new Date(existing.updated_at)) {
      try {
        db.execute(
          `UPDATE notes SET
            user_id = ?,
            title = ?,
            content = ?,
            pinned = ?,
            color = ?,
            created_at = ?,
            updated_at = ?,
            deleted_at = ?
          WHERE id = ?`,
          [
            note.user_id,
            note.title,
            note.content || null,
            note.pinned ? 1 : 0,
            note.color || null,
            note.created_at,
            note.updated_at,
            note.deleted_at || null,
            note.id,
          ]
        );

        console.log('[DB] Note upserted (updated):', note.id);
      } catch (error) {
        console.error('[DB] Error upserting note:', error);
        throw error;
      }
    }
  } else {
    // Insert new note
    try {
      db.execute(
        `INSERT INTO notes (
          id, user_id, title, content, pinned, color,
          created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          note.id,
          note.user_id,
          note.title,
          note.content || null,
          note.pinned ? 1 : 0,
          note.color || null,
          note.created_at,
          note.updated_at,
          note.deleted_at || null,
        ]
      );

      console.log('[DB] Note upserted (inserted):', note.id);
    } catch (error) {
      console.error('[DB] Error upserting note:', error);
      throw error;
    }
  }
};
