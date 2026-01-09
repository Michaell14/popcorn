import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { logger } from '../../utils/logger';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    // Update state so the next render will show the fallback UI
    return { hasError: true };
  }

  componentDidCatch(_error: Error, errorInfo: ErrorInfo) {
    // Log error to console or error reporting service
    logger.error('ErrorBoundary caught an error:', _error, errorInfo);

    this.setState({
      error: _error,
      errorInfo,
    });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI can be provided via props
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <View className="flex-1 bg-background items-center justify-center px-6">
          {/* Error Icon */}
          <View className="bg-error/20 p-6 rounded-full mb-6">
            <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
          </View>

          {/* Error Message */}
          <Text className="text-text text-2xl font-bold text-center mb-2">
            Oops, something went wrong
          </Text>
          <Text className="text-textSecondary text-center mb-8">
            We encountered an unexpected error. Don't worry, your data is safe.
          </Text>

          {/* Action Buttons */}
          <TouchableOpacity
            className="bg-primary px-8 py-4 rounded-xl mb-4 w-full max-w-xs"
            onPress={this.handleReset}
            activeOpacity={0.8}
          >
            <Text className="text-background text-center font-bold text-base">
              Try Again
            </Text>
          </TouchableOpacity>

          {/* Error Details (Development Only) */}
          {__DEV__ && this.state.error && (
            <ScrollView className="mt-8 w-full max-w-md bg-card rounded-lg p-4 max-h-64">
              <Text className="text-error font-bold mb-2">Error Details (Dev Only):</Text>
              <Text className="text-textSecondary text-xs font-mono">
                {this.state.error.toString()}
              </Text>
              {this.state.errorInfo && (
                <>
                  <Text className="text-error font-bold mt-4 mb-2">Component Stack:</Text>
                  <Text className="text-textSecondary text-xs font-mono">
                    {this.state.errorInfo.componentStack}
                  </Text>
                </>
              )}
            </ScrollView>
          )}
        </View>
      );
    }

    return this.props.children;
  }
}

// Hook-based error boundary trigger for testing
export function ThrowError({ shouldThrow = false }: { shouldThrow?: boolean }) {
  if (shouldThrow) {
    throw new Error('Test error from ErrorBoundary');
  }
  return null;
}
