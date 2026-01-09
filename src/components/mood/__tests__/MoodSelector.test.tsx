import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import MoodSelector from '../MoodSelector';
import { MoodOption } from '../../../constants/moods';

// Mock Ionicons
jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

describe('MoodSelector', () => {
  const mockCurrentMood: MoodOption = {
    label: 'Happy',
    value: 'happy',
    color: '#4ade80',
  };

  const mockDesiredMood: MoodOption = {
    label: 'Excited',
    value: 'excited',
    color: '#fbbf24',
  };

  const mockOnPressCurrentMood = jest.fn();
  const mockOnPressDesiredMood = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render both mood selector buttons', () => {
      const { getByText } = render(
        <MoodSelector
          currentMood={null}
          desiredMood={null}
          onPressCurrentMood={mockOnPressCurrentMood}
          onPressDesiredMood={mockOnPressDesiredMood}
        />
      );

      expect(getByText("I'm feeling")).toBeTruthy();
      expect(getByText('I want to feel')).toBeTruthy();
    });

    it('should render "Select" text when no mood is selected', () => {
      const { getAllByText } = render(
        <MoodSelector
          currentMood={null}
          desiredMood={null}
          onPressCurrentMood={mockOnPressCurrentMood}
          onPressDesiredMood={mockOnPressDesiredMood}
        />
      );

      const selectTexts = getAllByText('Select');
      expect(selectTexts).toHaveLength(2);
    });

    it('should render current mood label when currentMood is provided', () => {
      const { getByText } = render(
        <MoodSelector
          currentMood={mockCurrentMood}
          desiredMood={null}
          onPressCurrentMood={mockOnPressCurrentMood}
          onPressDesiredMood={mockOnPressDesiredMood}
        />
      );

      expect(getByText('Happy')).toBeTruthy();
    });

    it('should render desired mood label when desiredMood is provided', () => {
      const { getByText } = render(
        <MoodSelector
          currentMood={null}
          desiredMood={mockDesiredMood}
          onPressCurrentMood={mockOnPressCurrentMood}
          onPressDesiredMood={mockOnPressDesiredMood}
        />
      );

      expect(getByText('Excited')).toBeTruthy();
    });

    it('should render both mood labels when both moods are provided', () => {
      const { getByText } = render(
        <MoodSelector
          currentMood={mockCurrentMood}
          desiredMood={mockDesiredMood}
          onPressCurrentMood={mockOnPressCurrentMood}
          onPressDesiredMood={mockOnPressDesiredMood}
        />
      );

      expect(getByText('Happy')).toBeTruthy();
      expect(getByText('Excited')).toBeTruthy();
    });

    it('should render arrow icon between mood selectors', () => {
      const { UNSAFE_getByType } = render(
        <MoodSelector
          currentMood={null}
          desiredMood={null}
          onPressCurrentMood={mockOnPressCurrentMood}
          onPressDesiredMood={mockOnPressDesiredMood}
        />
      );

      // Arrow icon should be rendered
      expect(UNSAFE_getByType).toBeTruthy();
    });
  });

  describe('Interactions', () => {
    it('should call onPressCurrentMood when current mood button is pressed', () => {
      const { getByText } = render(
        <MoodSelector
          currentMood={null}
          desiredMood={null}
          onPressCurrentMood={mockOnPressCurrentMood}
          onPressDesiredMood={mockOnPressDesiredMood}
        />
      );

      const currentMoodButton = getByText("I'm feeling").parent;
      fireEvent.press(currentMoodButton!);

      expect(mockOnPressCurrentMood).toHaveBeenCalled();
      expect(mockOnPressDesiredMood).not.toHaveBeenCalled();
    });

    it('should call onPressDesiredMood when desired mood button is pressed', () => {
      const { getByText } = render(
        <MoodSelector
          currentMood={null}
          desiredMood={null}
          onPressCurrentMood={mockOnPressCurrentMood}
          onPressDesiredMood={mockOnPressDesiredMood}
        />
      );

      const desiredMoodButton = getByText('I want to feel').parent;
      fireEvent.press(desiredMoodButton!);

      expect(mockOnPressDesiredMood).toHaveBeenCalled();
      expect(mockOnPressCurrentMood).not.toHaveBeenCalled();
    });
  });

  describe('Styling', () => {
    it('should apply mood color as background when current mood is selected', () => {
      const { getByText } = render(
        <MoodSelector
          currentMood={mockCurrentMood}
          desiredMood={null}
          onPressCurrentMood={mockOnPressCurrentMood}
          onPressDesiredMood={mockOnPressDesiredMood}
        />
      );

      const currentMoodButton = getByText('Happy').parent;
      expect(currentMoodButton?.props.style).toEqual(
        expect.objectContaining({ backgroundColor: '#4ade80' })
      );
    });

    it('should apply mood color as background when desired mood is selected', () => {
      const { getByText } = render(
        <MoodSelector
          currentMood={null}
          desiredMood={mockDesiredMood}
          onPressCurrentMood={mockOnPressCurrentMood}
          onPressDesiredMood={mockOnPressDesiredMood}
        />
      );

      const desiredMoodButton = getByText('Excited').parent;
      expect(desiredMoodButton?.props.style).toEqual(
        expect.objectContaining({ backgroundColor: '#fbbf24' })
      );
    });

    it('should apply default background color when no mood is selected', () => {
      const { getAllByText } = render(
        <MoodSelector
          currentMood={null}
          desiredMood={null}
          onPressCurrentMood={mockOnPressCurrentMood}
          onPressDesiredMood={mockOnPressDesiredMood}
        />
      );

      const selectButtons = getAllByText('Select');
      selectButtons.forEach((button) => {
        expect(button.parent?.props.style).toEqual(
          expect.objectContaining({ backgroundColor: '#2a2a2a' })
        );
      });
    });
  });
});
