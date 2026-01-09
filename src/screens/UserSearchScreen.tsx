import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useUserSearch } from '../hooks/useSocial';
import { UserListItem } from '../components/social/UserListItem';
import type { User } from '../types';

export function UserSearchScreen() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const { data: searchResults = [], isLoading } = useUserSearch(
    searchQuery,
    user?.id || '',
    300 // 300ms debounce
  );

  const renderEmptyState = () => {
    if (isLoading) {
      return (
        <View className="flex-1 items-center justify-center py-12">
          <ActivityIndicator size="large" color="#6366f1" />
          <Text className="text-textSecondary mt-4">Searching...</Text>
        </View>
      );
    }

    if (searchQuery.trim().length === 0) {
      return (
        <View className="flex-1 items-center justify-center py-12 px-6">
          <Ionicons name="search-outline" size={64} color="#9ca3af" />
          <Text className="text-text text-lg font-semibold mt-4">
            Find Friends
          </Text>
          <Text className="text-textSecondary text-center mt-2">
            Search for users by their username or display name
          </Text>
        </View>
      );
    }

    return (
      <View className="flex-1 items-center justify-center py-12 px-6">
        <Ionicons name="people-outline" size={64} color="#9ca3af" />
        <Text className="text-text text-lg font-semibold mt-4">
          No users found
        </Text>
        <Text className="text-textSecondary text-center mt-2">
          Try a different search term
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        {/* Header */}
        <View className="px-4 pt-4 pb-2">
          <Text className="text-text text-2xl font-bold mb-4">Find Friends</Text>

          {/* Search Bar */}
          <View className="flex-row items-center bg-card rounded-xl px-4 py-3">
            <Ionicons name="search-outline" size={20} color="#9ca3af" />
            <TextInput
              className="flex-1 ml-3 text-text text-base"
              placeholder="Search by username or name..."
              placeholderTextColor="#9ca3af"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <Ionicons
                name="close-circle"
                size={20}
                color="#9ca3af"
                onPress={() => setSearchQuery('')}
                testID="close-circle"
              />
            )}
          </View>
        </View>

        {/* Results List */}
        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <UserListItem user={item} />}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: 16,
            flexGrow: 1,
          }}
          ListEmptyComponent={renderEmptyState}
          showsVerticalScrollIndicator={false}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
