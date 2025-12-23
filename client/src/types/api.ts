/**
 * API request and response types
 */

export interface LoginRequest {
  id_token: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: {
    id: string;
    email: string;
    name?: string;
    picture_url?: string;
  };
}

export interface SyncMutation {
  entity: string;
  operation: 'upsert' | 'delete';
  id: string;
  data?: Record<string, any>;
  updated_at: string;
}

export interface SyncMutationsRequest {
  mutations: SyncMutation[];
}

export interface SyncMutationResult {
  id: string;
  status: 'accepted' | 'conflict' | 'rejected';
  server_version?: Record<string, any>;
}

export interface SyncMutationsResponse {
  results: SyncMutationResult[];
  next_cursor: string;
}

export interface SyncChangesResponse {
  changes: {
    tasks: any[];
    task_categories: any[];
    habits: any[];
    habit_entries: any[];
    lists: any[];
    list_items: any[];
    notes: any[];
    user_settings: any[];
  };
  next_cursor: string;
}
