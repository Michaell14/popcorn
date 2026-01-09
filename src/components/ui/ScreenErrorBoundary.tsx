import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { logger } from '../../utils/logger';

interface Props {
  children: React.ReactNode;
  screenName?: string;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ScreenErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    logger.error(`Error in ${this.props.screenName || 'screen'}:`, error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View className="flex-1 bg-background items-center justify-center p-6">
          <Ionicons name="warning-outline" size={64} color="#ef4444" />

          <Text className="text-text text-xl font-bodyBold mt-6 mb-2 text-center">
            Something went wrong
          </Text>

          <Text className="text-textSecondary text-center mb-2">
            {this.props.screenName ? `Error in ${this.props.screenName}` : 'An error occurred'}
          </Text>

          {__DEV__ && this.state.error && (
            <Text className="text-error text-xs text-center mb-6 px-4">
              {this.state.error.message}
            </Text>
          )}

          <TouchableOpacity
            onPress={this.handleReset}
            className="bg-primary px-6 py-3 rounded-lg"
            activeOpacity={0.7}
          >
            <Text className="text-background font-bodyBold">Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}
