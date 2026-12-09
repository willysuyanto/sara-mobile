import type { UpcomingItem } from './UpcomingCarousel';

import { fireEvent, render, screen } from '@testing-library/react-native';

import TestAppWrapper from '@/tests/TestAppWrapper';

import UpcomingCarousel from './UpcomingCarousel';

const first: UpcomingItem = {
  emphasized: true,
  id: '1',
  meta: 'Today · 13.00',
  reminded: true,
  status: 'Scheduled',
  subtitle: 'Discuss the project',
  title: 'Meeting',
};
const second: UpcomingItem = {
  ...first,
  emphasized: false,
  id: '2',
  title: 'Study',
};
const CARD_WIDTH = 276;

it('fills the available width for one card and anchors its botanical layer to the card edges', () => {
  const onPressItem = jest.fn();
  render(<UpcomingCarousel items={[first]} onPressItem={onPressItem} />, {
    wrapper: TestAppWrapper,
  });
  expect(screen.getByRole('button', { name: 'Meeting' })).toHaveStyle({
    padding: undefined,
    width: '100%',
  });
  expect(screen.getByTestId('upcoming-card-waves')).toHaveStyle({
    bottom: 0,
    left: 0,
    width: '100%',
  });
  expect(screen.queryByTestId('upcoming-carousel')).toBeNull();
  fireEvent.press(screen.getByRole('button', { name: 'Meeting' }));
  expect(onPressItem).toHaveBeenCalledWith(first);
});

it('retains the horizontal fixed-width carousel for multiple cards', () => {
  render(<UpcomingCarousel items={[first, second]} onPressItem={jest.fn()} />, {
    wrapper: TestAppWrapper,
  });
  expect(screen.getByTestId('upcoming-carousel')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Meeting' })).toHaveStyle({
    width: CARD_WIDTH,
  });
  expect(screen.queryByTestId('upcoming-single-card')).toBeNull();
});
