/**
 * Note card component
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Note } from '../types/entities';

interface NoteCardProps {
  note: Note;
  onPress: () => void;
  onPin: () => void;
  onDelete: () => void;
}

const NoteCard: React.FC<NoteCardProps> = ({
  note,
  onPress,
  onPin,
  onDelete,
}) => {
  return (
    <TouchableOpacity
      style={[styles.container, note.pinned && styles.containerPinned]}
      onPress={onPress}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={onPin} style={styles.pinButton}>
          <Text style={styles.pinIcon}>{note.pinned ? '📌' : '📍'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onDelete} style={styles.deleteButton}>
          <Text style={styles.deleteIcon}>🗑️</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {note.title}
      </Text>

      {note.content && (
        <Text style={styles.content} numberOfLines={4}>
          {note.content}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    minHeight: 120,
  },
  containerPinned: {
    borderWidth: 2,
    borderColor: '#6200ee',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 8,
    gap: 8,
  },
  pinButton: {
    padding: 4,
  },
  pinIcon: {
    fontSize: 16,
  },
  deleteButton: {
    padding: 4,
  },
  deleteIcon: {
    fontSize: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  content: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});

export default NoteCard;
