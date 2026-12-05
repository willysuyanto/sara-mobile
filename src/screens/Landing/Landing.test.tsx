import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import TestAppWrapper from '@/tests/TestAppWrapper';

import Landing from './Landing';

const ILLUSTRATION_HEIGHT = 360;
const ILLUSTRATION_WIDTH = 390;

const renderLanding = (navigation: { navigate: jest.Mock }) =>
  render(
    <TestAppWrapper>
      <Landing
        {...({
          navigation,
          route: {},
        } as unknown as RootScreenProps<Paths.Landing>)}
      />
    </TestAppWrapper>,
  );

describe('Landing screen', () => {
  it('renders the Meridian welcome content', () => {
    renderLanding({ navigate: jest.fn() });

    expect(screen.getByText('Harimu lebih teratur.')).toBeTruthy();
    expect(
      screen.getByText(
        'Kelola agenda, tugas, dan rutinitas dengan lebih lega.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('Buat akun')).toBeTruthy();
    expect(screen.getByText('Masuk')).toBeTruthy();
  });

  it('renders the brand logo', () => {
    renderLanding({ navigate: jest.fn() });

    expect(screen.getByLabelText('SARA')).toBeTruthy();
  });

  it('keeps the welcome illustration full width with a calculated height', () => {
    renderLanding({ navigate: jest.fn() });

    const { width } = Dimensions.get('window');

    expect(screen.getByTestId('variant-image')).toHaveStyle({
      height: (width * ILLUSTRATION_HEIGHT) / ILLUSTRATION_WIDTH,
      width: '100%',
    });
  });

  it('opens registration from the primary action', () => {
    const navigate = jest.fn();
    renderLanding({ navigate });

    fireEvent.press(screen.getByTestId('landing-register'));

    expect(navigate).toHaveBeenCalledWith(Paths.Register);
  });

  it('opens login from the secondary action', () => {
    const navigate = jest.fn();
    renderLanding({ navigate });

    fireEvent.press(screen.getByTestId('landing-login'));

    expect(navigate).toHaveBeenCalledWith(Paths.Login);
  });
});
