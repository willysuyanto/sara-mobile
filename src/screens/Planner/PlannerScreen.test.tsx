import type { ComponentProps } from 'react';

import { pick } from '@react-native-documents/picker';
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import { DeviceEventEmitter, Platform } from 'react-native';

import { Paths } from '@/navigation/paths';

import { plannerPdfFixture } from '@/tests/fixtures/plannerMedia';
import TestAppWrapper from '@/tests/TestAppWrapper';

import PlannerScreen from './PlannerScreen';

const unsubscribe = () => {};
const navigation = {
  addListener: jest.fn(() => unsubscribe),
  navigate: jest.fn(),
  push: jest.fn(),
};
const renderPlanner = () =>
  render(
    <PlannerScreen
      {...({ navigation } as unknown as ComponentProps<typeof PlannerScreen>)}
    />,
    { wrapper: TestAppWrapper },
  );

beforeEach(() => {
  jest.clearAllMocks();
});

it('anchors the composer outside the scrolling hero and suggestions', () => {
  renderPlanner();
  expect(
    within(screen.getByTestId('planner-landing-content')).queryByTestId(
      'planner-input',
    ),
  ).toBeNull();
  expect(
    within(screen.getByTestId('planner-landing-footer')).getByTestId(
      'planner-input',
    ),
  ).toBeOnTheScreen();
});

it('lets users choose a suggestion, edit it, and open a local conversation', () => {
  renderPlanner();
  const composer = screen.getByTestId('planner-input');
  fireEvent.changeText(composer, 'Belajar besok\nBaca catatan');
  expect(composer).toHaveDisplayValue('Belajar besok\nBaca catatan');
  const example = 'Belajar algoritma besok jam 10.00';
  fireEvent.press(screen.getByRole('button', { name: example }));
  expect(composer).toHaveDisplayValue(
    'Jadwalkan belajar algoritma besok pukul 10.00',
  );
  fireEvent.changeText(composer, 'Review materi APPL besok jam 10 pagi');
  fireEvent.press(screen.getByRole('button', { name: 'Kirim rencana' }));
  expect(navigation.push).toHaveBeenCalledWith(Paths.PlannerChat, {
    message: 'Review materi APPL besok jam 10 pagi',
  });
  expect(composer).toHaveDisplayValue('');
});

it('disables an empty send and preserves text when the attachment sheet is cancelled', () => {
  renderPlanner();
  expect(screen.getByRole('button', { name: 'Kirim rencana' })).toBeDisabled();
  fireEvent.changeText(
    screen.getByTestId('planner-input'),
    'Draf belum selesai',
  );
  fireEvent.press(screen.getByRole('button', { name: 'Tambah gambar' }));
  expect(screen.getByText('Pratinjau lampiran')).toBeOnTheScreen();
  fireEvent.press(screen.getByTestId('overlay-backdrop'));
  expect(screen.getByTestId('planner-input')).toHaveDisplayValue(
    'Draf belum selesai',
  );
  expect(navigation.push).not.toHaveBeenCalled();
});

it('opens the conversation list from the header chip', () => {
  renderPlanner();
  fireEvent.press(screen.getByRole('button', { name: 'Percakapan' }));
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.PlannerConversations);
});

it('exposes all nine review scenarios only after long pressing the header chip', () => {
  renderPlanner();
  expect(screen.queryByText('Planning Agent · Pratinjau UI')).toBeNull();
  fireEvent(screen.getByTestId('planner-review-trigger'), 'longPress');
  expect(screen.getByText('Planning Agent · Pratinjau UI')).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('button', { name: 'Error & pemulihan' }));
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.PlannerPreview, {
    scenario: 'error',
  });
});

it('transfers real attachment ownership to live chat rather than a fixture scenario', async () => {
  jest.mocked(pick).mockResolvedValueOnce([plannerPdfFixture]);
  renderPlanner();
  fireEvent.press(screen.getByRole('button', { name: 'Lampirkan berkas' }));
  fireEvent.press(screen.getByRole('button', { name: 'Pilih PDF' }));
  expect(await screen.findByText('Lecture notes.pdf')).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('button', { name: 'Kirim rencana' }));
  const chatCall = jest
    .mocked(navigation.push)
    .mock.calls.find(([name]) => name === Paths.PlannerChat);
  expect(chatCall?.[1]).toEqual(
    expect.objectContaining({
      media: {
        kind: 'document',
        mime: 'application/pdf',
        name: 'Lecture notes.pdf',
        size: 100,
        uri: expect.stringMatching(/^\/cache\/sara-planner-/) as unknown,
      },
    }),
  );
  expect(screen.queryByText('Lecture notes.pdf')).toBeNull();
});

it('uses the reference headline, small labels, and composer typography', () => {
  renderPlanner();
  expect(
    screen.queryByText('Jadwal selalu kamu tinjau sebelum disimpan.'),
  ).toBeNull();
  expect(screen.getByRole('header')).toHaveStyle({
    fontFamily: 'SairaSemiBold',
    fontSize: 24,
    lineHeight: 32,
  });
  expect(screen.getByText('Percakapan')).toHaveStyle({
    fontFamily: 'SourceSans3SemiBold',
    fontSize: 12,
    lineHeight: 16,
  });
  expect(screen.getByTestId('planner-input')).toHaveStyle({
    fontFamily: 'SourceSans3Regular',
    fontSize: 16,
    lineHeight: 24,
  });
});

it('avoids the Android keyboard after inset changes and preserves the landing draft when it closes', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'android');
  try {
    renderPlanner();
    const view = screen.getByTestId('planner-landing-keyboard-view');
    fireEvent.changeText(
      screen.getByTestId('planner-input'),
      'Belajar besok\nBawa buku',
    );
    fireEvent(view, 'layout', {
      nativeEvent: { layout: { height: 840, width: 390, x: 0, y: 0 } },
      persist: jest.fn(),
    });
    fireEvent(view, 'layout', {
      nativeEvent: { layout: { height: 800, width: 390, x: 0, y: 0 } },
      persist: jest.fn(),
    });
    await act(async () => {
      DeviceEventEmitter.emit('keyboardDidShow', {
        duration: 0,
        endCoordinates: { height: 300, screenX: 0, screenY: 500, width: 390 },
      });
      await Promise.resolve();
    });
    expect(view).toHaveStyle({ flex: 1, paddingBottom: 300 });
    await act(async () => {
      DeviceEventEmitter.emit('keyboardDidHide', {
        duration: 0,
        endCoordinates: { height: 0, screenX: 0, screenY: 800, width: 390 },
      });
      await Promise.resolve();
    });
    expect(view).toHaveStyle({ flex: 1, paddingBottom: 0 });
    expect(screen.getByTestId('planner-input')).toHaveDisplayValue(
      'Belajar besok\nBawa buku',
    );
  } finally {
    platform.restore();
  }
});
