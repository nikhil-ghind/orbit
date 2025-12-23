import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../context/SyncContext';
import { format } from 'date-fns';

const SettingsScreen: React.FC = () => {
  const { user, signOut } = useAuth();
  const { sync, isSyncing, lastSyncTime } = useSync();

  const handleSignOut = async () => {
    await signOut();
  };

  const handleSync = async () => {
    try {
      await sync();
      Alert.alert('Sync Complete', 'Your data has been synchronized');
    } catch (error) {
      Alert.alert('Sync Failed', 'Could not sync your data. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>
      <View style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data & Sync</Text>
          {lastSyncTime && (
            <Text style={styles.lastSync}>
              Last synced: {format(lastSyncTime, 'MMM d, yyyy h:mm a')}
            </Text>
          )}
          <TouchableOpacity
            style={[styles.syncButton, isSyncing && styles.syncButtonDisabled]}
            onPress={handleSync}
            disabled={isSyncing}
          >
            {isSyncing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.syncButtonText}>Sync Now</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1a1a1a' },
  content: { flex: 1 },
  section: { backgroundColor: '#fff', padding: 20, marginTop: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#1a1a1a', marginBottom: 12 },
  lastSync: { fontSize: 14, color: '#666', marginBottom: 12 },
  syncButton: { backgroundColor: '#6200ee', padding: 16, borderRadius: 8, alignItems: 'center', marginBottom: 20 },
  syncButtonDisabled: { backgroundColor: '#ccc' },
  syncButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  email: { fontSize: 14, color: '#666', marginBottom: 20 },
  signOutButton: { backgroundColor: '#ff3b30', padding: 16, borderRadius: 8, alignItems: 'center' },
  signOutText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

export default SettingsScreen;
