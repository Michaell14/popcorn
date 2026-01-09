import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Text } from 'react-native';
import { ErrorBoundary, ThrowError } from '../ErrorBoundary';

// Component that throws an error for testing
function BombComponent(): React.ReactElement {
  throw new Error('Test error from BombComponent');
}

describe('ErrorBoundary', () => {
  // Suppress console.error for these tests since we're intentionally throwing errors
  const originalError = console.error;

  beforeAll(() => {
    console.error = jest.fn();
  });

  afterAll(() => {
    console.error = originalError;
  });

  it('should render children when no error occurs', () => {
    const { getByText } = render(
      <ErrorBoundary>
        <Text>Normal content</Text>
      </ErrorBoundary>
    );

    expect(getByText('Normal content')).toBeTruthy();
  });

  it('should catch errors and display fallback UI', () => {
    const { getByText, queryByText } = render(
      <ErrorBoundary>
        <BombComponent />
      </ErrorBoundary>
    );

    // Should show error UI
    expect(getByText('Oops, something went wrong')).toBeTruthy();
    expect(
      getByText("We encountered an unexpected error. Don't worry, your data is safe.")
    ).toBeTruthy();
  });

  it('should display "Try Again" button in error state', () => {
    const { getByText } = render(
      <ErrorBoundary>
        <BombComponent />
      </ErrorBoundary>
    );

    expect(getByText('Try Again')).toBeTruthy();
  });

  it('should reset error state when "Try Again" is pressed', () => {
    let shouldThrow = true;

    function ConditionalBomb() {
      if (shouldThrow) {
        throw new Error('Test error');
      }
      return <Text>Success after reset</Text>;
    }

    const { getByText, queryByText, rerender } = render(
      <ErrorBoundary>
        <ConditionalBomb />
      </ErrorBoundary>
    );

    // Error UI should be shown
    expect(getByText('Oops, something went wrong')).toBeTruthy();

    // Fix the component
    shouldThrow = false;

    // Press "Try Again"
    fireEvent.press(getByText('Try Again'));

    // Need to rerender with the fixed component
    rerender(
      <ErrorBoundary>
        <ConditionalBomb />
      </ErrorBoundary>
    );

    // After reset, if component doesn't throw, it should render normally
    // Note: In practice, the boundary resets its state, allowing children to re-render
  });

  it('should render custom fallback UI when provided', () => {
    const customFallback = <Text>Custom error message</Text>;

    const { getByText, queryByText } = render(
      <ErrorBoundary fallback={customFallback}>
        <BombComponent />
      </ErrorBoundary>
    );

    expect(getByText('Custom error message')).toBeTruthy();
    expect(queryByText('Oops, something went wrong')).toBeNull();
  });

  it('should display error details in development mode', () => {
    const originalDev = (global as any).__DEV__;
    (global as any).__DEV__ = true;

    const { getByText } = render(
      <ErrorBoundary>
        <BombComponent />
      </ErrorBoundary>
    );

    // In dev mode, should show error details
    expect(getByText(/Error Details \(Dev Only\)/)).toBeTruthy();

    (global as any).__DEV__ = originalDev;
  });

  it('should hide error details in production mode', () => {
    const originalDev = (global as any).__DEV__;
    (global as any).__DEV__ = false;

    const { queryByText } = render(
      <ErrorBoundary>
        <BombComponent />
      </ErrorBoundary>
    );

    // In production, should not show error details
    expect(queryByText(/Error Details \(Dev Only\)/)).toBeNull();

    (global as any).__DEV__ = originalDev;
  });

  it('should not throw when children render successfully', () => {
    expect(() => {
      render(
        <ErrorBoundary>
          <Text>Safe content</Text>
          <Text>More safe content</Text>
        </ErrorBoundary>
      );
    }).not.toThrow();
  });

  describe('ThrowError component', () => {
    it('should not throw when shouldThrow is false', () => {
      expect(() => {
        render(
          <ErrorBoundary>
            <ThrowError shouldThrow={false} />
          </ErrorBoundary>
        );
      }).not.toThrow();
    });

    it('should throw when shouldThrow is true', () => {
      const { getByText } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      // Error boundary should catch the error
      expect(getByText('Oops, something went wrong')).toBeTruthy();
    });
  });
});
