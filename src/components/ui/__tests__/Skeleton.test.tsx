import React from 'react';
import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import {
  Skeleton,
  MovieCardSkeleton,
  MovieDetailSkeleton,
  ActivityFeedSkeleton,
  ActivityFeedSkeletonList,
  MovieCardSkeletonList,
} from '../Skeleton';

describe('Skeleton Components', () => {
  describe('Skeleton', () => {
    it('should render with default props', () => {
      const { getByTestId } = render(
        <Skeleton testID="skeleton" />
      );

      const skeleton = getByTestId('skeleton');
      expect(skeleton).toBeTruthy();
    });

    it('should apply custom width and height', () => {
      const { getByTestId } = render(
        <Skeleton testID="skeleton" width={200} height={100} />
      );

      const skeleton = getByTestId('skeleton');
      const flattenedStyle = StyleSheet.flatten(skeleton.props.style);
      expect(flattenedStyle).toEqual(
        expect.objectContaining({
          width: 200,
          height: 100,
        })
      );
    });

    it('should apply custom border radius', () => {
      const { getByTestId } = render(
        <Skeleton testID="skeleton" borderRadius={16} />
      );

      const skeleton = getByTestId('skeleton');
      const flattenedStyle = StyleSheet.flatten(skeleton.props.style);
      expect(flattenedStyle).toEqual(
        expect.objectContaining({
          borderRadius: 16,
        })
      );
    });

    it('should use dark theme colors', () => {
      const { getByTestId } = render(
        <Skeleton testID="skeleton" />
      );

      const skeleton = getByTestId('skeleton');
      const flattenedStyle = StyleSheet.flatten(skeleton.props.style);
      expect(flattenedStyle).toEqual(
        expect.objectContaining({
          backgroundColor: '#2a2a2a',
        })
      );
    });

    it('should accept percentage width', () => {
      const { getByTestId } = render(
        <Skeleton testID="skeleton" width="50%" />
      );

      const skeleton = getByTestId('skeleton');
      const flattenedStyle = StyleSheet.flatten(skeleton.props.style);
      expect(flattenedStyle).toEqual(
        expect.objectContaining({
          width: '50%',
        })
      );
    });
  });

  describe('MovieCardSkeleton', () => {
    it('should render movie card skeleton structure', () => {
      const { UNSAFE_getAllByType } = render(<MovieCardSkeleton />);

      // Should have multiple Skeleton components (poster + title + metadata)
      const skeletons = UNSAFE_getAllByType(Skeleton);
      expect(skeletons.length).toBeGreaterThanOrEqual(3);
    });

    it('should match snapshot', () => {
      const { toJSON } = render(<MovieCardSkeleton />);
      expect(toJSON()).toMatchSnapshot();
    });
  });

  describe('MovieDetailSkeleton', () => {
    it('should render movie detail skeleton structure', () => {
      const { UNSAFE_getAllByType } = render(<MovieDetailSkeleton />);

      // Should have many Skeleton components (backdrop, title, ratings, cast, etc.)
      const skeletons = UNSAFE_getAllByType(Skeleton);
      expect(skeletons.length).toBeGreaterThan(10);
    });

    it('should match snapshot', () => {
      const { toJSON } = render(<MovieDetailSkeleton />);
      expect(toJSON()).toMatchSnapshot();
    });
  });

  describe('ActivityFeedSkeleton', () => {
    it('should render activity feed skeleton structure', () => {
      const { UNSAFE_getAllByType } = render(<ActivityFeedSkeleton />);

      // Should have multiple Skeleton components (avatar, text lines, movie poster, etc.)
      const skeletons = UNSAFE_getAllByType(Skeleton);
      expect(skeletons.length).toBeGreaterThanOrEqual(5);
    });

    it('should have avatar skeleton', () => {
      const { UNSAFE_getAllByType } = render(<ActivityFeedSkeleton />);

      const skeletons = UNSAFE_getAllByType(Skeleton);
      // First skeleton should be the avatar (48x48, borderRadius 24)
      const avatarSkeleton = skeletons[0];
      expect(avatarSkeleton.props.width).toBe(48);
      expect(avatarSkeleton.props.height).toBe(48);
      expect(avatarSkeleton.props.borderRadius).toBe(24);
    });

    it('should match snapshot', () => {
      const { toJSON } = render(<ActivityFeedSkeleton />);
      expect(toJSON()).toMatchSnapshot();
    });
  });

  describe('ActivityFeedSkeletonList', () => {
    it('should render default count of skeletons', () => {
      const { UNSAFE_getAllByType } = render(<ActivityFeedSkeletonList />);

      // Default count is 3
      const feedSkeletons = UNSAFE_getAllByType(ActivityFeedSkeleton);
      expect(feedSkeletons.length).toBe(3);
    });

    it('should render custom count of skeletons', () => {
      const { UNSAFE_getAllByType } = render(<ActivityFeedSkeletonList count={5} />);

      const feedSkeletons = UNSAFE_getAllByType(ActivityFeedSkeleton);
      expect(feedSkeletons.length).toBe(5);
    });

    it('should render single skeleton when count is 1', () => {
      const { UNSAFE_getAllByType } = render(<ActivityFeedSkeletonList count={1} />);

      const feedSkeletons = UNSAFE_getAllByType(ActivityFeedSkeleton);
      expect(feedSkeletons.length).toBe(1);
    });
  });

  describe('MovieCardSkeletonList', () => {
    it('should render default count of skeletons', () => {
      const { UNSAFE_getAllByType } = render(<MovieCardSkeletonList />);

      // Default count is 5
      const cardSkeletons = UNSAFE_getAllByType(MovieCardSkeleton);
      expect(cardSkeletons.length).toBe(5);
    });

    it('should render custom count of skeletons', () => {
      const { UNSAFE_getAllByType } = render(<MovieCardSkeletonList count={3} />);

      const cardSkeletons = UNSAFE_getAllByType(MovieCardSkeleton);
      expect(cardSkeletons.length).toBe(3);
    });
  });
});
