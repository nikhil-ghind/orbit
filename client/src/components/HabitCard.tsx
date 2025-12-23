/**
 * Habit card component
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Habit } from '../types/entities';

interface HabitCardProps {
  habit: Habit;
  completedToday: boolean;
  onPress: () => void;
  onToggle: () => void;
  onDelete: () => void;
}

const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  completedToday,
  onPress,
  onToggle,
  onDelete,
}) => {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Parse active days
  const activeDays = habit.active_days
    ? habit.active_days.split(',').map(d => parseInt(d))
    : [0, 1, 2, 3, 4, 5, 6]; // Default: all days

  // Format active days display
  const formatActiveDays = () => {
    if (activeDays.length === 7) {
      return 'Every day';
    } else if (activeDays.length === 5 && activeDays.every(d => d >= 1 && d <= 5)) {
      return 'Weekdays';
    } else if (activeDays.length === 2 && activeDays.includes(0) && activeDays.includes(6)) {
      return 'Weekends';
    } else {
      return activeDays.map(d => dayNames[d]).join(', ');
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.checkboxContainer}
        onPress={onToggle}
      >
        <View style={[styles.checkbox, completedToday && styles.checkboxCompleted]}>
          {completedToday && <Text style={styles.checkmark}>✓</Text>}
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.content} onPress={onPress}>
        <Text style={styles.title}>{habit.name}</Text>
        {habit.description && (
          <Text style={styles.description} numberOfLines={2}>
            {habit.description}
          </Text>
        )}
        <View style={styles.metaRow}>
          {habit.reminder_time && (
            <Text style={styles.reminderTime}>⏰ {habit.reminder_time}</Text>
          )}
          {activeDays.length < 7 && (
            <Text style={styles.activeDays}>📅 {formatActiveDays()}</Text>
          )}
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteButton} onPress={onDelete}>
        <Text style={styles.deleteIcon}>🗑️</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  checkboxContainer: {
    marginRight: 12,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#6200ee',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxCompleted: {
    backgroundColor: '#6200ee',
  },
  checkmark: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  reminderTime: {
    fontSize: 12,
    color: '#6200ee',
  },
  activeDays: {
    fontSize: 12,
    color: '#03dac6',
  },
  deleteButton: {
    padding: 8,
    marginLeft: 8,
  },
  deleteIcon: {
    fontSize: 20,
  },
});

export default HabitCard;
