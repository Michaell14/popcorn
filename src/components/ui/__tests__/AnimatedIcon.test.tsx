import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import {
  AnimatedIcon,
  AnimatedHeart,
  AnimatedBookmark,
  AnimatedCheck,
} from '../AnimatedIcon';

describe('AnimatedIcon Components', () => {
  describe('AnimatedIcon', () => {
    it('should render with default props', () => {
      const { getByTestId } = render(
        <AnimatedIcon name="heart-outline" testID="animated-icon" />
      );

      expect(getByTestId('animated-icon')).toBeTruthy();
    });

    it('should use inactive icon name when not active', () => {
      const { UNSAFE_getByType } = render(
        <AnimatedIcon
          name="heart-outline"
          activeName="heart"
          active={false}
        />
      );

      // The Ionicons component should receive the inactive name
      const icon = UNSAFE_getByType('Ionicons' as any);
      expect(icon.props.name).toBe('heart-outline');
    });

    it('should use active icon name when active', () => {
      const { UNSAFE_getByType } = render(
        <AnimatedIcon
          name="heart-outline"
          activeName="heart"
          active={true}
        />
      );

      const icon = UNSAFE_getByType('Ionicons' as any);
      expect(icon.props.name).toBe('heart');
    });

    it('should apply default color when not active', () => {
      const { UNSAFE_getByType } = render(
        <AnimatedIcon
          name="heart-outline"
          color="#ffffff"
          activeColor="#ef4444"
          active={false}
        />
      );

      const icon = UNSAFE_getByType('Ionicons' as any);
      expect(icon.props.color).toBe('#ffffff');
    });

    it('should apply active color when active', () => {
      const { UNSAFE_getByType } = render(
        <AnimatedIcon
          name="heart-outline"
          color="#ffffff"
          activeColor="#ef4444"
          active={true}
        />
      );

      const icon = UNSAFE_getByType('Ionicons' as any);
      expect(icon.props.color).toBe('#ef4444');
    });

    it('should call onPress when tapped', () => {
      const onPressMock = jest.fn();
      const { getByTestId } = render(
        <AnimatedIcon
          name="heart-outline"
          onPress={onPressMock}
          testID="animated-icon"
        />
      );

      fireEvent.press(getByTestId('animated-icon'));
      expect(onPressMock).toHaveBeenCalledTimes(1);
    });

    it('should not call onPress when disabled', () => {
      const onPressMock = jest.fn();
      const { getByTestId } = render(
        <AnimatedIcon
          name="heart-outline"
          onPress={onPressMock}
          disabled={true}
          testID="animated-icon"
        />
      );

      fireEvent.press(getByTestId('animated-icon'));
      expect(onPressMock).not.toHaveBeenCalled();
    });

    it('should apply custom size', () => {
      const { UNSAFE_getByType } = render(
        <AnimatedIcon name="heart-outline" size={32} />
      );

      const icon = UNSAFE_getByType('Ionicons' as any);
      expect(icon.props.size).toBe(32);
    });
  });

  describe('AnimatedHeart', () => {
    it('should render heart-outline when not active', () => {
      const { UNSAFE_getByType } = render(
        <AnimatedHeart active={false} onPress={jest.fn()} />
      );

      const icon = UNSAFE_getByType('Ionicons' as any);
      expect(icon.props.name).toBe('heart-outline');
      expect(icon.props.color).toBe('#ffffff');
    });

    it('should render filled heart when active', () => {
      const { UNSAFE_getByType } = render(
        <AnimatedHeart active={true} onPress={jest.fn()} />
      );

      const icon = UNSAFE_getByType('Ionicons' as any);
      expect(icon.props.name).toBe('heart');
      expect(icon.props.color).toBe('#ef4444');
    });

    it('should call onPress handler', () => {
      const onPressMock = jest.fn();
      const { getByTestId } = render(
        <AnimatedHeart active={false} onPress={onPressMock} />
      );

      const icon = getByTestId('animated-heart');
      fireEvent.press(icon);
      expect(onPressMock).toHaveBeenCalledTimes(1);
    });

    it('should respect disabled prop', () => {
      const onPressMock = jest.fn();
      const { getByTestId } = render(
        <AnimatedHeart active={false} onPress={onPressMock} disabled={true} />
      );

      const icon = getByTestId('animated-heart');
      fireEvent.press(icon);
      expect(onPressMock).not.toHaveBeenCalled();
    });
  });

  describe('AnimatedBookmark', () => {
    it('should render bookmark-outline when not active', () => {
      const { UNSAFE_getByType } = render(
        <AnimatedBookmark active={false} onPress={jest.fn()} />
      );

      const icon = UNSAFE_getByType('Ionicons' as any);
      expect(icon.props.name).toBe('bookmark-outline');
      expect(icon.props.color).toBe('#ffffff');
    });

    it('should render filled bookmark when active', () => {
      const { UNSAFE_getByType } = render(
        <AnimatedBookmark active={true} onPress={jest.fn()} />
      );

      const icon = UNSAFE_getByType('Ionicons' as any);
      expect(icon.props.name).toBe('bookmark');
      expect(icon.props.color).toBe('#4ade80');
    });

    it('should call onPress handler', () => {
      const onPressMock = jest.fn();
      const { getByTestId } = render(
        <AnimatedBookmark active={false} onPress={onPressMock} />
      );

      const icon = getByTestId('animated-bookmark');
      fireEvent.press(icon);
      expect(onPressMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('AnimatedCheck', () => {
    it('should render checkmark-circle-outline when not active', () => {
      const { UNSAFE_getByType } = render(
        <AnimatedCheck active={false} onPress={jest.fn()} />
      );

      const icon = UNSAFE_getByType('Ionicons' as any);
      expect(icon.props.name).toBe('checkmark-circle-outline');
      expect(icon.props.color).toBe('#ffffff');
    });

    it('should render filled checkmark-circle when active', () => {
      const { UNSAFE_getByType } = render(
        <AnimatedCheck active={true} onPress={jest.fn()} />
      );

      const icon = UNSAFE_getByType('Ionicons' as any);
      expect(icon.props.name).toBe('checkmark-circle');
      expect(icon.props.color).toBe('#4ade80');
    });

    it('should call onPress handler', () => {
      const onPressMock = jest.fn();
      const { getByTestId } = render(
        <AnimatedCheck active={false} onPress={onPressMock} />
      );

      const icon = getByTestId('animated-check');
      fireEvent.press(icon);
      expect(onPressMock).toHaveBeenCalledTimes(1);
    });
  });
});
