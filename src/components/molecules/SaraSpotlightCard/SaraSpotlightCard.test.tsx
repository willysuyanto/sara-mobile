import { fireEvent, render, screen } from '@testing-library/react-native';

import TestAppWrapper from '@/tests/TestAppWrapper';

import SaraSpotlightCard from './SaraSpotlightCard';

const CONTENT_PADDING = 20;
const CONTENT_GAP = 16;
const CARD_RADIUS = 24;

it('anchors the waves to the card edges while keeping the content padded', () => {
  const onPress = jest.fn();
  render(<SaraSpotlightCard onPress={onPress} />, {
    wrapper: TestAppWrapper,
  });

  expect(screen.getByTestId('sara-spotlight-card')).toHaveStyle({
    borderRadius: CARD_RADIUS,
    overflow: 'hidden',
    padding: undefined,
  });
  expect(screen.getByTestId('sara-spotlight-background')).toHaveStyle({
    bottom: 0,
    left: 0,
    position: 'absolute',
    width: '100%',
  });
  expect(screen.getByTestId('sara-spotlight-content')).toHaveStyle({
    gap: CONTENT_GAP,
    padding: CONTENT_PADDING,
  });

  fireEvent.press(screen.getByRole('button', { name: 'Mulai tulis rencana' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});
