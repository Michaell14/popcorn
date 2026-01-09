import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../services/supabase';
import { logger } from '../../utils/logger';

type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
  EditProfile: undefined;
};

type EditProfileScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'EditProfile'>;

interface EditProfileScreenProps {
  navigation: EditProfileScreenNavigationProp;
}

export default function EditProfileScreen({ navigation }: EditProfileScreenProps) {
  const { userProfile, refreshProfile } = useAuth();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setUsername(userProfile.username || '');
      setDisplayName(userProfile.display_name || '');
      setBio(userProfile.bio || '');
    }
  }, [userProfile]);

  const handleSave = async () => {
    if (!username || !displayName) {
      Alert.alert('Error', 'Username and display name are required');
      return;
    }

    if (username.length < 3) {
      Alert.alert('Error', 'Username must be at least 3 characters');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('users')
        .update({
          username: username.toLowerCase().replace(/\s/g, ''),
          display_name: displayName,
          bio: bio || null,
        })
        .eq('id', userProfile?.id);

      if (error) {
        logger.error('[EditProfile] Error updating profile:', error);
        Alert.alert('Error', error.message);
      } else {
        logger.debug('[EditProfile] Profile updated successfully');
        await refreshProfile();
        Alert.alert('Success', 'Profile updated successfully!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update profile';
      logger.error('[EditProfile] Exception:', err);
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-background"
    >
      <ScrollView className="flex-1">
        <View className="p-6">
          {/* Header */}
          <View className="flex-row items-center mb-6 mt-4">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="mr-4"
            >
              <Text className="text-primary text-lg">Cancel</Text>
            </TouchableOpacity>
            <Text className="text-text text-2xl font-headingBold flex-1">
              Edit Profile
            </Text>
          </View>

          {/* Avatar Placeholder */}
          <View className="items-center mb-6">
            <View className="w-24 h-24 bg-card rounded-full items-center justify-center border-2 border-primary">
              <Text className="text-5xl">👤</Text>
            </View>
            <Text className="text-textSecondary text-sm mt-2">
              Profile photo coming soon
            </Text>
          </View>

          {/* Display Name */}
          <View className="mb-4">
            <Text className="text-text text-sm mb-2 font-bodyMedium">
              Display Name
            </Text>
            <TextInput
              className="bg-card text-text px-4 py-3 rounded-lg border border-border"
              placeholder="John Doe"
              placeholderTextColor="#737373"
              value={displayName}
              onChangeText={setDisplayName}
              editable={!loading}
            />
          </View>

          {/* Username */}
          <View className="mb-4">
            <Text className="text-text text-sm mb-2 font-bodyMedium">
              Username
            </Text>
            <TextInput
              className="bg-card text-text px-4 py-3 rounded-lg border border-border"
              placeholder="johndoe"
              placeholderTextColor="#737373"
              value={username}
              onChangeText={(text) =>
                setUsername(text.toLowerCase().replace(/\s/g, ''))
              }
              autoCapitalize="none"
              editable={!loading}
            />
            <Text className="text-textTertiary text-xs mt-1">
              Must be at least 3 characters, no spaces
            </Text>
          </View>

          {/* Bio */}
          <View className="mb-6">
            <Text className="text-text text-sm mb-2 font-bodyMedium">
              Bio (Optional)
            </Text>
            <TextInput
              className="bg-card text-text px-4 py-3 rounded-lg border border-border"
              placeholder="Tell us about yourself..."
              placeholderTextColor="#737373"
              value={bio}
              onChangeText={setBio}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              editable={!loading}
            />
          </View>

          {/* Save Button */}
          <TouchableOpacity
            className="bg-primary py-4 rounded-lg"
            onPress={handleSave}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text className="text-background text-center font-bodyBold text-lg">
                Save Changes
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
