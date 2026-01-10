import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import DiscoverScreen from '../screens/DiscoverScreen';
import MoodMeterScreen from '../screens/MoodMeterScreen';
import SuggestionsScreen from '../screens/SuggestionsScreen';
import ListsScreen from '../screens/ListsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { UserProfileScreen } from '../screens/profile/UserProfileScreen';
import FollowersScreen from '../screens/profile/FollowersScreen';
import MovieDetailScreen from '../screens/MovieDetailScreen';
import PostDetailsScreen from '../screens/PostDetailsScreen';
import type {
  TabNavigatorParamList,
  MoodStackParamList,
  ListsStackParamList,
  DiscoverStackParamList,
  HomeStackParamList,
  ProfileStackParamList,
} from '../types/navigation';

const Tab = createBottomTabNavigator<TabNavigatorParamList>();
const MoodStack = createNativeStackNavigator<MoodStackParamList>();
const ListsStack = createNativeStackNavigator<ListsStackParamList>();
const DiscoverStack = createNativeStackNavigator<DiscoverStackParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();

function MoodMeterStack() {
  return (
    <MoodStack.Navigator screenOptions={{ headerShown: false }}>
      <MoodStack.Screen name="MoodMeterMain" component={MoodMeterScreen} />
      <MoodStack.Screen name="Suggestions" component={SuggestionsScreen} />
      <MoodStack.Screen name="MovieDetail" component={MovieDetailScreen} />
      <MoodStack.Screen
        name="UserProfile"
        component={UserProfileScreen}
        options={{ presentation: 'card' }}
      />
    </MoodStack.Navigator>
  );
}

function ListsStackScreen() {
  return (
    <ListsStack.Navigator screenOptions={{ headerShown: false }}>
      <ListsStack.Screen name="ListsMain" component={ListsScreen} />
      <ListsStack.Screen name="MovieDetail" component={MovieDetailScreen} />
      <ListsStack.Screen
        name="UserProfile"
        component={UserProfileScreen}
        options={{ presentation: 'card' }}
      />
    </ListsStack.Navigator>
  );
}

function DiscoverStackScreen() {
  return (
    <DiscoverStack.Navigator screenOptions={{ headerShown: false }}>
      <DiscoverStack.Screen name="DiscoverMain" component={DiscoverScreen} />
      <DiscoverStack.Screen name="MovieDetail" component={MovieDetailScreen} />
      <DiscoverStack.Screen
        name="UserProfile"
        component={UserProfileScreen}
        options={{ presentation: 'card' }}
      />
    </DiscoverStack.Navigator>
  );
}

function HomeStackScreen() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="HomeMain" component={HomeScreen} />
      <HomeStack.Screen name="MovieDetail" component={MovieDetailScreen} />
      <HomeStack.Screen name="PostDetails" component={PostDetailsScreen} />
      <HomeStack.Screen
        name="UserProfile"
        component={UserProfileScreen}
        options={{ presentation: 'card' }}
      />
    </HomeStack.Navigator>
  );
}

function ProfileStackScreen() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen name="ProfileMain" component={ProfileScreen} />
      <ProfileStack.Screen name="MovieDetail" component={MovieDetailScreen} />
      <ProfileStack.Screen name="PostDetails" component={PostDetailsScreen} />
      <ProfileStack.Screen
        name="UserProfile"
        component={UserProfileScreen}
        options={{ presentation: 'card' }}
      />
      <ProfileStack.Screen
        name="FollowersScreen"
        component={FollowersScreen}
        options={{ presentation: 'card' }}
      />
    </ProfileStack.Navigator>
  );
}

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#2a2a2a',
          borderTopColor: '#404040',
          height: 85,
          paddingBottom: 30,
          paddingTop: 8,
        },
        tabBarActiveTintColor: '#ffffff',
        tabBarInactiveTintColor: '#a3a3a3',
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home';
          let accessibilityLabel = '';

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
            accessibilityLabel = 'Home tab';
          } else if (route.name === 'Discover') {
            iconName = focused ? 'search' : 'search-outline';
            accessibilityLabel = 'Discover tab';
          } else if (route.name === 'MoodMeter') {
            iconName = focused ? 'heart' : 'heart-outline';
            accessibilityLabel = 'Mood Meter tab';
            size = 32; // Larger for center tab
          } else if (route.name === 'Lists') {
            iconName = focused ? 'bookmark' : 'bookmark-outline';
            accessibilityLabel = 'Lists tab';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
            accessibilityLabel = 'Profile tab';
          }

          return (
            <Ionicons
              name={iconName}
              size={size}
              color={color}
              accessible={true}
              accessibilityLabel={accessibilityLabel}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeStackScreen}
        options={{ tabBarAccessibilityLabel: 'Home tab' }}
      />
      <Tab.Screen
        name="Discover"
        component={DiscoverStackScreen}
        options={{ tabBarAccessibilityLabel: 'Discover tab' }}
      />
      <Tab.Screen
        name="MoodMeter"
        component={MoodMeterStack}
        options={{
          tabBarLabel: 'Mood',
          tabBarAccessibilityLabel: 'Mood Meter tab',
        }}
      />
      <Tab.Screen
        name="Lists"
        component={ListsStackScreen}
        options={{ tabBarAccessibilityLabel: 'Lists tab' }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStackScreen}
        options={{ tabBarAccessibilityLabel: 'Profile tab' }}
      />
    </Tab.Navigator>
  );
}
