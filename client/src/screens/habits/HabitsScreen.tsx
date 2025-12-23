/**
 * Habits screen with full CRUD functionality
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import {
  getHabits,
  createHabit,
  updateHabit,
  deleteHabit as dbDeleteHabit,
  upsertHabitEntry,
  getHabitEntryByDate,
} from '../../services/db/habits';
import { Habit } from '../../types/entities';
import HabitCard from '../../components/HabitCard';
import HabitFormModal from '../../components/HabitFormModal';
import EmptyState from '../../components/EmptyState';
import NotificationService from '../../services/notifications/NotificationService';

const HabitsScreen: React.FC = () => {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitCompletions, setHabitCompletions] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedHabit, setSelectedHabit] = useState<Habit | null>(null);

  const today = format(new Date(), 'yyyy-MM-dd');

  // Load habits and today's completions
  const loadHabits = useCallback(() => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      const loadedHabits = getHabits(user.id);
      setHabits(loadedHabits);

      // Load today's completions
      const completions: Record<string, boolean> = {};
      for (const habit of loadedHabits) {
        const entry = getHabitEntryByDate(habit.id, today);
        completions[habit.id] = entry?.completed || false;
      }
      setHabitCompletions(completions);
    } catch (error) {
      console.error('[HabitsScreen] Error loading habits:', error);
      Alert.alert('Error', 'Failed to load habits');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, today]);

  // Load habits when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadHabits();
    }, [loadHabits])
  );

  // Handle creating new habit
  const handleCreate = () => {
    setSelectedHabit(null);
    setIsModalVisible(true);
  };

  // Handle editing habit
  const handleEdit = (habit: Habit) => {
    setSelectedHabit(habit);
    setIsModalVisible(true);
  };

  // Handle saving habit (create or update)
  const handleSave = async (data: Partial<Habit>) => {
    if (!user?.id) return;

    try {
      let habitId: string;

      if (selectedHabit) {
        // Update existing habit
        updateHabit(selectedHabit.id, data);
        habitId = selectedHabit.id;
      } else {
        // Create new habit
        const newHabit = createHabit({
          user_id: user.id,
          name: data.name!,
          description: data.description,
          reminder_time: data.reminder_time,
          active_days: data.active_days,
        });
        habitId = newHabit.id;
      }

      // Schedule or update notification
      const updatedHabits = getHabits(user.id);
      const habit = updatedHabits.find(h => h.id === habitId);
      if (habit) {
        await NotificationService.scheduleHabitNotification(habit);
      }

      loadHabits();
    } catch (error) {
      console.error('[HabitsScreen] Error saving habit:', error);
      Alert.alert('Error', 'Failed to save habit');
    }
  };

  // Handle toggling habit completion for today
  const handleToggle = (habit: Habit) => {
    if (!user?.id) return;

    try {
      const currentlyCompleted = habitCompletions[habit.id] || false;
      const newCompletedState = !currentlyCompleted;

      // Update database
      upsertHabitEntry(user.id, habit.id, today, newCompletedState);

      // Update local state
      setHabitCompletions((prev) => ({
        ...prev,
        [habit.id]: newCompletedState,
      }));

      console.log(
        `[HabitsScreen] Habit ${habit.name} marked as ${newCompletedState ? 'completed' : 'incomplete'} for today`
      );
    } catch (error) {
      console.error('[HabitsScreen] Error toggling habit:', error);
      Alert.alert('Error', 'Failed to update habit');
    }
  };

  // Handle deleting habit
  const handleDelete = (habit: Habit) => {
    Alert.alert(
      'Delete Habit',
      `Are you sure you want to delete "${habit.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              dbDeleteHabit(habit.id);
              // Cancel notification
              await NotificationService.cancelHabitNotification(habit.id);
              loadHabits();
            } catch (error) {
              console.error('[HabitsScreen] Error deleting habit:', error);
              Alert.alert('Error', 'Failed to delete habit');
            }
          },
        },
      ]
    );
  };

  // Render habit item
  const renderHabit = ({ item }: { item: Habit }) => (
    <HabitCard
      habit={item}
      completedToday={habitCompletions[item.id] || false}
      onPress={() => handleEdit(item)}
      onToggle={() => handleToggle(item)}
      onDelete={() => handleDelete(item)}
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Habits</Text>
          <Text style={styles.subtitle}>
            {habits.length} {habits.length === 1 ? 'habit' : 'habits'}
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={handleCreate}>
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      {habits.length === 0 ? (
        <EmptyState
          icon="⚡"
          title="No habits yet"
          message="Tap the + button to create your first habit"
        />
      ) : (
        <FlatList
          data={habits}
          renderItem={renderHabit}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={loadHabits} />
          }
        />
      )}

      <HabitFormModal
        visible={isModalVisible}
        habit={selectedHabit}
        onClose={() => setIsModalVisible(false)}
        onSave={handleSave}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#6200ee',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  addButtonText: {
    fontSize: 32,
    color: '#fff',
    fontWeight: '300',
  },
  listContent: {
    paddingVertical: 12,
  },
});

export default HabitsScreen;
