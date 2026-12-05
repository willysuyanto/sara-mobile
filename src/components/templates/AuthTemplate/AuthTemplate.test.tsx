import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import TestAppWrapper from '@/tests/TestAppWrapper';

import AuthTemplate from './AuthTemplate';

const TITLE = 'Selamat datang kembali!';
const SUBTITLE = 'SARA siap membantumu menyelesaikan hal-hal penting hari ini.';

describe('AuthTemplate', () => {
  it('renders the brand wordmark, title and subtitle', () => {
    render(
      <AuthTemplate subtitle={SUBTITLE} title={TITLE}>
        <Text>Form</Text>
      </AuthTemplate>,
      { wrapper: TestAppWrapper },
    );

    expect(screen.getByLabelText('SARA')).toBeTruthy();
    expect(screen.getByText(TITLE)).toBeTruthy();
    expect(screen.getByText(SUBTITLE)).toBeTruthy();
  });

  it('renders its children and footer', () => {
    render(
      <AuthTemplate
        footer={<Text>Footer</Text>}
        subtitle={SUBTITLE}
        title={TITLE}
      >
        <Text>Form content</Text>
      </AuthTemplate>,
      { wrapper: TestAppWrapper },
    );

    expect(screen.getByText('Form content')).toBeTruthy();
    expect(screen.getByText('Footer')).toBeTruthy();
    expect(screen.getByTestId('auth-footer')).toHaveStyle({
      paddingBottom: 32,
    });
  });

  it('renders no footer when none is given', () => {
    render(
      <AuthTemplate subtitle={SUBTITLE} title={TITLE}>
        <Text>Form content</Text>
      </AuthTemplate>,
      { wrapper: TestAppWrapper },
    );

    expect(screen.queryByText('Footer')).toBeNull();
  });

  it('renders a back control when the flow can go back', () => {
    const onBack = jest.fn();
    render(
      <AuthTemplate onBack={onBack} subtitle={SUBTITLE} title={TITLE}>
        <Text>Form content</Text>
      </AuthTemplate>,
      { wrapper: TestAppWrapper },
    );

    fireEvent.press(screen.getByTestId('auth-back'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
