import React, { useState } from 'react';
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
import { sanitizeUsername, sanitizeDisplayName, sanitizeEmail } from '../../utils/sanitization';
import { logger } from '../../utils/logger';

type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
};

type SignUpScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'SignUp'>;

interface SignUpScreenProps {
  navigation: SignUpScreenNavigationProp;
}

// Validation Functions
const validateEmail = (email: string): { valid: boolean; error?: string } => {
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    return { valid: false, error: 'Email is required' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail)) {
    return { valid: false, error: 'Please enter a valid email address' };
  }

  return { valid: true };
};

const validatePassword = (password: string): { valid: boolean; error?: string } => {
  if (!password) {
    return { valid: false, error: 'Password is required' };
  }

  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long' };
  }

  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);

  if (!hasLetter || !hasNumber) {
    return {
      valid: false,
      error: 'Password must contain at least one letter and one number',
    };
  }

  return { valid: true };
};

const validateUsername = (username: string): { valid: boolean; error?: string } => {
  const trimmedUsername = username.trim();

  if (!trimmedUsername) {
    return { valid: false, error: 'Username is required' };
  }

  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
  if (!usernameRegex.test(trimmedUsername)) {
    return {
      valid: false,
      error: 'Username must be 3-20 characters and contain only letters, numbers, and underscores',
    };
  }

  return { valid: true };
};

const validateDisplayName = (displayName: string): { valid: boolean; error?: string } => {
  const trimmedName = displayName.trim();

  if (!trimmedName) {
    return { valid: false, error: 'Display name is required' };
  }

  if (trimmedName.length < 1 || trimmedName.length > 50) {
    return {
      valid: false,
      error: 'Display name must be between 1 and 50 characters',
    };
  }

  return { valid: true };
};

export default function SignUpScreen({ navigation }: SignUpScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signUp } = useAuth();

  const handleSignUp = async () => {
    // Prevent double submission
    if (isSubmitting) {
      logger.debug('[SignUp] Form already submitting, ignoring duplicate submission');
      return;
    }

    setIsSubmitting(true);

    try {
      // Validate email
      const emailValidation = validateEmail(email);
      if (!emailValidation.valid) {
        Alert.alert('Invalid Email', emailValidation.error);
        setIsSubmitting(false);
        return;
      }

      // Validate password
      const passwordValidation = validatePassword(password);
      if (!passwordValidation.valid) {
        Alert.alert('Invalid Password', passwordValidation.error);
        setIsSubmitting(false);
        return;
      }

      // Validate username
      const usernameValidation = validateUsername(username);
      if (!usernameValidation.valid) {
        Alert.alert('Invalid Username', usernameValidation.error);
        setIsSubmitting(false);
        return;
      }

      // Validate display name
      const displayNameValidation = validateDisplayName(displayName);
      if (!displayNameValidation.valid) {
        Alert.alert('Invalid Display Name', displayNameValidation.error);
        setIsSubmitting(false);
        return;
      }

      // All validation passed, sanitize inputs and proceed with signup
      const sanitizedEmail = sanitizeEmail(email);
      const sanitizedUsername = sanitizeUsername(username);
      const sanitizedDisplayName = sanitizeDisplayName(displayName);

      const { error } = await signUp(
        sanitizedEmail,
        password,
        sanitizedUsername,
        sanitizedDisplayName
      );

      if (error) {
        Alert.alert('Sign Up Failed', error);
        return;
      }

      Alert.alert(
        'Success!',
        'Account created! Please check your email to verify your account.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      logger.error('Sign up error:', error);
      Alert.alert('Error', errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-background"
    >
      <ScrollView className="flex-1 px-6" contentContainerStyle={{ paddingTop: 60 }}>
        {/* Header */}
        <View className="items-center mb-8">
          <Text className="text-primary text-5xl font-headingBold mb-2">🍿</Text>
          <Text className="text-text text-3xl font-headingBold">Create Account</Text>
          <Text className="text-textSecondary text-base mt-2">
            Join Popcorn to discover your next favorite movie
          </Text>
        </View>

        {/* Display Name Input */}
        <View className="mb-4">
          <Text className="text-text text-sm mb-2 font-bodyMedium">Display Name</Text>
          <TextInput
            className="bg-card text-text px-4 py-3 rounded-lg border border-border"
            placeholder="John Doe"
            placeholderTextColor="#737373"
            value={displayName}
            onChangeText={setDisplayName}
            editable={!isSubmitting}
            accessible={true}
            accessibilityLabel="Display name"
            accessibilityHint="Enter your full name"
            autoComplete="name"
            textContentType="name"
          />
        </View>

        {/* Username Input */}
        <View className="mb-4">
          <Text className="text-text text-sm mb-2 font-bodyMedium">Username</Text>
          <TextInput
            className="bg-card text-text px-4 py-3 rounded-lg border border-border"
            placeholder="johndoe"
            placeholderTextColor="#737373"
            value={username}
            onChangeText={(text) => setUsername(text.toLowerCase().replace(/\s/g, ''))}
            autoCapitalize="none"
            editable={!isSubmitting}
            accessible={true}
            accessibilityLabel="Username"
            accessibilityHint="Choose a unique username, letters numbers and underscores only"
            autoComplete="username"
            textContentType="username"
          />
        </View>

        {/* Email Input */}
        <View className="mb-4">
          <Text className="text-text text-sm mb-2 font-bodyMedium">Email</Text>
          <TextInput
            className="bg-card text-text px-4 py-3 rounded-lg border border-border"
            placeholder="you@example.com"
            placeholderTextColor="#737373"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            editable={!isSubmitting}
            accessible={true}
            accessibilityLabel="Email address"
            accessibilityHint="Enter your email address"
            autoComplete="email"
            textContentType="emailAddress"
          />
        </View>

        {/* Password Input */}
        <View className="mb-6">
          <Text className="text-text text-sm mb-2 font-bodyMedium">Password</Text>
          <TextInput
            className="bg-card text-text px-4 py-3 rounded-lg border border-border"
            placeholder="••••••••"
            placeholderTextColor="#737373"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            editable={!isSubmitting}
            accessible={true}
            accessibilityLabel="Password"
            accessibilityHint="Create a secure password, at least 8 characters with letters and numbers"
            autoComplete="password-new"
            textContentType="newPassword"
          />
          <Text className="text-textTertiary text-xs mt-1">
            Must be at least 8 characters
          </Text>
        </View>

        {/* Create Account Button */}
        <TouchableOpacity
          className={`bg-primary py-4 rounded-lg mb-6 ${isSubmitting ? 'opacity-50' : ''}`}
          onPress={handleSignUp}
          disabled={isSubmitting}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Create Account"
          accessibilityHint="Tap to create your new account"
          accessibilityState={{ disabled: isSubmitting }}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text className="text-background text-center font-bodyBold text-lg">
              Create Account
            </Text>
          )}
        </TouchableOpacity>

        {/* Sign In Link */}
        <View className="flex-row justify-center mb-8">
          <Text className="text-textSecondary">Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text className="text-primary font-bodyMedium">Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
