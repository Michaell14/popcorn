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
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../contexts/AuthContext';
import { logger } from '../../utils/logger';

type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
};

type LoginScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

interface LoginScreenProps {
  navigation: LoginScreenNavigationProp;
}

export default function LoginScreen({ navigation }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signIn, signInWithGoogle, signInWithApple } = useAuth();

  const handleEmailLogin = async () => {
    // Prevent double submission
    if (isSubmitting) {
      logger.debug('[Login] Form already submitting, ignoring duplicate submission');
      return;
    }

    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsSubmitting(true);
    const { error } = await signIn(email, password);
    setIsSubmitting(false);

    if (error) {
      Alert.alert('Login Failed', error);
    }
  };

  const handleGoogleLogin = async () => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    const { error } = await signInWithGoogle();
    setIsSubmitting(false);

    if (error) {
      Alert.alert('Login Failed', error);
    }
  };

  const handleAppleLogin = async () => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    const { error} = await signInWithApple();
    setIsSubmitting(false);

    if (error) {
      Alert.alert('Login Failed', error);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-background"
    >
      <View className="flex-1 px-6 justify-center">
        {/* Logo/Title */}
        <View className="items-center mb-12">
          <Text className="text-primary text-5xl font-headingBold mb-2">🍿</Text>
          <Text className="text-text text-3xl font-headingBold">Popcorn</Text>
          <Text className="text-textSecondary text-base mt-2">
            Discover movies for your mood
          </Text>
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
            accessibilityHint="Enter your password"
            autoComplete="password"
            textContentType="password"
          />
        </View>

        {/* Sign In Button */}
        <TouchableOpacity
          className={`bg-primary py-4 rounded-lg mb-6 ${isSubmitting ? 'opacity-50' : ''}`}
          onPress={handleEmailLogin}
          disabled={isSubmitting}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Sign In"
          accessibilityHint="Tap to log into your account"
          accessibilityState={{ disabled: isSubmitting }}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text className="text-background text-center font-bodyBold text-lg">
              Sign In
            </Text>
          )}
        </TouchableOpacity>

        {/* Divider - Uncomment when OAuth is configured */}
        {/* <View className="flex-row items-center mb-6">
          <View className="flex-1 h-px bg-border" />
          <Text className="text-textSecondary mx-4">or continue with</Text>
          <View className="flex-1 h-px bg-border" />
        </View> */}

        {/* Social Login Buttons - Uncomment when OAuth is configured */}
        {/* <View className="gap-3 mb-8">
          <TouchableOpacity
            className="bg-card border border-border py-4 rounded-lg flex-row items-center justify-center"
            onPress={handleGoogleLogin}
            disabled={loading}
          >
            <Ionicons name="logo-google" size={20} color="#ffffff" />
            <Text className="text-text ml-2 font-bodyMedium">Continue with Google</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="bg-card border border-border py-4 rounded-lg flex-row items-center justify-center"
            onPress={handleAppleLogin}
            disabled={loading}
          >
            <Ionicons name="logo-apple" size={20} color="#ffffff" />
            <Text className="text-text ml-2 font-bodyMedium">Continue with Apple</Text>
          </TouchableOpacity>
        </View> */}

        {/* Sign Up Link */}
        <View className="flex-row justify-center">
          <Text className="text-textSecondary">Don't have an account? </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('SignUp')}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Sign Up"
            accessibilityHint="Navigate to sign up screen to create a new account"
          >
            <Text className="text-primary font-bodyMedium">Sign Up</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
