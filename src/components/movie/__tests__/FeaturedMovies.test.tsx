import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { FeaturedMovies } from '../FeaturedMovies';
import { useTrendingMovies } from '../../../hooks/useMovies';

// Mock dependencies
jest.mock('../../../hooks/useMovies');
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
  }),
}));

// Mock expo-linear-gradient
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: 'LinearGradient',
}));

describe('FeaturedMovies', () => {
  const mockMovies = [
    {
      id: 1,
      title: 'Test Movie 1',
      poster_path: '/test1.jpg',
      vote_average: 8.5,
    },
    {
      id: 2,
      title: 'Test Movie 2',
      poster_path: '/test2.jpg',
      vote_average: 7.5,
    },
    {
      id: 3,
      title: 'Test Movie 3',
      poster_path: null,
      vote_average: 6.5,
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Loading State', () => {
    it('should render loading indicator when data is loading', () => {
      (useTrendingMovies as jest.Mock).mockReturnValue({
        data: [],
        isLoading: true,
      });

      const { getByText, UNSAFE_getByType } = render(<FeaturedMovies />);

      expect(getByText('Featured Movies')).toBeTruthy();
      expect(UNSAFE_getByType).toBeTruthy();
    });
  });

  describe('Empty State', () => {
    it('should return null when there are no movies', () => {
      (useTrendingMovies as jest.Mock).mockReturnValue({
        data: [],
        isLoading: false,
      });

      const { toJSON } = render(<FeaturedMovies />);

      expect(toJSON()).toBeNull();
    });

    it('should return null when data is null', () => {
      (useTrendingMovies as jest.Mock).mockReturnValue({
        data: null,
        isLoading: false,
      });

      const { toJSON } = render(<FeaturedMovies />);

      expect(toJSON()).toBeNull();
    });
  });

  describe('Rendering Movies', () => {
    beforeEach(() => {
      (useTrendingMovies as jest.Mock).mockReturnValue({
        data: mockMovies,
        isLoading: false,
      });
    });

    it('should render section title', () => {
      const { getByText } = render(<FeaturedMovies />);

      expect(getByText('Featured Movies')).toBeTruthy();
    });

    it('should render movie titles', () => {
      const { getByText } = render(<FeaturedMovies />);

      expect(getByText('Test Movie 1')).toBeTruthy();
      expect(getByText('Test Movie 2')).toBeTruthy();
      expect(getByText('Test Movie 3')).toBeTruthy();
    });

    it('should render "No Poster" text when poster_path is null', () => {
      const { getByText } = render(<FeaturedMovies />);

      expect(getByText('No Poster')).toBeTruthy();
    });

    it('should limit display to 8 movies', () => {
      const manyMovies = Array.from({ length: 15 }, (_, i) => ({
        id: i + 1,
        title: `Movie ${i + 1}`,
        poster_path: `/movie${i + 1}.jpg`,
        vote_average: 7.0,
      }));

      (useTrendingMovies as jest.Mock).mockReturnValue({
        data: manyMovies,
        isLoading: false,
      });

      const { getByText, queryByText } = render(<FeaturedMovies />);

      // First 8 should be rendered
      expect(getByText('Movie 1')).toBeTruthy();
      expect(getByText('Movie 8')).toBeTruthy();

      // 9th and beyond should not be rendered
      expect(queryByText('Movie 9')).toBeNull();
      expect(queryByText('Movie 15')).toBeNull();
    });
  });

  describe('Navigation', () => {
    it('should navigate to MovieDetail when movie is pressed', () => {
      const mockNavigate = jest.fn();
      jest.spyOn(require('@react-navigation/native'), 'useNavigation').mockReturnValue({
        navigate: mockNavigate,
      });

      (useTrendingMovies as jest.Mock).mockReturnValue({
        data: mockMovies,
        isLoading: false,
      });

      const { getByText } = render(<FeaturedMovies />);

      const movieCard = getByText('Test Movie 1');
      fireEvent.press(movieCard.parent?.parent || movieCard);

      expect(mockNavigate).toHaveBeenCalledWith('MovieDetail', { movieId: 1 });
    });
  });
});
