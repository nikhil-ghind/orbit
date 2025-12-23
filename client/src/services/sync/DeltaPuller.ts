/**
 * DeltaPuller - Pulls changes from server
 */

import { getSyncCursor, updateSyncCursor } from '../db/outbox';
import { pullChanges } from '../api/sync';
import { upsertTask } from '../db/tasks';
import { upsertTaskCategory } from '../db/taskCategories';
import { upsertHabit, upsertHabitEntryFromSync } from '../db/habits';
import { upsertList, upsertListItem } from '../db/lists';
import { upsertNote } from '../db/notes';

export class DeltaPuller {
  /**
   * Pull changes from server since last cursor
   */
  async pull(): Promise<void> {
    try {
      // Get last sync cursor
      const cursor = getSyncCursor();

      console.log(`[DeltaPuller] Pulling changes since: ${cursor || 'beginning'}`);

      // Fetch changes from server
      const response = await pullChanges(cursor || undefined);

      // Apply changes to local database
      await this.applyChanges(response.changes);

      // Update sync cursor
      updateSyncCursor(response.next_cursor);

      console.log(`[DeltaPuller] Pull complete. New cursor: ${response.next_cursor}`);
    } catch (error) {
      console.error('[DeltaPuller] Error pulling changes:', error);
      throw error;
    }
  }

  /**
   * Apply changes to local database
   */
  private async applyChanges(changes: any): Promise<void> {
    try {
      // Apply tasks
      if (changes.tasks && changes.tasks.length > 0) {
        console.log(`[DeltaPuller] Applying ${changes.tasks.length} task changes`);
        for (const task of changes.tasks) {
          upsertTask(task);
        }
      }

      // Apply task categories
      if (changes.task_categories && changes.task_categories.length > 0) {
        console.log(
          `[DeltaPuller] Applying ${changes.task_categories.length} category changes`
        );
        for (const category of changes.task_categories) {
          upsertTaskCategory(category);
        }
      }

      // Apply habits
      if (changes.habits && changes.habits.length > 0) {
        console.log(`[DeltaPuller] Applying ${changes.habits.length} habit changes`);
        for (const habit of changes.habits) {
          upsertHabit(habit);
        }
      }

      // Apply habit entries
      if (changes.habit_entries && changes.habit_entries.length > 0) {
        console.log(
          `[DeltaPuller] Applying ${changes.habit_entries.length} habit entry changes`
        );
        for (const entry of changes.habit_entries) {
          upsertHabitEntryFromSync(entry);
        }
      }

      // Apply lists
      if (changes.lists && changes.lists.length > 0) {
        console.log(`[DeltaPuller] Applying ${changes.lists.length} list changes`);
        for (const list of changes.lists) {
          upsertList(list);
        }
      }

      // Apply list items
      if (changes.list_items && changes.list_items.length > 0) {
        console.log(
          `[DeltaPuller] Applying ${changes.list_items.length} list item changes`
        );
        for (const item of changes.list_items) {
          upsertListItem(item);
        }
      }

      // Apply notes
      if (changes.notes && changes.notes.length > 0) {
        console.log(`[DeltaPuller] Applying ${changes.notes.length} note changes`);
        for (const note of changes.notes) {
          upsertNote(note);
        }
      }

      // Apply user settings
      if (changes.user_settings && changes.user_settings.length > 0) {
        console.log(
          `[DeltaPuller] Applying ${changes.user_settings.length} settings changes`
        );
        // TODO: Implement when we add settings
      }

      console.log('[DeltaPuller] All changes applied');
    } catch (error) {
      console.error('[DeltaPuller] Error applying changes:', error);
      throw error;
    }
  }
}

export default new DeltaPuller();
