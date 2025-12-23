/**
 * Lists screen showing all lists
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
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import {
  getLists,
  createList,
  updateList,
  deleteList as dbDeleteList,
  getListItems,
} from '../../services/db/lists';
import { List } from '../../types/entities';
import ListCard from '../../components/ListCard';
import ListFormModal from '../../components/ListFormModal';
import EmptyState from '../../components/EmptyState';

const ListsScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation();
  const [lists, setLists] = useState<List[]>([]);
  const [listItemCounts, setListItemCounts] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedList, setSelectedList] = useState<List | null>(null);

  // Load lists and item counts
  const loadLists = useCallback(() => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      const loadedLists = getLists(user.id);
      setLists(loadedLists);

      // Load item counts for each list
      const counts: Record<string, number> = {};
      for (const list of loadedLists) {
        const items = getListItems(list.id);
        counts[list.id] = items.length;
      }
      setListItemCounts(counts);
    } catch (error) {
      console.error('[ListsScreen] Error loading lists:', error);
      Alert.alert('Error', 'Failed to load lists');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  // Load lists when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadLists();
    }, [loadLists])
  );

  // Handle creating new list
  const handleCreate = () => {
    setSelectedList(null);
    setIsModalVisible(true);
  };

  // Handle editing list
  const handleEdit = (list: List) => {
    setSelectedList(list);
    setIsModalVisible(true);
  };

  // Handle saving list (create or update)
  const handleSave = (data: Partial<List>) => {
    if (!user?.id) return;

    try {
      if (selectedList) {
        // Update existing list
        updateList(selectedList.id, data);
      } else {
        // Create new list
        createList({
          user_id: user.id,
          name: data.name!,
          description: data.description,
        });
      }

      setIsModalVisible(false);
      loadLists();
    } catch (error) {
      console.error('[ListsScreen] Error saving list:', error);
      Alert.alert('Error', 'Failed to save list');
    }
  };

  // Handle deleting list
  const handleDelete = (list: List) => {
    Alert.alert(
      'Delete List',
      `Are you sure you want to delete "${list.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            try {
              dbDeleteList(list.id);
              loadLists();
            } catch (error) {
              console.error('[ListsScreen] Error deleting list:', error);
              Alert.alert('Error', 'Failed to delete list');
            }
          },
        },
      ]
    );
  };

  // Handle navigating to list detail
  const handleListPress = (list: List) => {
    navigation.navigate('ListDetail' as never, { listId: list.id } as never);
  };

  // Render list item
  const renderList = ({ item }: { item: List }) => (
    <ListCard
      list={item}
      itemCount={listItemCounts[item.id] || 0}
      onPress={() => handleListPress(item)}
      onDelete={() => handleDelete(item)}
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Lists</Text>
          <Text style={styles.subtitle}>
            {lists.length} {lists.length === 1 ? 'list' : 'lists'}
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={handleCreate}>
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      {lists.length === 0 ? (
        <EmptyState
          icon="📋"
          title="No lists yet"
          message="Tap the + button to create your first list"
        />
      ) : (
        <FlatList
          data={lists}
          renderItem={renderList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={loadLists} />
          }
        />
      )}

      <ListFormModal
        visible={isModalVisible}
        list={selectedList}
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

export default ListsScreen;
