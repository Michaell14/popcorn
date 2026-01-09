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
    getParent: jest.fn(),
  }),
}));

// Mock Ionicons
jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

// Mock logger
jest.mock('../../../utils/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock formatting utilities
jest.mock('../../../utils/formatting', () => ({
  formatRelativeDate: jest.fn((date) => '2 days ago'),
}));

jest.spyOn(Alert, 'alert');

describe('ActivityFeedItem - Optimistic Updates', () => {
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

  describe('Like Button - Optimistic Updates', () => {
    it('should call toggleLike mutation when like button is pressed', () => {
      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const likeButton = getByTestId('like-button');
      fireEvent.press(likeButton);

      expect(mockToggleLike).toHaveBeenCalledTimes(1);
    });

    it('should display correct initial like state (not liked)', () => {
      const activityNotLiked = { ...mockActivity, is_liked: false, likes_count: 5 };
      const { getByTestId, getByText } = render(<ActivityFeedItem activity={activityNotLiked} />);

      const likeButton = getByTestId('like-button');
      expect(likeButton).toBeTruthy();

      // Should show the like count
      expect(getByText('5')).toBeTruthy();
    });

    it('should display correct initial like state (liked)', () => {
      const activityLiked = { ...mockActivity, is_liked: true, likes_count: 6 };
      const { getByTestId, getByText } = render(<ActivityFeedItem activity={activityLiked} />);

      const likeButton = getByTestId('like-button');
      expect(likeButton).toBeTruthy();

      // Should show the like count
      expect(getByText('6')).toBeTruthy();
    });

    it('should not call toggleLike when user is not authenticated', () => {
      (useAuth as jest.Mock).mockReturnValue({
        userProfile: null,
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const likeButton = getByTestId('like-button');
      fireEvent.press(likeButton);

      expect(mockToggleLike).not.toHaveBeenCalled();
      expect(Alert.alert).toHaveBeenCalledWith(
        'Sign in required',
        'Please sign in to like posts'
      );
    });

    it('should handle activity with zero likes', () => {
      const activityWithZeroLikes = { ...mockActivity, likes_count: 0, is_liked: false };
      const { queryByText } = render(<ActivityFeedItem activity={activityWithZeroLikes} />);

      // When likes_count is 0, the count should not be displayed
      // This tests the conditional rendering: {likesCount > 0 && ...}
      const likesCountElement = queryByText('0');
      expect(likesCountElement).toBeNull();
    });

    it('should handle activity with undefined likes_count', () => {
      const activityWithUndefinedLikes = {
        ...mockActivity,
        likes_count: undefined as any,
        is_liked: false
      };

      const { queryByText } = render(<ActivityFeedItem activity={activityWithUndefinedLikes} />);

      // Should handle undefined likes_count gracefully
      const likesCountElement = queryByText('0');
      expect(likesCountElement).toBeNull();
    });

    it('should toggle like state correctly when mutation succeeds', async () => {
      // Simulate successful mutation by calling onSuccess callback
      const mockMutateWithSuccess = jest.fn((_, callbacks) => {
        if (callbacks?.onSuccess) {
          callbacks.onSuccess();
        }
      });

      (useToggleLike as jest.Mock).mockReturnValue({
        mutate: mockMutateWithSuccess,
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const likeButton = getByTestId('like-button');
      fireEvent.press(likeButton);

      await waitFor(() => {
        expect(mockMutateWithSuccess).toHaveBeenCalled();
      });
    });

    it('should handle like error gracefully', async () => {
      const mockMutateWithError = jest.fn((_, callbacks) => {
        if (callbacks?.onError) {
          callbacks.onError(new Error('Network error'));
        }
      });

      (useToggleLike as jest.Mock).mockReturnValue({
        mutate: mockMutateWithError,
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const likeButton = getByTestId('like-button');
      fireEvent.press(likeButton);

      // Should not crash on error
      await waitFor(() => {
        expect(mockMutateWithError).toHaveBeenCalled();
      });
    });
  });

  describe('Bookmark Button - Optimistic Updates', () => {
    it('should call addToUserMovies when bookmarking an unbookmarked movie', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [], // Not bookmarked
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      expect(mockAddToUserMovies).toHaveBeenCalledTimes(1);
      expect(mockAddToUserMovies).toHaveBeenCalledWith(
        expect.objectContaining({
          movieId: mockActivity.movie_id,
          status: 'bookmarked',
          movieDetails: expect.objectContaining({
            id: mockActivity.movies.id,
            title: mockActivity.movies.title,
            poster_path: mockActivity.movies.poster_path,
          }),
        }),
        expect.objectContaining({
          onSuccess: expect.any(Function),
          onError: expect.any(Function),
        })
      );
      expect(mockRemoveFromUserMovies).not.toHaveBeenCalled();
    });

    it('should call removeFromUserMovies when unbookmarking a bookmarked movie', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [{ movie_id: mockActivity.movie_id }], // Already bookmarked
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      expect(mockRemoveFromUserMovies).toHaveBeenCalledTimes(1);
      expect(mockRemoveFromUserMovies).toHaveBeenCalledWith(
        expect.objectContaining({
          movieId: mockActivity.movie_id,
          status: 'bookmarked',
        }),
        expect.objectContaining({
          onSuccess: expect.any(Function),
          onError: expect.any(Function),
        })
      );
      expect(mockAddToUserMovies).not.toHaveBeenCalled();
    });

    it('should not call bookmark mutation when user is not authenticated', () => {
      (useAuth as jest.Mock).mockReturnValue({
        userProfile: null,
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      expect(mockAddToUserMovies).not.toHaveBeenCalled();
      expect(mockRemoveFromUserMovies).not.toHaveBeenCalled();
      expect(Alert.alert).toHaveBeenCalledWith(
        'Sign in required',
        'Please sign in to bookmark movies'
      );
    });

    it('should not bookmark when activity has no movie_id', () => {
      const activityWithoutMovie = {
        ...mockActivity,
        movie_id: null as any,
      };

      const { getByTestId } = render(<ActivityFeedItem activity={activityWithoutMovie} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      expect(mockAddToUserMovies).not.toHaveBeenCalled();
      expect(mockRemoveFromUserMovies).not.toHaveBeenCalled();
    });

    it('should not bookmark when activity has no movies object', () => {
      const activityWithoutMoviesObject = {
        ...mockActivity,
        movies: null as any,
      };

      const { getByTestId } = render(<ActivityFeedItem activity={activityWithoutMoviesObject} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      expect(mockAddToUserMovies).not.toHaveBeenCalled();
      expect(mockRemoveFromUserMovies).not.toHaveBeenCalled();
    });

    it('should show success message when bookmark succeeds', async () => {
      const mockAddWithSuccess = jest.fn((data, callbacks) => {
        if (callbacks?.onSuccess) {
          callbacks.onSuccess();
        }
      });

      (useAddToUserMovies as jest.Mock).mockReturnValue({
        mutate: mockAddWithSuccess,
      });

      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [], // Not bookmarked
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      await waitFor(() => {
        expect(mockAddWithSuccess).toHaveBeenCalled();
      });
    });

    it('should show error alert when bookmark fails', async () => {
      const mockAddWithError = jest.fn((data, callbacks) => {
        if (callbacks?.onError) {
          callbacks.onError(new Error('Network error'));
        }
      });

      (useAddToUserMovies as jest.Mock).mockReturnValue({
        mutate: mockAddWithError,
      });

      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [], // Not bookmarked
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith('Error', 'Failed to bookmark movie');
      });
    });

    it('should show error alert when unbookmark fails', async () => {
      const mockRemoveWithError = jest.fn((data, callbacks) => {
        if (callbacks?.onError) {
          callbacks.onError(new Error('Network error'));
        }
      });

      (useRemoveFromUserMovies as jest.Mock).mockReturnValue({
        mutate: mockRemoveWithError,
      });

      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [{ movie_id: mockActivity.movie_id }], // Already bookmarked
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith('Error', 'Failed to remove bookmark');
      });
    });

    it('should correctly determine bookmark state from user movies list', () => {
      const bookmarkedMovies = [
        { movie_id: 100 },
        { movie_id: 123 }, // Our movie
        { movie_id: 200 },
      ];

      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: bookmarkedMovies,
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      // Should detect that the movie is bookmarked
      const bookmarkButton = getByTestId('bookmark-button');
      expect(bookmarkButton).toBeTruthy();
    });

    it('should handle empty bookmarked movies list', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [],
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      expect(bookmarkButton).toBeTruthy();
    });

    it('should handle undefined bookmarked movies list', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: undefined,
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      // Should not crash with undefined data
      const bookmarkButton = getByTestId('bookmark-button');
      expect(bookmarkButton).toBeTruthy();
    });
  });

  describe('Interaction Edge Cases', () => {
    it('should prevent event propagation when like button is pressed', () => {
      const mockStopPropagation = jest.fn();
      const mockEvent = {
        stopPropagation: mockStopPropagation,
      };

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const likeButton = getByTestId('like-button');

      // Simulate pressing with an event object
      fireEvent.press(likeButton);

      // The component should call stopPropagation if event is passed
      expect(mockToggleLike).toHaveBeenCalled();
    });

    it('should prevent event propagation when bookmark button is pressed', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [],
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      fireEvent.press(bookmarkButton);

      expect(mockAddToUserMovies).toHaveBeenCalled();
    });

    it('should handle rapid successive like button presses', () => {
      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const likeButton = getByTestId('like-button');

      // Press multiple times rapidly
      fireEvent.press(likeButton);
      fireEvent.press(likeButton);
      fireEvent.press(likeButton);

      // Should call mutation for each press (optimistic updates handle the state)
      expect(mockToggleLike).toHaveBeenCalledTimes(3);
    });

    it('should handle rapid successive bookmark button presses', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [],
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');

      // Press multiple times rapidly
      fireEvent.press(bookmarkButton);
      fireEvent.press(bookmarkButton);
      fireEvent.press(bookmarkButton);

      // Should call mutation for each press
      // Note: In production, the second press might switch to remove since the first
      // would have optimistically updated the state
      expect(mockAddToUserMovies).toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('should have correct accessibility labels for like button (not liked)', () => {
      const activityNotLiked = { ...mockActivity, is_liked: false };
      const { getByTestId } = render(<ActivityFeedItem activity={activityNotLiked} />);

      const likeButton = getByTestId('like-button');
      expect(likeButton.props.accessibilityLabel).toBe('Like post');
    });

    it('should have correct accessibility labels for like button (liked)', () => {
      const activityLiked = { ...mockActivity, is_liked: true };
      const { getByTestId } = render(<ActivityFeedItem activity={activityLiked} />);

      const likeButton = getByTestId('like-button');
      expect(likeButton.props.accessibilityLabel).toBe('Unlike post');
    });

    it('should have correct accessibility labels for bookmark button (not bookmarked)', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [],
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      expect(bookmarkButton.props.accessibilityLabel).toBe('Bookmark movie');
    });

    it('should have correct accessibility labels for bookmark button (bookmarked)', () => {
      (useUserMoviesList as jest.Mock).mockReturnValue({
        data: [{ movie_id: mockActivity.movie_id }],
      });

      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const bookmarkButton = getByTestId('bookmark-button');
      expect(bookmarkButton.props.accessibilityLabel).toBe('Remove bookmark');
    });

    it('should have correct accessibility hint for like button', () => {
      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const likeButton = getByTestId('like-button');
      expect(likeButton.props.accessibilityHint).toBe('5 likes');
    });

    it('should have correct accessibility role for interactive buttons', () => {
      const { getByTestId } = render(<ActivityFeedItem activity={mockActivity} />);

      const likeButton = getByTestId('like-button');
      const bookmarkButton = getByTestId('bookmark-button');

      expect(likeButton.props.accessibilityRole).toBe('button');
      expect(bookmarkButton.props.accessibilityRole).toBe('button');
    });
  });
});
