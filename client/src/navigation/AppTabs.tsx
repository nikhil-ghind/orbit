/**
 * Main app tab navigator
 */

import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/home/HomeScreen';
import TasksScreen from '../screens/tasks/TasksScreen';
import HabitsScreen from '../screens/habits/HabitsScreen';
import ListsStack from './ListsStack';
import NotesScreen from '../screens/notes/NotesScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';

export type AppTabsParamList = {
  Home: undefined;
  Tasks: undefined;
  Habits: undefined;
  Lists: undefined;
  Notes: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<AppTabsParamList>();

const AppTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#6200ee',
        tabBarInactiveTintColor: '#999',
        tabBarStyle: {
          borderTopColor: '#e0e0e0',
          borderTopWidth: 1,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color }) => <TabIcon icon="🏠" color={color} />,
        }}
      />
      <Tab.Screen
        name="Tasks"
        component={TasksScreen}
        options={{
          tabBarLabel: 'Tasks',
          tabBarIcon: ({ color }) => <TabIcon icon="✓" color={color} />,
        }}
      />
      <Tab.Screen
        name="Habits"
        component={HabitsScreen}
        options={{
          tabBarLabel: 'Habits',
          tabBarIcon: ({ color }) => <TabIcon icon="⚡" color={color} />,
        }}
      />
      <Tab.Screen
        name="Lists"
        component={ListsStack}
        options={{
          tabBarLabel: 'Lists',
          tabBarIcon: ({ color }) => <TabIcon icon="📝" color={color} />,
        }}
      />
      <Tab.Screen
        name="Notes"
        component={NotesScreen}
        options={{
          tabBarLabel: 'Notes',
          tabBarIcon: ({ color }) => <TabIcon icon="📄" color={color} />,
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color }) => <TabIcon icon="⚙️" color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};

// Simple emoji-based tab icon
const TabIcon: React.FC<{ icon: string; color: string }> = ({ icon, color }) => (
  <Text style={{ fontSize: 24, opacity: color === '#6200ee' ? 1 : 0.5 }}>
    {icon}
  </Text>
);

export default AppTabs;
