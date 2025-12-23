/**
 * Notification service for scheduling task and habit reminders
 */

import notifee, { TriggerType, TimestampTrigger, AndroidImportance } from '@notifee/react-native';
import { Platform } from 'react-native';
import { Task, Habit } from '../../types/entities';

class NotificationService {
  private initialized = false;

  /**
   * Initialize notification service and request permissions
   */
  async initialize(): Promise<boolean> {
    if (this.initialized) return true;

    try {
      if (Platform.OS === 'android') {
        await this.createAndroidChannels();
      }

      const settings = await notifee.requestPermission();
      this.initialized = settings.authorizationStatus >= 1; // Authorized or provisional

      console.log('[NotificationService] Initialized:', this.initialized);
      return this.initialized;
    } catch (error) {
      console.error('[NotificationService] Initialization error:', error);
      return false;
    }
  }

  /**
   * Create Android notification channels
   */
  private async createAndroidChannels(): Promise<void> {
    await notifee.createChannel({
      id: 'tasks',
      name: 'Task Reminders',
      importance: AndroidImportance.HIGH,
      sound: 'default',
    });

    await notifee.createChannel({
      id: 'habits',
      name: 'Habit Reminders',
      importance: AndroidImportance.HIGH,
      sound: 'default',
    });
  }

  /**
   * Schedule a notification for a task
   */
  async scheduleTaskNotification(task: Task): Promise<void> {
    if (!task.reminder_time || task.completed_at || task.deleted_at) {
      // Cancel if exists
      await this.cancelTaskNotification(task.id);
      return;
    }

    try {
      const trigger = this.createTriggerFromTime(task.reminder_time, task.due_date);
      if (!trigger) {
        console.warn('[NotificationService] Invalid reminder time for task:', task.id);
        return;
      }

      await notifee.createTriggerNotification(
        {
          id: `task_${task.id}`,
          title: 'Task Reminder',
          body: task.title,
          android: {
            channelId: 'tasks',
            importance: AndroidImportance.HIGH,
            pressAction: {
              id: 'default',
              launchActivity: 'default',
            },
          },
          ios: {
            sound: 'default',
            categoryId: 'task',
          },
        },
        trigger
      );

      console.log('[NotificationService] Task notification scheduled:', task.id);
    } catch (error) {
      console.error('[NotificationService] Error scheduling task notification:', error);
    }
  }

  /**
   * Schedule a notification for a habit
   */
  async scheduleHabitNotification(habit: Habit): Promise<void> {
    if (!habit.reminder_time || habit.deleted_at) {
      // Cancel if exists
      await this.cancelHabitNotification(habit.id);
      return;
    }

    // Parse active days
    const activeDays = habit.active_days
      ? habit.active_days.split(',').map(d => parseInt(d))
      : [0, 1, 2, 3, 4, 5, 6]; // Default: all days

    // Check if today is an active day
    const today = new Date().getDay(); // 0 = Sunday, 6 = Saturday
    if (!activeDays.includes(today)) {
      console.log('[NotificationService] Today is not an active day for habit:', habit.id);
      // Cancel any existing notification
      await this.cancelHabitNotification(habit.id);
      return;
    }

    try {
      const trigger = this.createDailyTriggerFromTime(habit.reminder_time, activeDays);
      if (!trigger) {
        console.warn('[NotificationService] Invalid reminder time for habit:', habit.id);
        return;
      }

      await notifee.createTriggerNotification(
        {
          id: `habit_${habit.id}`,
          title: 'Habit Reminder',
          body: habit.name,
          android: {
            channelId: 'habits',
            importance: AndroidImportance.HIGH,
            pressAction: {
              id: 'default',
              launchActivity: 'default',
            },
          },
          ios: {
            sound: 'default',
            categoryId: 'habit',
          },
        },
        trigger
      );

      console.log('[NotificationService] Habit notification scheduled:', habit.id);
    } catch (error) {
      console.error('[NotificationService] Error scheduling habit notification:', error);
    }
  }

  /**
   * Cancel a task notification
   */
  async cancelTaskNotification(taskId: string): Promise<void> {
    try {
      await notifee.cancelNotification(`task_${taskId}`);
      console.log('[NotificationService] Task notification cancelled:', taskId);
    } catch (error) {
      console.error('[NotificationService] Error cancelling task notification:', error);
    }
  }

  /**
   * Cancel a habit notification
   */
  async cancelHabitNotification(habitId: string): Promise<void> {
    try {
      await notifee.cancelNotification(`habit_${habitId}`);
      console.log('[NotificationService] Habit notification cancelled:', habitId);
    } catch (error) {
      console.error('[NotificationService] Error cancelling habit notification:', error);
    }
  }

  /**
   * Cancel all notifications
   */
  async cancelAllNotifications(): Promise<void> {
    try {
      await notifee.cancelAllNotifications();
      console.log('[NotificationService] All notifications cancelled');
    } catch (error) {
      console.error('[NotificationService] Error cancelling all notifications:', error);
    }
  }

  /**
   * Create a trigger from ISO datetime string (for tasks)
   * Task reminder_time is stored as ISO datetime string (e.g., "2025-12-22T14:30:00Z")
   */
  private createTriggerFromTime(reminderTime: string, dueDate?: string): TimestampTrigger | null {
    try {
      // Parse the ISO datetime string
      const triggerDate = new Date(reminderTime);

      if (isNaN(triggerDate.getTime())) {
        console.error('[NotificationService] Invalid reminder time:', reminderTime);
        return null;
      }

      const now = new Date();

      // Don't schedule notifications in the past
      if (triggerDate <= now) {
        console.log('[NotificationService] Reminder time is in the past, skipping:', reminderTime);
        return null;
      }

      return {
        type: TriggerType.TIMESTAMP,
        timestamp: triggerDate.getTime(),
      };
    } catch (error) {
      console.error('[NotificationService] Error creating trigger:', error);
      return null;
    }
  }

  /**
   * Create a daily repeating trigger from time string
   * Habit reminder_time is stored as time string (e.g., "14:30:00" or "14:30")
   * activeDays: array of day numbers (0=Sunday, 6=Saturday)
   */
  private createDailyTriggerFromTime(time: string, activeDays: number[]): TimestampTrigger | null {
    try {
      // Parse time string (HH:mm:ss or HH:mm)
      const timeParts = time.split(':').map(Number);
      const hours = timeParts[0];
      const minutes = timeParts[1];

      if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
        console.error('[NotificationService] Invalid time format:', time);
        return null;
      }

      const now = new Date();
      const triggerDate = new Date();

      triggerDate.setHours(hours, minutes, 0, 0);

      // If time has passed today or today is not an active day, find next active day
      const currentDay = triggerDate.getDay();
      if (triggerDate <= now || !activeDays.includes(currentDay)) {
        // Find next active day
        for (let i = 1; i <= 7; i++) {
          const nextDate = new Date(triggerDate);
          nextDate.setDate(triggerDate.getDate() + i);
          const nextDay = nextDate.getDay();
          if (activeDays.includes(nextDay)) {
            triggerDate.setDate(triggerDate.getDate() + i);
            break;
          }
        }
      }

      // Note: Notifee doesn't support custom repeat patterns, so we schedule for the next occurrence
      // The reconciliation after each sync will reschedule for the next active day
      return {
        type: TriggerType.TIMESTAMP,
        timestamp: triggerDate.getTime(),
      };
    } catch (error) {
      console.error('[NotificationService] Error creating daily trigger:', error);
      return null;
    }
  }

  /**
   * Get all scheduled notifications
   */
  async getScheduledNotifications(): Promise<any[]> {
    try {
      const notifications = await notifee.getTriggerNotifications();
      return notifications;
    } catch (error) {
      console.error('[NotificationService] Error getting scheduled notifications:', error);
      return [];
    }
  }

  /**
   * Reconcile all task notifications
   */
  async reconcileTaskNotifications(tasks: Task[]): Promise<void> {
    console.log('[NotificationService] Reconciling task notifications...');

    for (const task of tasks) {
      await this.scheduleTaskNotification(task);
    }
  }

  /**
   * Reconcile all habit notifications
   */
  async reconcileHabitNotifications(habits: Habit[]): Promise<void> {
    console.log('[NotificationService] Reconciling habit notifications...');

    for (const habit of habits) {
      await this.scheduleHabitNotification(habit);
    }
  }

  /**
   * Check if notifications are enabled
   */
  async areNotificationsEnabled(): Promise<boolean> {
    try {
      const settings = await notifee.getNotificationSettings();
      return settings.authorizationStatus >= 1;
    } catch (error) {
      console.error('[NotificationService] Error checking notification status:', error);
      return false;
    }
  }
}

export default new NotificationService();
