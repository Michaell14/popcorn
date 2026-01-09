import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import HomeScreen from '../HomeScreen';
import { useActivityFeed } from '../../hooks/useActivityFeed';
import { useTrendingMovies } from '../../hooks/useMovies';

// Mock hooks
jest.mock('../../hooks/useActivityFeed');
jest.mock('../../hooks/useMovies');

// Mock navigation
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
  }),
}));

const mockActivity = [
  {
    id: 'activity-1',
    user_id: 'user-1',
    movie_id: 123,
    action_type: 'watched',
    rating: 8.5,
    review: 'Great movie! Really enjoyed it.',
    created_at: new Date().toISOString(),
    users: {
      id: 'user-1',
      username: 'john_doe',
      display_name: 'John Doe',
      avatar_url: null,
    },
    movies: {
      id: 123,
      title: 'Test Movie',
      poster_path: '/test.jpg',
      release_date: '2023-01-01',
    },
  },
  {
    id: 'activity-2',
    user_id: 'user-2',
    movie_id: 456,
    action_type: 'watched',
    rating: 7.0,
    review: null,
    created_at: new Date().toISOString(),
    users: {
      id: 'user-2',
      username: 'jane_smith',
      display_name: 'Jane Smith',
      avatar_url: null,
    },
    movies: {
      id: 456,
      title: 'Another Movie',
      poster_path: '/another.jpg',
      release_date: '2023-02-01',
    },
  },
];

const mockTrendingMovies = [
  {
    id: 1,
    title: 'Zootopia 2',
    poster_path: '/zootopia.jpg',
    release_date: '2024-01-01',
    overview: 'A great sequel',
    vote_average: 8.5,
  },
  {
    id: 2,
    title: 'Wicked',
    poster_path: '/wicked.jpg',
    release_date: '2024-02-01',
    overview: 'A magical movie',
    vote_average: 9.0,
  },
];

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    (useActivityFeed as jest.Mock).mockReturnValue({
      data: mockActivity,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    (useTrendingMovies as jest.Mock).mockReturnValue({
      data: mockTrendingMovies,
      isLoading: false,
      error: null,
    });
  });

  const renderComponent = () => {
    return render(
      <NavigationContainer>
        <HomeScreen />
      </NavigationContainer>
    );
  };

  it('should render Popcorn title in header', () => {
    const { getByText } = renderComponent();
    expect(getByText('Popcorn')).toBeTruthy();
  });

  it('should render notification bell icon', () => {
    const { UNSAFE_getByProps } = renderComponent();
    const notificationIcon = UNSAFE_getByProps({ name: 'notifications-outline' });
    expect(notificationIcon).toBeTruthy();
  });

  it('should render menu icon', () => {
    const { UNSAFE_getByProps } = renderComponent();
    const menuIcon = UNSAFE_getByProps({ name: 'menu-outline' });
    expect(menuIcon).toBeTruthy();
  });

  it('should render search bar with placeholder text', () => {
    const { getByPlaceholderText } = renderComponent();
    expect(getByPlaceholderText('Search movies, directors, actors')).toBeTruthy();
  });

  it('should render Featured Movies section', () => {
    const { getByText } = renderComponent();
    expect(getByText('Featured Movies')).toBeTruthy();
  });

  it('should render Your Feed header', () => {
    const { getByText } = renderComponent();
    expect(getByText('Your Feed:')).toBeTruthy();
  });

  it('should render activity feed items', () => {
    const { getByText } = renderComponent();
    expect(getByText('Test Movie')).toBeTruthy();
    expect(getByText('Another Movie')).toBeTruthy();
  });

  it('should display user names in activity feed', () => {
    const { getByText } = renderComponent();
    expect(getByText('John Doe')).toBeTruthy();
    expect(getByText('Jane Smith')).toBeTruthy();
  });

  it.skip('should navigate to Discover when search is submitted', () => {
    // TODO: Fix this test - submitEditing event needs proper setup
    const { getByPlaceholderText } = renderComponent();
    const searchInput = getByPlaceholderText('Search movies, directors, actors');

    fireEvent.changeText(searchInput, 'Inception');
    fireEvent(searchInput, 'submitEditing', { nativeEvent: { text: 'Inception' } });

    expect(mockNavigate).toHaveBeenCalledWith('Discover', { query: 'Inception' });
  });

  it('should show loading state when activity feed is loading', () => {
    (useActivityFeed as jest.Mock).mockReturnValue({
      data: [],
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText } = renderComponent();
    // Header should still be visible
    expect(getByText('Popcorn')).toBeTruthy();
  });

  it('should show error state when activity feed fails to load', () => {
    (useActivityFeed as jest.Mock).mockReturnValue({
      data: [],
      isLoading: false,
      error: { message: 'Failed to load activity feed' },
      refetch: jest.fn(),
    });

    const { getByText } = renderComponent();
    expect(getByText('Oops! Something went wrong')).toBeTruthy();
    expect(getByText('Failed to load activity feed')).toBeTruthy();
  });

  it('should show empty state when no activities exist', () => {
    (useActivityFeed as jest.Mock).mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText } = renderComponent();
    expect(getByText('No Activity Yet')).toBeTruthy();
    expect(getByText('Start watching movies or follow friends to see activity here')).toBeTruthy();
  });

  it('should navigate to MoodMeter when Discover Movies button is tapped in empty state', async () => {
    (useActivityFeed as jest.Mock).mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    const { getByText } = renderComponent();
    const discoverButton = getByText('Discover Movies');

    fireEvent.press(discoverButton);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('MoodMeter');
    });
  });
});
