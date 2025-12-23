/**
 * Tasks screen with full CRUD functionality
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask as dbDeleteTask,
  toggleTaskComplete,
} from '../../services/db/tasks';
import { getTaskCategories, createTaskCategory } from '../../services/db/taskCategories';
import { Task, TaskCategory } from '../../types/entities';
import TaskCard from '../../components/TaskCard';
import TaskFormModal from '../../components/TaskFormModal';
import EmptyState from '../../components/EmptyState';
import NotificationService from '../../services/notifications/NotificationService';

const TasksScreen: React.FC = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<TaskCategory[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Initialize default categories on first load
  const initializeCategories = useCallback(() => {
    if (!user?.id) return;

    const existing = getTaskCategories(user.id);
    if (existing.length === 0) {
      // Create default categories
      createTaskCategory({ user_id: user.id, name: 'Work', icon: '💼', color: '#6200ee' });
      createTaskCategory({ user_id: user.id, name: 'Personal', icon: '🏠', color: '#03dac6' });
      createTaskCategory({ user_id: user.id, name: 'Shopping', icon: '🛒', color: '#ff6f00' });
    }
  }, [user?.id]);

  // Load tasks and categories from database
  const loadData = useCallback(() => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      const loadedTasks = getTasks(user.id);
      const loadedCategories = getTaskCategories(user.id);

      // Filter by category if one is selected
      const filteredTasks = selectedCategoryId
        ? loadedTasks.filter(task => task.category_id === selectedCategoryId)
        : loadedTasks;

      setTasks(filteredTasks);
      setCategories(loadedCategories);
    } catch (error) {
      console.error('[TasksScreen] Error loading data:', error);
      Alert.alert('Error', 'Failed to load tasks');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, selectedCategoryId]);

  // Initialize categories and load data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      initializeCategories();
      loadData();
    }, [initializeCategories, loadData])
  );

  // Handle creating new task
  const handleCreate = () => {
    setSelectedTask(null);
    setIsModalVisible(true);
  };

  // Handle editing task
  const handleEdit = (task: Task) => {
    setSelectedTask(task);
    setIsModalVisible(true);
  };

  // Handle saving task (create or update)
  const handleSave = async (data: Partial<Task>) => {
    if (!user?.id) return;

    try {
      let taskId: string;

      if (selectedTask) {
        // Update existing task
        updateTask(selectedTask.id, data);
        taskId = selectedTask.id;
      } else {
        // Create new task
        const newTask = createTask({
          user_id: user.id,
          title: data.title!,
          description: data.description,
          category_id: data.category_id,
          due_date: data.due_date,
          reminder_time: data.reminder_time,
        });
        taskId = newTask.id;
      }

      // Schedule or update notification
      const updatedTasks = getTasks(user.id);
      const task = updatedTasks.find(t => t.id === taskId);
      if (task) {
        await NotificationService.scheduleTaskNotification(task);
      }

      setIsModalVisible(false);
      loadData();
    } catch (error) {
      console.error('[TasksScreen] Error saving task:', error);
      Alert.alert('Error', 'Failed to save task');
    }
  };

  // Handle toggling task completion
  const handleToggleComplete = async (task: Task) => {
    try {
      toggleTaskComplete(task.id);

      // Cancel notification if task is being marked as complete
      if (!task.completed_at) {
        await NotificationService.cancelTaskNotification(task.id);
      } else {
        // Reschedule notification if task is being unmarked
        const updatedTasks = getTasks(user!.id);
        const updatedTask = updatedTasks.find(t => t.id === task.id);
        if (updatedTask) {
          await NotificationService.scheduleTaskNotification(updatedTask);
        }
      }

      loadData();
    } catch (error) {
      console.error('[TasksScreen] Error toggling task:', error);
      Alert.alert('Error', 'Failed to update task');
    }
  };

  // Handle deleting task
  const handleDelete = (task: Task) => {
    Alert.alert(
      'Delete Task',
      `Are you sure you want to delete "${task.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              dbDeleteTask(task.id);
              // Cancel notification
              await NotificationService.cancelTaskNotification(task.id);
              loadData();
            } catch (error) {
              console.error('[TasksScreen] Error deleting task:', error);
              Alert.alert('Error', 'Failed to delete task');
            }
          },
        },
      ]
    );
  };

  // Render task item
  const renderTask = ({ item }: { item: Task }) => (
    <TaskCard
      task={item}
      onPress={() => handleEdit(item)}
      onToggleComplete={() => handleToggleComplete(item)}
      onDelete={() => handleDelete(item)}
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Tasks</Text>
          <Text style={styles.subtitle}>
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={handleCreate}>
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Category Filter */}
      {categories.length > 0 && (
        <View style={styles.filterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={[
                styles.filterChip,
                !selectedCategoryId && styles.filterChipActive,
              ]}
              onPress={() => setSelectedCategoryId(undefined)}
            >
              <Text
                style={[
                  styles.filterText,
                  !selectedCategoryId && styles.filterTextActive,
                ]}
              >
                All
              </Text>
            </TouchableOpacity>

            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.filterChip,
                  selectedCategoryId === category.id && styles.filterChipActive,
                  category.color && selectedCategoryId === category.id && { backgroundColor: category.color },
                ]}
                onPress={() => setSelectedCategoryId(category.id)}
              >
                {category.icon && <Text style={styles.filterIcon}>{category.icon}</Text>}
                <Text
                  style={[
                    styles.filterText,
                    selectedCategoryId === category.id && styles.filterTextActive,
                  ]}
                >
                  {category.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {tasks.length === 0 ? (
        <EmptyState
          icon="✓"
          title="No tasks yet"
          message="Tap the + button to create your first task"
        />
      ) : (
        <FlatList
          data={tasks}
          renderItem={renderTask}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={loadData} />
          }
        />
      )}

      <TaskFormModal
        visible={isModalVisible}
        task={selectedTask}
        categories={categories}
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
  filterContainer: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
  },
  filterChipActive: {
    backgroundColor: '#6200ee',
  },
  filterIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  filterTextActive: {
    color: '#fff',
  },
  listContent: {
    paddingVertical: 12,
  },
});

export default TasksScreen;
