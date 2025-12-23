/**
 * Habit form modal for creating and editing habits
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Habit } from '../types/entities';

interface HabitFormModalProps {
  visible: boolean;
  habit?: Habit | null;
  onClose: () => void;
  onSave: (data: Partial<Habit>) => void;
}

const HabitFormModal: React.FC<HabitFormModalProps> = ({
  visible,
  habit,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [reminderTime, setReminderTime] = useState<Date | undefined>(undefined);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [activeDays, setActiveDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]); // Default: all days

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  useEffect(() => {
    if (habit) {
      setName(habit.name);
      setDescription(habit.description || '');
      // Parse time string (HH:mm:ss or HH:mm) to Date
      if (habit.reminder_time) {
        const timeParts = habit.reminder_time.split(':');
        const date = new Date();
        date.setHours(parseInt(timeParts[0]));
        date.setMinutes(parseInt(timeParts[1]));
        date.setSeconds(0);
        setReminderTime(date);
      } else {
        setReminderTime(undefined);
      }
      // Parse active_days string
      if (habit.active_days) {
        setActiveDays(habit.active_days.split(',').map(d => parseInt(d)));
      } else {
        setActiveDays([0, 1, 2, 3, 4, 5, 6]); // Default: all days
      }
    } else {
      setName('');
      setDescription('');
      setReminderTime(undefined);
      setActiveDays([0, 1, 2, 3, 4, 5, 6]); // Default: all days
    }
  }, [habit, visible]);

  const handleSave = () => {
    if (!name.trim()) {
      return;
    }

    // Convert Date to time string (HH:mm:ss)
    const reminderTimeString = reminderTime
      ? `${reminderTime.getHours().toString().padStart(2, '0')}:${reminderTime.getMinutes().toString().padStart(2, '0')}:00`
      : undefined;

    // Convert active days array to comma-separated string
    const activeDaysString = activeDays.length > 0 ? activeDays.sort((a, b) => a - b).join(',') : undefined;

    onSave({
      name: name.trim(),
      description: description.trim() || undefined,
      reminder_time: reminderTimeString,
      active_days: activeDaysString,
    });

    handleClose();
  };

  const handleClose = () => {
    setName('');
    setDescription('');
    setReminderTime(undefined);
    setActiveDays([0, 1, 2, 3, 4, 5, 6]);
    setShowTimePicker(false);
    onClose();
  };

  const formatTime = (date: Date | undefined) => {
    if (!date) return 'Not set';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const toggleDay = (day: number) => {
    setActiveDays(prev => {
      if (prev.includes(day)) {
        // Don't allow removing all days
        if (prev.length === 1) return prev;
        return prev.filter(d => d !== day);
      } else {
        return [...prev, day].sort((a, b) => a - b);
      }
    });
  };

  const selectWeekdays = () => {
    setActiveDays([1, 2, 3, 4, 5]); // Monday to Friday
  };

  const selectWeekend = () => {
    setActiveDays([0, 6]); // Sunday and Saturday
  };

  const selectAllDays = () => {
    setActiveDays([0, 1, 2, 3, 4, 5, 6]);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {habit ? 'Edit Habit' : 'New Habit'}
            </Text>
            <TouchableOpacity onPress={handleClose}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.field}>
              <Text style={styles.label}>Name *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="What habit do you want to build?"
                placeholderTextColor="#999"
                autoFocus
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Add more details..."
                placeholderTextColor="#999"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Daily Reminder</Text>
              <TouchableOpacity
                style={styles.timeButton}
                onPress={() => setShowTimePicker(true)}
              >
                <Text style={[styles.timeButtonText, reminderTime && styles.timeButtonTextSet]}>
                  {formatTime(reminderTime)}
                </Text>
                {reminderTime && (
                  <TouchableOpacity onPress={() => setReminderTime(undefined)}>
                    <Text style={styles.clearButton}>✕</Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Active Days</Text>

              {/* Quick select buttons */}
              <View style={styles.quickSelectRow}>
                <TouchableOpacity style={styles.quickSelectButton} onPress={selectAllDays}>
                  <Text style={styles.quickSelectText}>All Days</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickSelectButton} onPress={selectWeekdays}>
                  <Text style={styles.quickSelectText}>Weekdays</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickSelectButton} onPress={selectWeekend}>
                  <Text style={styles.quickSelectText}>Weekend</Text>
                </TouchableOpacity>
              </View>

              {/* Day selector */}
              <View style={styles.daySelector}>
                {dayNames.map((day, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.dayButton,
                      activeDays.includes(index) && styles.dayButtonActive
                    ]}
                    onPress={() => toggleDay(index)}
                  >
                    <Text style={[
                      styles.dayButtonText,
                      activeDays.includes(index) && styles.dayButtonTextActive
                    ]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          {showTimePicker && (
            <DateTimePicker
              value={reminderTime || new Date()}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedTime) => {
                setShowTimePicker(Platform.OS === 'ios');
                if (selectedTime) {
                  setReminderTime(selectedTime);
                }
              }}
            />
          )}

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleClose}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveButton, !name.trim() && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={!name.trim()}
            >
              <Text style={styles.saveButtonText}>
                {habit ? 'Update' : 'Create'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  closeButton: {
    fontSize: 24,
    color: '#666',
    padding: 4,
  },
  content: {
    padding: 20,
  },
  field: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1a1a1a',
    backgroundColor: '#fff',
  },
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  timeButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fff',
  },
  timeButtonText: {
    fontSize: 16,
    color: '#999',
  },
  timeButtonTextSet: {
    color: '#1a1a1a',
  },
  clearButton: {
    fontSize: 18,
    color: '#999',
    paddingLeft: 8,
  },
  quickSelectRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  quickSelectButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  quickSelectText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  daySelector: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  dayButton: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButtonActive: {
    borderColor: '#6200ee',
    backgroundColor: '#6200ee',
  },
  dayButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  dayButtonTextActive: {
    color: '#fff',
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  saveButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#6200ee',
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#ccc',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default HabitFormModal;
