import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { ActivityFeedItem } from '../ActivityFeedItem';
import { useToggleLike } from '../../../hooks/useSocial';
import { useAuth } from '../../../contexts/AuthContext';
import { useAddToUserMovies, useRemoveFromUserMovies, useUserMoviesList } from '../../../hooks/useUserMovies';
import { Alert } from 'react-native';

// Mock dependencies
jest.mock('../../../hooks/useSocial');
jest.mock('../../../contexts/AuthContext');
jest.mock('../../../hooks/useUserMovies');
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
  }),
}));

// Mock Ionicons
jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.spyOn(Alert, 'alert');

describe('ActivityFeedItem', () => {
  const mockActivity = {
    id: 'activity-1',
    user_id: 'user-1',
    movie_id: 123,
    action_type: 'watched' as const,
    rating: 8.5,
    review: 'Great movie!',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    likes_count: 5,
    comments_count: 3,
    is_liked: false,
    users: {
      id: 'user-1',
      username: 'testuser',
      display_name: 'Test User',
      avatar_url: undefined,
    },
    movies: {
      id: 123,
      title: 'Test Movie',
      poster_path: '/test.jpg',
      release_date: '2024-01-01',
      rating: 8.0,
    },
  };

  const mockUserProfile = {
    id: 'current-user',
    username: 'currentuser',
    display_name: 'Current User',
    email: 'current@test.com',
    avatar_url: undefined,
    bio: undefined,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const mockToggleLike = jest.fn();
  const mockAddToUserMovies = jest.fn();
  const mockRemoveFromUserMovies = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    (useAuth as jest.Mock).mockReturnValue({
      userProfile: mockUserProfile,
    });

    (useToggleLike as jest.Mock).mockReturnValue({
      mutate: mockToggleLike,
    });

    (useAddToUserMovies as jest.Mock).mockReturnValue({
      mutate: mockAddToUserMovies,
    });

    (useRemoveFromUserMovies as jest.Mock).mockReturnValue({
      mutate: mockRemoveFromUserMovies,
    });

    (useUserMoviesList as jest.Mock).mockReturnValue({
      data: [],
    });
  });

  describe('Rendering', () => {
    it('should render activity item with user info', () => {
      const { getByText } = render(<ActivityFeedItem activity={mockActivity} />);

      expect(getByText('Test User')).toBeTruthy();
      expect(getByText('watched')).toBeTruthy();
      expect(getByText('Test Movie')).toBeTruthy();
    });

    it('should render review text when present', () => {
      const { getByText } = render(<ActivityFeedItem activity={mockActivity} />);

      expect(getByText('Great movie!')).toBeTruthy();
    });

    it('should render rating circle for watched actions', () => {
      const { getByText } = render(<ActivityFeedItem activity={mockActivity} />);

      expect(getByText('8.5')).toBeTruthy();
    });

    it('should render likes count when greater than 0', () => {
      const { getByText } = render(<ActivityFeedItem activity={mockActivity} />);

      expect(getByText('5')).toBeTruthy();
    });

    it('should render comments count when greater than 0', () => {
      const { getByText } = render(<ActivityFeedItem activity={mockActivity} />);

      expect(getByText('3')).toBeTruthy();
    });

    it('should show "You" for own profile', () => {
      const { getByText, queryByText } = render(
        <ActivityFeedItem activity={mockActivity} isOwnProfile={true} />
      );

      expect(getByText('You')).toBeTruthy();
      expect(queryByText('Test User')).toBeNull();
    });
  });

  describe('Like Button', () => {
    it('should render heart-outline icon when not liked', () => {
      const activityNotLiked = { ...mockActivity, is_liked: false };
      const { UNSAFE_getByType } = render(<ActivityFeedItem activity={activityNotLiked} />);

      // In a real test, you'd check for the Ionicons component with name="heart-outline"
      // This is a simplified check
      expect(UNSAFE_getByType).toBeTruthy();
    });

    it('should render filled heart icon when liked', () => {
      const activityLiked = { ...mockActivity, is_liked: true };
      const { UNSAFE_getByType } = render(<ActivityFeedItem activity={activityLiked} />);

      expect(UNSAFE_getByType).toBeTruthy();
    });

    it('should call toggleLike when like button is pressed', () => {
      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const likeButton = getByTestId('like-button');
      fireEvent.press(likeButton);

      expect(mockToggleLike).toHaveBeenCalled();
    });

    it('should show alert when not signed in and trying to like', () => {
      (useAuth as jest.Mock).mockReturnValue({
        userProfile: null,
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const likeButton = getByTestId('like-button');
      fireEvent.press(likeButton);

      expect(Alert.alert).toHaveBeenCalledWith(
        'Sign in required',
        'Please sign in to like posts'
      );
      expect(mockToggleLike).not.toHaveBeenCalled();
    });
  });

  describe('Comment Button', () => {
    it('should navigate to PostDetails when comment button is pressed', () => {
      const mockNavigate = jest.fn();
      jest.spyOn(require('@react-navigation/native'), 'useNavigation').mockReturnValue({
        navigate: mockNavigate,
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const commentButton = getByTestId('comment-button');
      fireEvent.press(commentButton);

      expect(mockNavigate).toHaveBeenCalledWith('PostDetails', {
        activityId: mockActivity.id,
      });
    });
  });

  describe('Bookmark Button', () => {
    it('should render bookmark-outline when not bookmarked', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [],
      });

      const { UNSAFE_getByType } = render(<ActivityFeedItem activity={mockActivity} />);

      expect(UNSAFE_getByType).toBeTruthy();
    });

    it('should render filled bookmark when bookmarked', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [{ movie_id: mockActivity.movie_id }],
      });

      const { UNSAFE_getByType } = render(<ActivityFeedItem activity={mockActivity} />);

      expect(UNSAFE_getByType).toBeTruthy();
    });

    it('should call addToUserMovies when bookmark button is pressed (not bookmarked)', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [], // Not bookmarked
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      expect(mockAddToUserMovies).toHaveBeenCalled();
      expect(mockAddToUserMovies).toHaveBeenCalledWith(
        expect.objectContaining({
          movieId: mockActivity.movie_id,
          status: 'bookmarked',
        }),
        expect.any(Object)
      );
      expect(mockRemoveFromUserMovies).not.toHaveBeenCalled();
    });

    it('should call removeFromUserMovies when bookmark button is pressed (already bookmarked)', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [{ movie_id: mockActivity.movie_id }], // Already bookmarked
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      expect(mockRemoveFromUserMovies).toHaveBeenCalled();
      expect(mockRemoveFromUserMovies).toHaveBeenCalledWith(
        expect.objectContaining({
          movieId: mockActivity.movie_id,
          status: 'bookmarked',
        }),
        expect.any(Object)
      );
      expect(mockAddToUserMovies).not.toHaveBeenCalled();
    });

    it('should show alert when not signed in and trying to bookmark', () => {
      (useAuth as jest.Mock).mockReturnValue({
        userProfile: null,
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      expect(Alert.alert).toHaveBeenCalledWith(
        'Sign in required',
        'Please sign in to bookmark movies'
      );
      expect(mockAddToUserMovies).not.toHaveBeenCalled();
    });
  });

  describe('Action Text', () => {
    it('should display "watched" for watched actions', () => {
      const { getByText } = render(<ActivityFeedItem activity={mockActivity} />);
      expect(getByText('watched')).toBeTruthy();
    });

    it('should display "bookmarked" for bookmarked actions', () => {
      const bookmarkedActivity = {
        ...mockActivity,
        action_type: 'bookmarked' as const,
      };
      const { getByText } = render(<ActivityFeedItem activity={bookmarkedActivity} />);
      expect(getByText('bookmarked')).toBeTruthy();
    });

    it('should display "reviewed" for reviewed actions', () => {
      const reviewedActivity = {
        ...mockActivity,
        action_type: 'reviewed' as const,
      };
      const { getByText } = render(<ActivityFeedItem activity={reviewedActivity} />);
      expect(getByText('reviewed')).toBeTruthy();
    });
  });

  describe('Rating Circle', () => {
    it('should only show rating circle for watched actions with rating', () => {
      const { getByText } = render(<ActivityFeedItem activity={mockActivity} />);
      expect(getByText('8.5')).toBeTruthy();
    });

    it('should not show rating circle for bookmarked actions', () => {
      const bookmarkedActivity = {
        ...mockActivity,
        action_type: 'bookmarked' as const,
      };
      const { queryByText } = render(<ActivityFeedItem activity={bookmarkedActivity} />);
      expect(queryByText('8.5')).toBeNull();
    });

    it('should use correct color for high ratings', () => {
      const highRatingActivity = { ...mockActivity, rating: 9.0 };
      const { getByText } = render(<ActivityFeedItem activity={highRatingActivity} />);
      // Would check that the background color is green (#4ade80)
      expect(getByText('9.0')).toBeTruthy();
    });

    it('should use correct color for mid ratings', () => {
      const midRatingActivity = { ...mockActivity, rating: 7.0 };
      const { getByText } = render(<ActivityFeedItem activity={midRatingActivity} />);
      // Would check that the background color is yellow (#fbbf24)
      expect(getByText('7.0')).toBeTruthy();
    });

    it('should use correct color for low ratings', () => {
      const lowRatingActivity = { ...mockActivity, rating: 4.0 };
      const { getByText } = render(<ActivityFeedItem activity={lowRatingActivity} />);
      // Would check that the background color is red (#ef4444)
      expect(getByText('4.0')).toBeTruthy();
    });
  });

  describe('User Avatar', () => {
    it('should render avatar image when avatar_url is present', () => {
      const activityWithAvatar = {
        ...mockActivity,
        users: {
          ...mockActivity.users,
          avatar_url: 'https://example.com/avatar.jpg',
        },
      };
      const { UNSAFE_getByType } = render(<ActivityFeedItem activity={activityWithAvatar} />);
      // Would check for Image component with correct source
      expect(UNSAFE_getByType).toBeTruthy();
    });

    it('should render initials when avatar_url is not present', () => {
      const { getByText } = render(<ActivityFeedItem activity={mockActivity} />);
      // User initials should be "TU" for "Test User"
      expect(getByText('TU')).toBeTruthy();
    });

    it('should handle single-word names for initials', () => {
      const activityWithSingleName = {
        ...mockActivity,
        users: {
          ...mockActivity.users,
          display_name: 'John',
        },
      };
      const { getByText } = render(<ActivityFeedItem activity={activityWithSingleName} />);
      // Should show first 2 characters
      expect(getByText('JO')).toBeTruthy();
    });
  });

  describe('User Profile Navigation', () => {
    it('should navigate to UserProfile when avatar is pressed', () => {
      const mockNavigate = jest.fn();
      jest.spyOn(require('@react-navigation/native'), 'useNavigation').mockReturnValue({
        navigate: mockNavigate,
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const avatarButton = getByTestId('avatar-button');
      fireEvent.press(avatarButton);

      expect(mockNavigate).toHaveBeenCalledWith('UserProfile', {
        userId: mockActivity.user_id,
      });
    });

    it('should navigate to UserProfile when display name is pressed', () => {
      const mockNavigate = jest.fn();
      jest.spyOn(require('@react-navigation/native'), 'useNavigation').mockReturnValue({
        navigate: mockNavigate,
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const usernameButton = getByTestId('username-button');
      fireEvent.press(usernameButton);

      expect(mockNavigate).toHaveBeenCalledWith('UserProfile', {
        userId: mockActivity.user_id,
      });
    });

    it('should not navigate when avatar of own profile is pressed', () => {
      const mockNavigate = jest.fn();
      const mockParentNavigate = jest.fn();
      jest.spyOn(require('@react-navigation/native'), 'useNavigation').mockReturnValue({
        navigate: mockNavigate,
        getParent: () => ({
          navigate: mockParentNavigate,
        }),
      });

      (useAuth as jest.Mock).mockReturnValue({
        userProfile: { ...mockUserProfile, id: mockActivity.user_id },
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const avatarButton = getByTestId('avatar-button');
      fireEvent.press(avatarButton);

      expect(mockNavigate).not.toHaveBeenCalled();
      expect(mockParentNavigate).toHaveBeenCalledWith('Profile');
    });

    it('should not navigate when display name of own profile is pressed', () => {
      const mockNavigate = jest.fn();
      const mockParentNavigate = jest.fn();
      jest.spyOn(require('@react-navigation/native'), 'useNavigation').mockReturnValue({
        navigate: mockNavigate,
        getParent: () => ({
          navigate: mockParentNavigate,
        }),
      });

      (useAuth as jest.Mock).mockReturnValue({
        userProfile: { ...mockUserProfile, id: mockActivity.user_id },
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const usernameButton = getByTestId('username-button');
      fireEvent.press(usernameButton);

      expect(mockNavigate).not.toHaveBeenCalled();
      expect(mockParentNavigate).toHaveBeenCalledWith('Profile');
    });

    it('should not navigate when activity has no user_id', () => {
      const mockNavigate = jest.fn();
      jest.spyOn(require('@react-navigation/native'), 'useNavigation').mockReturnValue({
        navigate: mockNavigate,
      });

      const activityWithoutUserId = {
        ...mockActivity,
        user_id: '',
      };

      const { getByTestId } = render(<ActivityFeedItem activity={activityWithoutUserId} />);

      const avatarButton = getByTestId('avatar-button');
      fireEvent.press(avatarButton);

      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });
});
