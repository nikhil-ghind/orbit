/**
 * List detail screen showing items in a specific list
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect, useRoute, RouteProp } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import {
  getListById,
  getListItems,
  createListItem,
  updateListItem,
  deleteListItem as dbDeleteListItem,
  toggleListItem as dbToggleListItem,
} from '../../services/db/lists';
import { List, ListItem } from '../../types/entities';
import ListItemCard from '../../components/ListItemCard';
import EmptyState from '../../components/EmptyState';

type ListDetailRouteProp = RouteProp<{ ListDetail: { listId: string } }, 'ListDetail'>;

const ListDetailScreen: React.FC = () => {
  const { user } = useAuth();
  const route = useRoute<ListDetailRouteProp>();
  const { listId } = route.params;

  const [list, setList] = useState<List | null>(null);
  const [items, setItems] = useState<ListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newItemContent, setNewItemContent] = useState('');

  // Load list and items
  const loadData = useCallback(() => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      const loadedList = getListById(listId);
      setList(loadedList);

      if (loadedList) {
        const loadedItems = getListItems(listId);
        setItems(loadedItems);
      }
    } catch (error) {
      console.error('[ListDetailScreen] Error loading list:', error);
      Alert.alert('Error', 'Failed to load list');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, listId]);

  // Load data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // Handle adding new item
  const handleAddItem = () => {
    if (!user?.id || !newItemContent.trim()) return;

    try {
      createListItem({
        user_id: user.id,
        list_id: listId,
        content: newItemContent.trim(),
        checked: false,
      });

      setNewItemContent('');
      loadData();
    } catch (error) {
      console.error('[ListDetailScreen] Error adding item:', error);
      Alert.alert('Error', 'Failed to add item');
    }
  };

  // Handle toggling item
  const handleToggleItem = (item: ListItem) => {
    try {
      dbToggleListItem(item.id);
      loadData();
    } catch (error) {
      console.error('[ListDetailScreen] Error toggling item:', error);
      Alert.alert('Error', 'Failed to update item');
    }
  };

  // Handle deleting item
  const handleDeleteItem = (item: ListItem) => {
    try {
      dbDeleteListItem(item.id);
      loadData();
    } catch (error) {
      console.error('[ListDetailScreen] Error deleting item:', error);
      Alert.alert('Error', 'Failed to delete item');
    }
  };

  // Render item
  const renderItem = ({ item }: { item: ListItem }) => (
    <ListItemCard
      item={item}
      onToggle={() => handleToggleItem(item)}
      onDelete={() => handleDeleteItem(item)}
    />
  );

  if (!list) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="❓"
          title="List not found"
          message="This list may have been deleted"
        />
      </View>
    );
  }

  const checkedCount = items.filter((item) => item.checked).length;
  const totalCount = items.length;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Text style={styles.title}>{list.name}</Text>
        {list.description && (
          <Text style={styles.description}>{list.description}</Text>
        )}
        <Text style={styles.progress}>
          {`${checkedCount} of ${totalCount} completed`}
        </Text>
      </View>

      {items.length === 0 ? (
        <EmptyState
          icon="✅"
          title="No items yet"
          message="Add your first item below"
        />
      ) : (
        <FlatList
          data={items}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={loadData} />
          }
        />
      )}

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={newItemContent}
          onChangeText={setNewItemContent}
          placeholder="Add new item..."
          placeholderTextColor="#999"
          onSubmitEditing={handleAddItem}
          returnKeyType="done"
        />
        <TouchableOpacity
          style={[
            styles.addButton,
            !newItemContent.trim() && styles.addButtonDisabled,
          ]}
          onPress={handleAddItem}
          disabled={!newItemContent.trim()}
        >
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  progress: {
    fontSize: 14,
    color: '#6200ee',
    fontWeight: '500',
  },
  listContent: {
    paddingVertical: 12,
    paddingBottom: 80,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    alignItems: 'center',
    gap: 12,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1a1a1a',
    backgroundColor: '#f8f8f8',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#6200ee',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonDisabled: {
    backgroundColor: '#ccc',
  },
  addButtonText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: '300',
  },
});

export default ListDetailScreen;
