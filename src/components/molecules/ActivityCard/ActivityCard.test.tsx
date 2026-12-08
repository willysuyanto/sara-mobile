import { fireEvent, render, screen } from '@testing-library/react-native';

import TestAppWrapper from '@/tests/TestAppWrapper';

import ActivityCard from './ActivityCard';

describe('ActivityCard', () => {
  it('renders a scheduled activity with its reminder', () => {
    render(<ActivityCard reminded time="13.00" title="Meeting kelompok" />, {
      wrapper: TestAppWrapper,
    });

    expect(screen.getByText('Meeting kelompok')).toBeOnTheScreen();
    expect(screen.getByText('13.00')).toBeOnTheScreen();
    expect(screen.getByText('bell')).toBeOnTheScreen();
  });

  it('renders a completed activity with strikethrough', () => {
    render(<ActivityCard done time="09.00" title="Review materi APPL" />, {
      wrapper: TestAppWrapper,
    });

    expect(screen.getByText('Review materi APPL')).toHaveStyle({
      textDecorationLine: 'line-through',
    });
    expect(screen.getByText('check')).toBeOnTheScreen();
  });

  it('exposes the checkbox toggle', () => {
    const onToggle = jest.fn();
    render(
      <ActivityCard
        onToggle={onToggle}
        time="13.00"
        title="Meeting kelompok"
      />,
      { wrapper: TestAppWrapper },
    );

    fireEvent.press(screen.getByTestId('activity-checkbox'));

    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
