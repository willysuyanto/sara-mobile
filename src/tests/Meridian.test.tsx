import { fireEvent, render, screen } from '@testing-library/react-native';
import { createMMKV } from 'react-native-mmkv';

import { ThemeProvider } from '@/theme';
import { semanticColorsDark, semanticColorsLight } from '@/theme/tokens';

import {
  Avatar,
  Badge,
  BrandLogo,
  Button,
  Chip,
  IconButton,
  Switch,
  Text,
} from '@/components/atoms';
import {
  Card,
  Checkbox,
  EmptyState,
  ListItem,
  OtpInput,
  SearchInput,
  Toast,
} from '@/components/molecules';
import { BottomSheet, Dialog } from '@/components/organisms';

import TestAppWrapper from '@/tests/TestAppWrapper';

const PILL_RADIUS = 1000;
const FULL_CODE = '123456';

describe('Meridian component library', () => {
  it('distinguishes rounded and circular soft icon buttons', () => {
    render(
      <>
        <IconButton
          accessibilityLabel="Back"
          icon="chevron-left"
          testID="rounded"
          variant="soft"
        />
        <IconButton
          accessibilityLabel="Help"
          icon="info"
          shape="circle"
          testID="circle"
          variant="soft"
        />
      </>,
      { wrapper: TestAppWrapper },
    );
    expect(screen.getByTestId('rounded')).toHaveStyle({
      backgroundColor: semanticColorsLight.bgSurface,
    });
    expect(screen.getByTestId('circle')).toHaveStyle({
      backgroundColor: semanticColorsLight.actionSecondaryBackground,
      borderRadius: PILL_RADIUS,
    });
  });

  it('renders the brand, avatar, badge, card and empty state', () => {
    render(
      <Card testID="card">
        <BrandLogo />
        <Avatar initials="AR" />
        <Badge label="Scheduled" />
        <EmptyState
          description="Create your first activity."
          title="Nothing planned"
        />
      </Card>,
      { wrapper: TestAppWrapper },
    );

    expect(screen.getByLabelText('SARA')).toBeTruthy();
    expect(screen.getByLabelText('AR')).toBeTruthy();
    expect(screen.getByText('Scheduled')).toBeTruthy();
    expect(screen.getByText('Nothing planned')).toBeTruthy();
    expect(screen.getByTestId('card')).toHaveStyle({
      backgroundColor: semanticColorsLight.bgSurface,
    });
  });

  it('supports selected and disabled chips', () => {
    const onPress = jest.fn();
    const { rerender } = render(
      <Chip label="Today" onPress={onPress} selected />,
      { wrapper: TestAppWrapper },
    );
    fireEvent.press(screen.getByRole('button', { name: 'Today' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('button', { name: 'Today', selected: true }),
    ).toBeOnTheScreen();
    rerender(<Chip disabled label="Today" onPress={onPress} selected />);
    fireEvent.press(screen.getByRole('button', { name: 'Today' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('keeps destructive pill actions disabled while loading', () => {
    const onPress = jest.fn();
    render(
      <Button
        label="Delete"
        loading
        onPress={onPress}
        shape="pill"
        testID="delete"
        variant="destructive"
      />,
      { wrapper: TestAppWrapper },
    );
    expect(screen.getByTestId('delete')).toHaveStyle({
      backgroundColor: semanticColorsLight.statusDanger,
      borderRadius: PILL_RADIUS,
    });
    fireEvent.press(screen.getByTestId('delete'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('supports indeterminate checkboxes', () => {
    render(<Checkbox indeterminate label="Select all" />, {
      wrapper: TestAppWrapper,
    });
    expect(
      screen.getByRole('checkbox', { checked: 'mixed' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('minus')).toBeTruthy();
  });

  it('updates a controlled switch when its value changes externally', () => {
    const { rerender } = render(<Switch checked={false} label="Reminders" />, {
      wrapper: TestAppWrapper,
    });
    rerender(<Switch checked label="Reminders" />);
    expect(screen.getByRole('switch', { checked: true })).toBeOnTheScreen();
    expect(screen.getByTestId('switch-track')).toHaveStyle({
      backgroundColor: semanticColorsLight.actionPrimary,
    });
  });

  it('shows the search focus state and restores the resting state', () => {
    render(<SearchInput testID="search" />, { wrapper: TestAppWrapper });
    fireEvent(screen.getByTestId('search'), 'focus');
    expect(screen.getByTestId('search-field')).toHaveStyle({
      backgroundColor: semanticColorsLight.bgSurface,
      borderColor: semanticColorsLight.focusRing,
    });
    fireEvent(screen.getByTestId('search'), 'blur');
    expect(screen.getByTestId('search-field')).toHaveStyle({
      backgroundColor: semanticColorsLight.bgSubtle,
      borderColor: 'transparent',
    });
  });

  it('renders completed list items and toast actions without a notification service', () => {
    const action = jest.fn();
    render(
      <>
        <ListItem done subtitle="09.00" title="Read a chapter" />
        <Toast
          actionLabel="Undo"
          message="Activity saved"
          onAction={action}
          tone="success"
        />
      </>,
      { wrapper: TestAppWrapper },
    );
    expect(screen.getByText('Read a chapter')).toHaveStyle({
      textDecorationLine: 'line-through',
    });
    fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    expect(action).toHaveBeenCalledTimes(1);
  });

  it('normalizes pasted verification codes and exposes one accessible input', () => {
    const onChangeText = jest.fn();
    render(
      <OtpInput
        label="Verification code"
        onChangeText={onChangeText}
        testID="otp"
        value=""
      />,
      { wrapper: TestAppWrapper },
    );
    fireEvent.changeText(screen.getByTestId('otp'), '12a 345678');
    expect(onChangeText).toHaveBeenCalledWith(FULL_CODE);
    expect(screen.getByTestId('otp')).toHaveProp(
      'autoComplete',
      'one-time-code',
    );
    expect(screen.getByTestId('otp')).toHaveProp(
      'accessibilityLabel',
      'Verification code',
    );
  });

  it('keeps disabled OTP inputs non-editable and announces validation', () => {
    render(
      <OtpInput
        disabled
        error
        helperMessage="Invalid code"
        label="Verification code"
        onChangeText={jest.fn()}
        testID="otp"
        value={FULL_CODE}
      />,
      { wrapper: TestAppWrapper },
    );
    expect(screen.getByTestId('otp')).toHaveProp('editable', false);
    expect(screen.getByText('Invalid code')).toHaveProp(
      'accessibilityLiveRegion',
      'polite',
    );
  });

  it('invokes only the chosen dialog action and supports backdrop dismissal', () => {
    const onClose = jest.fn();
    const onConfirm = jest.fn();
    render(
      <Dialog
        cancelLabel="Cancel"
        confirmLabel="Delete"
        description="This cannot be undone."
        onClose={onClose}
        onConfirm={onConfirm}
        title="Delete activity?"
        tone="destructive"
        visible
      />,
      { wrapper: TestAppWrapper },
    );
    fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.press(screen.getByTestId('overlay-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('hides closed overlays and exposes bottom-sheet content when visible', () => {
    const onClose = jest.fn();
    const { rerender } = render(
      <BottomSheet onClose={onClose} title="Reminder settings" visible={false}>
        <Text>15 minutes before</Text>
      </BottomSheet>,
      { wrapper: TestAppWrapper },
    );
    expect(screen.queryByText('Reminder settings')).toBeNull();
    rerender(
      <BottomSheet onClose={onClose} title="Reminder settings" visible>
        <Text>15 minutes before</Text>
      </BottomSheet>,
    );
    expect(screen.getByText('15 minutes before')).toBeTruthy();
    fireEvent.press(screen.getByTestId('overlay-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('uses the dark source tokens throughout shared components', () => {
    const storage = createMMKV();
    storage.set('theme', 'dark');
    render(
      <ThemeProvider storage={storage}>
        <Card testID="card">
          <Button label="Continue" testID="action" />
        </Card>
      </ThemeProvider>,
    );
    expect(screen.getByTestId('card')).toHaveStyle({
      backgroundColor: semanticColorsDark.bgSurface,
    });
    expect(screen.getByTestId('action')).toHaveStyle({
      backgroundColor: semanticColorsDark.actionPrimary,
    });
    expect(screen.getByText('Continue')).toHaveStyle({
      color: semanticColorsDark.actionOnPrimary,
    });
  });
});
