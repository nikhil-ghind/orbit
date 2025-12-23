/**
 * Category picker component
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { TaskCategory } from '../types/entities';

interface CategoryPickerProps {
  categories: TaskCategory[];
  selectedCategoryId?: string;
  onSelect: (categoryId: string | undefined) => void;
}

const CategoryPicker: React.FC<CategoryPickerProps> = ({
  categories,
  selectedCategoryId,
  onSelect,
}) => {
  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {/* None option */}
        <TouchableOpacity
          style={[
            styles.categoryChip,
            !selectedCategoryId && styles.categoryChipSelected,
          ]}
          onPress={() => onSelect(undefined)}
        >
          <Text
            style={[
              styles.categoryText,
              !selectedCategoryId && styles.categoryTextSelected,
            ]}
          >
            None
          </Text>
        </TouchableOpacity>

        {/* Category options */}
        {categories.map((category) => (
          <TouchableOpacity
            key={category.id}
            style={[
              styles.categoryChip,
              selectedCategoryId === category.id && styles.categoryChipSelected,
              category.color && { borderColor: category.color },
            ]}
            onPress={() => onSelect(category.id)}
          >
            {category.icon && (
              <Text style={styles.categoryIcon}>{category.icon}</Text>
            )}
            <Text
              style={[
                styles.categoryText,
                selectedCategoryId === category.id && styles.categoryTextSelected,
              ]}
            >
              {category.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  categoryChipSelected: {
    backgroundColor: '#6200ee',
    borderColor: '#6200ee',
  },
  categoryIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1a1a1a',
  },
  categoryTextSelected: {
    color: '#fff',
  },
});

export default CategoryPicker;
