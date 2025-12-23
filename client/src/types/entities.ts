/**
 * Type definitions for Orbit entities
 * Mirror the backend models
 */

export interface User {
  id: string;
  google_sub: string;
  email: string;
  name?: string;
  picture_url?: string;
  created_at: string;
  updated_at: string;
}

export interface TaskCategory {
  id: string;
  user_id: string;
  name: string;
  color?: string;
  icon?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface Task {
  id: string;
  user_id: string;
  category_id?: string;
  title: string;
  description?: string;
  due_date?: string;
  reminder_time?: string;
  completed_at?: string;
  sort_order?: number;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface Habit {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  reminder_time?: string;
  active_days?: string; // Comma-separated days: "0,1,2,3,4,5,6" (0=Sunday, 6=Saturday)
  color?: string;
  icon?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface HabitEntry {
  id: string;
  user_id: string;
  habit_id: string;
  entry_date: string;
  completed: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface List {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface ListItem {
  id: string;
  user_id: string;
  list_id: string;
  content: string;
  checked: boolean;
  sort_order?: number;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content?: string;
  pinned: boolean;
  color?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  theme: 'system' | 'light' | 'dark';
  notifications_enabled: boolean;
  start_page: string;
  task_ordering: string;
  completed_tasks_placement: string;
  created_at: string;
  updated_at: string;
}

export interface OutboxEntry {
  id: number;
  entity: string;
  operation: 'upsert' | 'delete';
  entity_id: string;
  data: string; // JSON stringified
  updated_at: string;
  synced: number; // 0 or 1 (boolean)
}

export interface SyncCursor {
  id: number;
  cursor?: string;
}
