/**
 * Task form modal for creating and editing tasks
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
import { Task, TaskCategory } from '../types/entities';
import CategoryPicker from './CategoryPicker';

interface TaskFormModalProps {
  visible: boolean;
  task?: Task | null;
  categories: TaskCategory[];
  onClose: () => void;
  onSave: (data: Partial<Task>) => void;
}

const TaskFormModal: React.FC<TaskFormModalProps> = ({
  visible,
  task,
  categories,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>(undefined);
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
  const [reminderTime, setReminderTime] = useState<Date | undefined>(undefined);
  const [showDueDatePicker, setShowDueDatePicker] = useState(false);
  const [showReminderPicker, setShowReminderPicker] = useState(false);
  const [reminderPickerMode, setReminderPickerMode] = useState<'date' | 'time'>('date');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || '');
      setCategoryId(task.category_id);
      setDueDate(task.due_date ? new Date(task.due_date) : undefined);
      setReminderTime(task.reminder_time ? new Date(task.reminder_time) : undefined);
    } else {
      setTitle('');
      setDescription('');
      setCategoryId(undefined);
      setDueDate(undefined);
      setReminderTime(undefined);
    }
  }, [task, visible]);

  const handleSave = () => {
    if (!title.trim()) {
      return;
    }

    onSave({
      title: title.trim(),
      description: description.trim() || undefined,
      category_id: categoryId,
      due_date: dueDate?.toISOString(),
      reminder_time: reminderTime?.toISOString(),
    });

    handleClose();
  };

  const handleClose = () => {
    setTitle('');
    setDescription('');
    setCategoryId(undefined);
    setDueDate(undefined);
    setReminderTime(undefined);
    setShowDueDatePicker(false);
    setShowReminderPicker(false);
    onClose();
  };

  const formatDate = (date: Date | undefined) => {
    if (!date) return 'Not set';
    return date.toLocaleDateString();
  };

  const formatDateTime = (date: Date | undefined) => {
    if (!date) return 'Not set';
    return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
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
              {task ? 'Edit Task' : 'New Task'}
            </Text>
            <TouchableOpacity onPress={handleClose}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.field}>
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="What needs to be done?"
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
              <Text style={styles.label}>Category</Text>
              <CategoryPicker
                categories={categories}
                selectedCategoryId={categoryId}
                onSelect={setCategoryId}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Due Date</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDueDatePicker(true)}
              >
                <Text style={[styles.dateButtonText, dueDate && styles.dateButtonTextSet]}>
                  {formatDate(dueDate)}
                </Text>
                {dueDate && (
                  <TouchableOpacity onPress={() => setDueDate(undefined)}>
                    <Text style={styles.clearButton}>✕</Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Reminder</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => {
                  setReminderPickerMode('date');
                  setShowReminderPicker(true);
                }}
              >
                <Text style={[styles.dateButtonText, reminderTime && styles.dateButtonTextSet]}>
                  {formatDateTime(reminderTime)}
                </Text>
                {reminderTime && (
                  <TouchableOpacity onPress={() => setReminderTime(undefined)}>
                    <Text style={styles.clearButton}>✕</Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>

          {showDueDatePicker && (
            <DateTimePicker
              value={dueDate || new Date()}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedDate) => {
                setShowDueDatePicker(Platform.OS === 'ios');
                if (selectedDate) {
                  setDueDate(selectedDate);
                }
              }}
            />
          )}

          {showReminderPicker && (
            <DateTimePicker
              value={reminderTime || new Date()}
              mode={reminderPickerMode}
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedDate) => {
                if (reminderPickerMode === 'date') {
                  setShowReminderPicker(Platform.OS === 'ios');
                  if (selectedDate) {
                    setReminderTime(selectedDate);
                    // On Android, show time picker after date is selected
                    if (Platform.OS === 'android') {
                      setTimeout(() => {
                        setReminderPickerMode('time');
                        setShowReminderPicker(true);
                      }, 100);
                    }
                  }
                } else {
                  setShowReminderPicker(false);
                  if (selectedDate) {
                    const updatedTime = reminderTime || new Date();
                    updatedTime.setHours(selectedDate.getHours());
                    updatedTime.setMinutes(selectedDate.getMinutes());
                    setReminderTime(new Date(updatedTime));
                  }
                  setReminderPickerMode('date');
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
              style={[styles.saveButton, !title.trim() && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={!title.trim()}
            >
              <Text style={styles.saveButtonText}>
                {task ? 'Update' : 'Create'}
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
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fff',
  },
  dateButtonText: {
    fontSize: 16,
    color: '#999',
  },
  dateButtonTextSet: {
    color: '#1a1a1a',
  },
  clearButton: {
    fontSize: 18,
    color: '#999',
    paddingLeft: 8,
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

export default TaskFormModal;
