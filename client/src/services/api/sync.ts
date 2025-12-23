/**
 * Sync API calls
 */

import apiClient from './client';
import {
  SyncMutationsRequest,
  SyncMutationsResponse,
  SyncChangesResponse,
} from '../../types/api';

/**
 * Push mutations to server
 */
export const pushMutations = async (
  request: SyncMutationsRequest
): Promise<SyncMutationsResponse> => {
  const response = await apiClient.post<SyncMutationsResponse>(
    '/sync/mutations',
    request
  );

  return response.data;
};

/**
 * Pull changes from server since cursor
 */
export const pullChanges = async (
  cursor?: string
): Promise<SyncChangesResponse> => {
  const params = cursor ? { since: cursor } : {};

  const response = await apiClient.get<SyncChangesResponse>('/sync/changes', {
    params,
  });

  return response.data;
};
