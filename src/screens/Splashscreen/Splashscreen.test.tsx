import { fireEvent, render, screen } from '@testing-library/react-native';

import TestAppWrapper from '@/tests/TestAppWrapper';

import Splashscreen from './Splashscreen';

describe('Splashscreen screen should render correctly', () => {
  test('renders the brand and tagline while checking the session', () => {
    render(<Splashscreen failed={false} onRetry={jest.fn()} />, {
      wrapper: TestAppWrapper,
    });

    expect(screen.getByLabelText('SARA')).toBeDefined();
    expect(screen.getByText(/Atur hidupmu,/)).toBeDefined();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('offers retry when the session check fails', () => {
    const retry = jest.fn();
    render(<Splashscreen failed onRetry={retry} />, {
      wrapper: TestAppWrapper,
    });

    expect(screen.getByRole('alert')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button'));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
