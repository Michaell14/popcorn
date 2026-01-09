import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import ProfileScreen from '../ProfileScreen';
import { useAuth } from '../../contexts/AuthContext';
import { useUserMoviesList } from '../../hooks/useUserMovies';
import { useActivityFeed } from '../../hooks/useSocial';

// Mock hooks
jest.mock('../../contexts/AuthContext');
jest.mock('../../hooks/useUserMovies');
jest.mock('../../hooks/useSocial');

// Mock navigation
const mockNavigate = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
  goBack: jest.fn(),
  setOptions: jest.fn(),
};

const mockUserProfile = {
  id: 'test-user-id',
  username: 'limich19',
  display_name: 'Michael Li',
  bio: 'md | penn; I love watching movies and exploring new genres!',
  avatar_url: null,
};

const mockWatchedMovies = [
  { id: '1', movie_id: 123, status: 'watched', review: 'Great movie!' },
  { id: '2', movie_id: 456, status: 'watched', review: null },
];

const mockBookmarkedMovies = [
  { id: '3', movie_id: 789, status: 'bookmarked' },
];

const mockAvoidedMovies = [
  { id: '4', movie_id: 101, status: 'avoided' },
];

const mockActivity = [
  {
    id: 'activity-1',
    user_id: 'test-user-id',
    movie_id: 123,
    action_type: 'watched',
    rating: 8.5,
    review: 'Amazing film!',
    created_at: new Date().toISOString(),
    users: mockUserProfile,
    movies: {
      id: 123,
      title: 'Test Movie',
      poster_path: '/test.jpg',
      release_date: '2023-01-01',
    },
  },
];

describe('ProfileScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    (useAuth as jest.Mock).mockReturnValue({
      userProfile: mockUserProfile,
      profileLoading: false,
      profileError: null,
      signOut: jest.fn(),
    });

    (useUserMoviesList as jest.Mock).mockImplementation((status) => {
      if (status === 'watched') return { data: mockWatchedMovies };
      if (status === 'bookmarked') return { data: mockBookmarkedMovies };
      if (status === 'avoided') return { data: mockAvoidedMovies };
      return { data: [] };
    });

    (useActivityFeed as jest.Mock).mockReturnValue({
      data: mockActivity,
      isLoading: false,
    });
  });

  const renderComponent = () => {
    return render(
      <NavigationContainer>
        <ProfileScreen navigation={mockNavigation} />
      </NavigationContainer>
    );
  };

  it('should render username handle in header', () => {
    const { getByText } = renderComponent();
    expect(getByText('@limich19')).toBeTruthy();
  });

  it('should display user profile information', () => {
    const { getByText } = renderComponent();

    expect(getByText('Michael Li')).toBeTruthy();
    expect(getByText('md | penn; I love watching movies and exploring new genres!')).toBeTruthy();
  });

  it('should display stats (reviews/followers/following)', () => {
    const { getByText } = renderComponent();

    // Check that stat labels exist
    expect(getByText('reviews')).toBeTruthy();
    expect(getByText('followers')).toBeTruthy();
    expect(getByText('following')).toBeTruthy();
  });

  it('should display three list rows (Watched, Bookmarked, Avoided)', () => {
    const { getByText } = renderComponent();

    expect(getByText('Watched')).toBeTruthy();
    expect(getByText('Bookmarked')).toBeTruthy();
    expect(getByText('Avoided')).toBeTruthy();
  });

  it('should display correct counts for lists', () => {
    const { getAllByText } = renderComponent();

    expect(getAllByText('2').length).toBeGreaterThan(0); // Watched count
    expect(getAllByText('1').length).toBeGreaterThan(0); // Bookmarked and avoided counts
  });

  it('should navigate to Lists screen when tapping watched list', async () => {
    const { getByText } = renderComponent();

    const watchedRow = getByText('Watched');
    fireEvent.press(watchedRow.parent?.parent || watchedRow);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('Lists', { initialTab: 'watched' });
    });
  });

  it('should display Recent Reviews section', () => {
    const { getByText } = renderComponent();

    expect(getByText('Recent Reviews:')).toBeTruthy();
  });

  it('should display "You" instead of username in activity when isOwnProfile is true', () => {
    const { getByText } = renderComponent();

    expect(getByText('You')).toBeTruthy();
    expect(getByText('watched')).toBeTruthy();
  });

  it('should display edit profile and share profile buttons', () => {
    const { getByText } = renderComponent();

    expect(getByText('edit profile')).toBeTruthy();
    expect(getByText('share profile')).toBeTruthy();
  });

  it('should show loading state when profile is loading', () => {
    (useAuth as jest.Mock).mockReturnValue({
      userProfile: null,
      profileLoading: true,
      profileError: null,
      signOut: jest.fn(),
    });

    const { getByText } = renderComponent();

    expect(getByText('Loading profile...')).toBeTruthy();
  });

  it('should show error state when profile fails to load', () => {
    (useAuth as jest.Mock).mockReturnValue({
      userProfile: null,
      profileLoading: false,
      profileError: 'Failed to load profile',
      signOut: jest.fn(),
    });

    const { getAllByText } = renderComponent();

    expect(getAllByText('Failed to load profile').length).toBeGreaterThan(0);
  });

  it('should display empty state when no reviews exist', () => {
    (useActivityFeed as jest.Mock).mockReturnValue({
      data: [],
      isLoading: false,
    });

    const { getByText } = renderComponent();

    expect(getByText('No reviews yet')).toBeTruthy();
  });
});
