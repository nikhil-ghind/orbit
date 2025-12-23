/**
 * SQLite database schema for Orbit client
 * Mirrors backend schema for offline-first support
 */

export const DB_SCHEMA = `
  -- Users table
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    google_sub TEXT,
    email TEXT,
    name TEXT,
    picture_url TEXT,
    created_at TEXT,
    updated_at TEXT
  );

  -- Task categories table
  CREATE TABLE IF NOT EXISTS task_categories (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT,
    color TEXT,
    icon TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );

  -- Tasks table
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    category_id TEXT,
    title TEXT,
    description TEXT,
    due_date TEXT,
    reminder_time TEXT,
    completed_at TEXT,
    sort_order INTEGER,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );

  -- Habits table
  CREATE TABLE IF NOT EXISTS habits (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT,
    description TEXT,
    reminder_time TEXT,
    color TEXT,
    icon TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );

  -- Habit entries table
  CREATE TABLE IF NOT EXISTS habit_entries (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    habit_id TEXT,
    entry_date TEXT,
    completed INTEGER,
    notes TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT,
    UNIQUE(habit_id, entry_date)
  );

  -- Lists table
  CREATE TABLE IF NOT EXISTS lists (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT,
    description TEXT,
    color TEXT,
    icon TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );

  -- List items table
  CREATE TABLE IF NOT EXISTS list_items (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    list_id TEXT,
    content TEXT,
    checked INTEGER,
    sort_order INTEGER,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );

  -- Notes table
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    title TEXT,
    content TEXT,
    pinned INTEGER,
    color TEXT,
    created_at TEXT,
    updated_at TEXT,
    deleted_at TEXT
  );

  -- User settings table
  CREATE TABLE IF NOT EXISTS user_settings (
    id TEXT PRIMARY KEY,
    user_id TEXT UNIQUE,
    theme TEXT DEFAULT 'system',
    notifications_enabled INTEGER DEFAULT 1,
    start_page TEXT DEFAULT 'home',
    task_ordering TEXT DEFAULT 'manual',
    completed_tasks_placement TEXT DEFAULT 'bottom',
    created_at TEXT,
    updated_at TEXT
  );

  -- Outbox table for queuing offline mutations
  CREATE TABLE IF NOT EXISTS outbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entity TEXT NOT NULL,
    operation TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    synced INTEGER DEFAULT 0
  );

  -- Sync cursor table
  CREATE TABLE IF NOT EXISTS sync_cursor (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    cursor TEXT
  );

  -- Indexes for performance
  CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_deleted ON tasks(deleted_at);
  CREATE INDEX IF NOT EXISTS idx_habits_user ON habits(user_id);
  CREATE INDEX IF NOT EXISTS idx_habit_entries_habit ON habit_entries(habit_id);
  CREATE INDEX IF NOT EXISTS idx_habit_entries_date ON habit_entries(entry_date);
  CREATE INDEX IF NOT EXISTS idx_lists_user ON lists(user_id);
  CREATE INDEX IF NOT EXISTS idx_list_items_list ON list_items(list_id);
  CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);
  CREATE INDEX IF NOT EXISTS idx_notes_pinned ON notes(pinned);
  CREATE INDEX IF NOT EXISTS idx_outbox_synced ON outbox(synced);
`;
