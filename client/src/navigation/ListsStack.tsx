/**
 * Lists stack navigator
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ListsScreen from '../screens/lists/ListsScreen';
import ListDetailScreen from '../screens/lists/ListDetailScreen';

export type ListsStackParamList = {
  ListsOverview: undefined;
  ListDetail: { listId: string };
};

const Stack = createNativeStackNavigator<ListsStackParamList>();

const ListsStack: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="ListsOverview" component={ListsScreen} />
      <Stack.Screen
        name="ListDetail"
        component={ListDetailScreen}
        options={{
          headerShown: true,
          headerTitle: '',
          headerBackTitle: 'Lists',
        }}
      />
    </Stack.Navigator>
  );
};

export default ListsStack;
