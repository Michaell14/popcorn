import type { NavigatorScreenParams } from '@react-navigation/native';
import type { MovieRecommendation } from './recommendation';

// Mood Stack Params
export type MoodStackParamList = {
  MoodMeterMain: undefined;
  Suggestions: { recommendations: MovieRecommendation[] };
  MovieDetail: { movieId: number };
  UserProfile: { userId: string };
};

// Lists Stack Params
export type ListsStackParamList = {
  ListsMain: undefined;
  MovieDetail: { movieId: number };
  UserProfile: { userId: string };
};

// Discover Stack Params
export type DiscoverStackParamList = {
  DiscoverMain: { autoFocus?: boolean } | undefined;
  MovieDetail: { movieId: number };
  UserProfile: { userId: string };
};

// Home Stack Params
export type HomeStackParamList = {
  HomeMain: undefined;
  MovieDetail: { movieId: number };
  PostDetails: { activityId: string };
  UserProfile: { userId: string };
};

// Profile Stack Params
export type ProfileStackParamList = {
  ProfileMain: { userId?: string } | undefined;
  EditProfile: undefined;
  MovieDetail: { movieId: number };
  PostDetails: { activityId: string };
  UserProfile: { userId: string };
  FollowersScreen: { userId: string; username: string; tab: 'followers' | 'following' };
};

// Tab Navigator Params
export type TabNavigatorParamList = {
  Home: NavigatorScreenParams<HomeStackParamList>;
  Discover: NavigatorScreenParams<DiscoverStackParamList>;
  MoodMeter: NavigatorScreenParams<MoodStackParamList>;
  Lists: NavigatorScreenParams<ListsStackParamList>;
  Profile: NavigatorScreenParams<ProfileStackParamList>;
};

// Root Navigator Params (for auth and main app)
export type RootNavigatorParamList = {
  Auth: undefined;
  Main: NavigatorScreenParams<TabNavigatorParamList>;
};
