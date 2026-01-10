import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import UserAvatar from '@/components/ui/UserAvatar';
import { useFollowers, useFollowing } from '@/hooks/useSocial';
import { useAuth } from '@/contexts/AuthContext';
import type { ProfileStackParamList } from '@/types/navigation';

type FollowersScreenRouteProp = RouteProp<ProfileStackParamList, 'FollowersScreen'>;
type FollowersScreenNavigationProp = NativeStackNavigationProp<ProfileStackParamList, 'FollowersScreen'>;

interface FollowersScreenProps {
  route: FollowersScreenRouteProp;
  navigation: FollowersScreenNavigationProp;
}

interface User {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
}

export default function FollowersScreen({ route, navigation }: FollowersScreenProps) {
  const { userId, username, tab: initialTab } = route.params;
  const [activeTab, setActiveTab] = useState<'followers' | 'following'>(initialTab || 'followers');
  const { userProfile } = useAuth();
  const currentUserId = userProfile?.id;

  // Fetch followers or following based on active tab
  const { data: followers, isLoading: followersLoading } = useFollowers(userId);
  const { data: following, isLoading: followingLoading } = useFollowing(userId);

  const users = activeTab === 'followers' ? followers : following;
  const isLoading = activeTab === 'followers' ? followersLoading : followingLoading;

  const handleUserPress = (user: User) => {
    if (user.id === currentUserId) {
      // Navigate back to own profile
      navigation.goBack();
    } else {
      // Navigate to user profile
      navigation.navigate('UserProfile', { userId: user.id });
    }
  };

  const renderUser = ({ item }: { item: User }) => (
    <TouchableOpacity
      className="flex-row items-center px-4 py-3 border-b border-border/30"
      onPress={() => handleUserPress(item)}
      activeOpacity={0.7}
    >
      <UserAvatar uri={item.avatar_url} name={item.display_name} size={48} />
      <View className="ml-3 flex-1">
        <Text className="text-text font-bodyBold text-base">
          {item.display_name}
        </Text>
        <Text className="text-textSecondary text-sm">
          @{item.username}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#737373" />
    </TouchableOpacity>
  );

  const renderEmpty = () => (
    <View className="flex-1 items-center justify-center p-8">
      <Ionicons name="people-outline" size={64} color="#737373" />
      <Text className="text-text font-bodyBold text-xl mt-4 text-center">
        {activeTab === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
      </Text>
      <Text className="text-textSecondary text-center mt-2">
        {activeTab === 'followers'
          ? "When people follow you, they'll appear here"
          : "Follow users to see their activity in your feed"}
      </Text>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="flex-row items-center px-4 py-3 border-b border-border/30">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="mr-3"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text className="text-text font-bodyBold text-lg">
          {username}
        </Text>
      </View>

      {/* Tabs */}
      <View className="flex-row border-b border-border/30">
        <TouchableOpacity
          onPress={() => setActiveTab('followers')}
          className={`flex-1 py-4 ${
            activeTab === 'followers' ? 'border-b-2 border-primary' : ''
          }`}
        >
          <Text
            className={`text-center font-bodyBold ${
              activeTab === 'followers' ? 'text-primary' : 'text-textSecondary'
            }`}
          >
            Followers {followers ? `(${followers.length})` : ''}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('following')}
          className={`flex-1 py-4 ${
            activeTab === 'following' ? 'border-b-2 border-primary' : ''
          }`}
        >
          <Text
            className={`text-center font-bodyBold ${
              activeTab === 'following' ? 'text-primary' : 'text-textSecondary'
            }`}
          >
            Following {following ? `(${following.length})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {/* User list */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#fbbf24" />
        </View>
      ) : users && users.length > 0 ? (
        <FlatList
          data={users}
          renderItem={renderUser}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      ) : (
        renderEmpty()
      )}
    </SafeAreaView>
  );
}
