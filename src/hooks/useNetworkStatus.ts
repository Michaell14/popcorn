import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { logger } from '../utils/logger';

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState<boolean | null>(true);

  useEffect(() => {
    // Subscribe to network state updates
    const unsubscribe = NetInfo.addEventListener(state => {
      logger.debug('[NetworkStatus] Connection type:', state.type);
      logger.debug('[NetworkStatus] Is connected:', state.isConnected);
      logger.debug('[NetworkStatus] Is internet reachable:', state.isInternetReachable);

      setIsOnline(state.isConnected ?? false);
      setIsInternetReachable(state.isInternetReachable);
    });

    // Fetch initial network state
    NetInfo.fetch().then(state => {
      setIsOnline(state.isConnected ?? false);
      setIsInternetReachable(state.isInternetReachable);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return {
    isOnline,
    isInternetReachable,
    isOffline: !isOnline || isInternetReachable === false,
  };
}
