/**
 * Notes screen with grid view, search, and pinning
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
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import {
  getNotes,
  searchNotes,
  createNote,
  updateNote,
  deleteNote as dbDeleteNote,
  toggleNotePin,
} from '../../services/db/notes';
import { Note } from '../../types/entities';
import NoteCard from '../../components/NoteCard';
import NoteFormModal from '../../components/NoteFormModal';
import EmptyState from '../../components/EmptyState';

const NotesScreen: React.FC = () => {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Load notes
  const loadNotes = useCallback(() => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      if (searchQuery.trim()) {
        const searchResults = searchNotes(user.id, searchQuery.trim());
        setNotes(searchResults);
      } else {
        const loadedNotes = getNotes(user.id);
        setNotes(loadedNotes);
      }
    } catch (error) {
      console.error('[NotesScreen] Error loading notes:', error);
      Alert.alert('Error', 'Failed to load notes');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, searchQuery]);

  // Load notes when screen comes into focus or search changes
  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, [loadNotes])
  );

  // Handle creating new note
  const handleCreate = () => {
    setSelectedNote(null);
    setIsModalVisible(true);
  };

  // Handle editing note
  const handleEdit = (note: Note) => {
    setSelectedNote(note);
    setIsModalVisible(true);
  };

  // Handle saving note (create or update)
  const handleSave = (data: Partial<Note>) => {
    if (!user?.id) return;

    try {
      if (selectedNote) {
        // Update existing note
        updateNote(selectedNote.id, data);
      } else {
        // Create new note
        createNote({
          user_id: user.id,
          title: data.title!,
          content: data.content,
          pinned: false,
        });
      }

      setIsModalVisible(false);
      loadNotes();
    } catch (error) {
      console.error('[NotesScreen] Error saving note:', error);
      Alert.alert('Error', 'Failed to save note');
    }
  };

  // Handle toggling pin
  const handlePin = (note: Note) => {
    try {
      toggleNotePin(note.id);
      loadNotes();
    } catch (error) {
      console.error('[NotesScreen] Error toggling pin:', error);
      Alert.alert('Error', 'Failed to update note');
    }
  };

  // Handle deleting note
  const handleDelete = (note: Note) => {
    Alert.alert(
      'Delete Note',
      `Are you sure you want to delete "${note.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            try {
              dbDeleteNote(note.id);
              loadNotes();
            } catch (error) {
              console.error('[NotesScreen] Error deleting note:', error);
              Alert.alert('Error', 'Failed to delete note');
            }
          },
        },
      ]
    );
  };

  // Render note item in grid
  const renderNote = ({ item }: { item: Note }) => (
    <View style={styles.noteWrapper}>
      <NoteCard
        note={item}
        onPress={() => handleEdit(item)}
        onPin={() => handlePin(item)}
        onDelete={() => handleDelete(item)}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Notes</Text>
          <TouchableOpacity style={styles.addButton} onPress={handleCreate}>
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search notes..."
            placeholderTextColor="#999"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Text style={styles.clearIcon}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.subtitle}>
          {notes.length} {notes.length === 1 ? 'note' : 'notes'}
        </Text>
      </View>

      {notes.length === 0 ? (
        <EmptyState
          icon="📝"
          title={searchQuery ? 'No notes found' : 'No notes yet'}
          message={
            searchQuery
              ? 'Try a different search term'
              : 'Tap the + button to create your first note'
          }
        />
      ) : (
        <FlatList
          data={notes}
          renderItem={renderNote}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={styles.columnWrapper}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={loadNotes} />
          }
        />
      )}

      <NoteFormModal
        visible={isModalVisible}
        note={selectedNote}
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
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a1a',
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    color: '#1a1a1a',
  },
  clearIcon: {
    fontSize: 18,
    color: '#999',
    padding: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  listContent: {
    padding: 8,
  },
  columnWrapper: {
    gap: 12,
    paddingHorizontal: 8,
  },
  noteWrapper: {
    flex: 1,
    marginVertical: 6,
  },
});

export default NotesScreen;
