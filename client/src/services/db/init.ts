/**
 * Database initialization
 */

import { open, QuickSQLiteConnection } from 'react-native-quick-sqlite';
import { DB_NAME } from '../../config';
import { DB_SCHEMA } from './schema';

let db: QuickSQLiteConnection | null = null;

/**
 * Initialize the SQLite database
 */
export const initDatabase = (): QuickSQLiteConnection => {
  if (db) {
    return db;
  }

  try {
    // Open database connection
    db = open({ name: DB_NAME });

    // Execute schema to create tables (split into individual statements)
    const statements = DB_SCHEMA
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    for (const statement of statements) {
      db.execute(statement);
    }

    console.log('[DB] Database initialized successfully');

    return db;
  } catch (error) {
    console.error('[DB] Failed to initialize database:', error);
    throw error;
  }
};

/**
 * Get the database connection
 */
export const getDatabase = (): QuickSQLiteConnection => {
  if (!db) {
    return initDatabase();
  }
  return db;
};

/**
 * Close the database connection
 */
export const closeDatabase = (): void => {
  if (db) {
    try {
      db.close();
      db = null;
      console.log('[DB] Database closed successfully');
    } catch (error) {
      console.error('[DB] Failed to close database:', error);
    }
  }
};

/**
 * Clear all data from the database (for logout/reset)
 */
export const clearDatabase = (): void => {
  const database = getDatabase();

  const tables = [
    'users',
    'task_categories',
    'tasks',
    'habits',
    'habit_entries',
    'lists',
    'list_items',
    'notes',
    'user_settings',
    'outbox',
    'sync_cursor',
  ];

  try {
    database.execute('BEGIN TRANSACTION;');

    for (const table of tables) {
      database.execute(`DELETE FROM ${table};`);
    }

    database.execute('COMMIT;');

    console.log('[DB] Database cleared successfully');
  } catch (error) {
    database.execute('ROLLBACK;');
    console.error('[DB] Failed to clear database:', error);
    throw error;
  }
};
