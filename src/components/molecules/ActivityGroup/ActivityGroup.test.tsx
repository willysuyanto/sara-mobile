import { fireEvent, render, screen } from '@testing-library/react-native';

import TestAppWrapper from '@/tests/TestAppWrapper';

import ActivityGroup from './ActivityGroup';

it('keeps dividers edge-to-edge while rows retain their own padding and actions', () => {
  const onPress = jest.fn();
  const onToggle = jest.fn();
  render(
    <ActivityGroup
      items={[
        {
          done: false,
          id: '1',
          reminded: true,
          time: '13.00',
          title: 'Meeting',
        },
        {
          done: false,
          id: '2',
          reminded: false,
          time: '15.00',
          title: 'Study',
        },
      ]}
      onPress={onPress}
      onToggle={onToggle}
    />,
    { wrapper: TestAppWrapper },
  );
  expect(screen.getAllByTestId('activity-divider')).toHaveLength(1);
  expect(screen.getByTestId('activity-divider')).toHaveStyle({
    height: 1,
    marginLeft: undefined,
    marginRight: undefined,
  });
  fireEvent.press(screen.getByRole('checkbox', { name: 'Meeting' }));
  expect(onToggle).toHaveBeenCalledWith('1');
  expect(onPress).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Meeting' }));
  expect(onPress).toHaveBeenCalledWith('1');
});
