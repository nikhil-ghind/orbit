/**
 * Home/Dashboard screen
 */

import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { format } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import { getTasks, toggleTaskComplete } from '../../services/db/tasks';
import { getHabits, getHabitEntryByDate, upsertHabitEntry } from '../../services/db/habits';
import { getNotes } from '../../services/db/notes';
import { Task, Habit, Note } from '../../types/entities';

const HomeScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation();
  const [todayTasks, setTodayTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitCompletions, setHabitCompletions] = useState<Record<string, boolean>>({});
  const [recentNotes, setRecentNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const today = format(new Date(), 'yyyy-MM-dd');

  // Load dashboard data
  const loadDashboard = useCallback(() => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      // Load today's and overdue tasks (incomplete only)
      const allTasks = getTasks(user.id);
      const incompleteTasks = allTasks.filter(task => !task.completed_at);
      const tasksForToday = incompleteTasks.filter(task => {
        if (!task.due_date) return false;
        return task.due_date <= today;
      });
      setTodayTasks(tasksForToday.slice(0, 5)); // Show max 5

      // Load habits and completions
      const allHabits = getHabits(user.id);
      setHabits(allHabits);

      const completions: Record<string, boolean> = {};
      for (const habit of allHabits) {
        const entry = getHabitEntryByDate(habit.id, today);
        completions[habit.id] = entry?.completed || false;
      }
      setHabitCompletions(completions);

      // Load recent notes (max 3)
      const allNotes = getNotes(user.id);
      setRecentNotes(allNotes.slice(0, 3));
    } catch (error) {
      console.error('[HomeScreen] Error loading dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, today]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  // Handle task completion toggle
  const handleToggleTask = (task: Task) => {
    try {
      toggleTaskComplete(task.id);
      loadDashboard();
    } catch (error) {
      console.error('[HomeScreen] Error toggling task:', error);
    }
  };

  // Handle habit completion toggle
  const handleToggleHabit = (habit: Habit) => {
    if (!user?.id) return;

    try {
      const currentlyCompleted = habitCompletions[habit.id] || false;
      const newCompletedState = !currentlyCompleted;

      upsertHabitEntry(user.id, habit.id, today, newCompletedState);

      setHabitCompletions(prev => ({
        ...prev,
        [habit.id]: newCompletedState,
      }));
    } catch (error) {
      console.error('[HomeScreen] Error toggling habit:', error);
    }
  };

  const completedTasksCount = todayTasks.filter(t => t.completed_at).length;
  const completedHabitsCount = Object.values(habitCompletions).filter(Boolean).length;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadDashboard} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Home</Text>
        <Text style={styles.subtitle}>{format(new Date(), 'EEEE, MMMM d')}</Text>
      </View>

      {/* Statistics */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{completedTasksCount}/{todayTasks.length}</Text>
          <Text style={styles.statLabel}>Tasks</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{completedHabitsCount}/{habits.length}</Text>
          <Text style={styles.statLabel}>Habits</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{recentNotes.filter(n => n.pinned).length}</Text>
          <Text style={styles.statLabel}>Pinned</Text>
        </View>
      </View>

      {/* Today's Tasks */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Tasks</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Tasks' as never)}>
            <Text style={styles.sectionLink}>See all</Text>
          </TouchableOpacity>
        </View>

        {todayTasks.length === 0 ? (
          <Text style={styles.emptyText}>No tasks due today</Text>
        ) : (
          todayTasks.map(task => (
            <TouchableOpacity
              key={task.id}
              style={styles.taskItem}
              onPress={() => handleToggleTask(task)}
            >
              <View style={[styles.checkbox, task.completed_at && styles.checkboxCompleted]}>
                {task.completed_at && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={[styles.taskText, task.completed_at && styles.taskTextCompleted]}>
                {task.title}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* Habits */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Habits</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Habits' as never)}>
            <Text style={styles.sectionLink}>See all</Text>
          </TouchableOpacity>
        </View>

        {habits.length === 0 ? (
          <Text style={styles.emptyText}>No habits yet</Text>
        ) : (
          habits.slice(0, 5).map(habit => (
            <TouchableOpacity
              key={habit.id}
              style={styles.habitItem}
              onPress={() => handleToggleHabit(habit)}
            >
              <View style={[styles.habitCheckbox, habitCompletions[habit.id] && styles.habitCheckboxCompleted]}>
                {habitCompletions[habit.id] && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.habitText}>{habit.name}</Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* Recent Notes */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Notes</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Notes' as never)}>
            <Text style={styles.sectionLink}>See all</Text>
          </TouchableOpacity>
        </View>

        {recentNotes.length === 0 ? (
          <Text style={styles.emptyText}>No notes yet</Text>
        ) : (
          recentNotes.map(note => (
            <View key={note.id} style={styles.noteItem}>
              <Text style={styles.noteTitle} numberOfLines={1}>
                {note.pinned && '📌 '}{note.title}
              </Text>
              {note.content && (
                <Text style={styles.noteContent} numberOfLines={2}>
                  {note.content}
                </Text>
              )}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#6200ee',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  section: {
    backgroundColor: '#fff',
    padding: 20,
    marginTop: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  sectionLink: {
    fontSize: 14,
    color: '#6200ee',
    fontWeight: '500',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingVertical: 12,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#6200ee',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxCompleted: {
    backgroundColor: '#6200ee',
  },
  checkmark: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  taskText: {
    flex: 1,
    fontSize: 15,
    color: '#1a1a1a',
  },
  taskTextCompleted: {
    color: '#999',
    textDecorationLine: 'line-through',
  },
  habitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  habitCheckbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#6200ee',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  habitCheckboxCompleted: {
    backgroundColor: '#6200ee',
  },
  habitText: {
    flex: 1,
    fontSize: 15,
    color: '#1a1a1a',
  },
  noteItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  noteTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  noteContent: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});

export default HomeScreen;
