import type { ChatScenario } from './demo';
import type { ComponentProps } from 'react';

import { pick } from '@react-native-documents/picker';
import { usePreventRemove } from '@react-navigation/native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { DeviceEventEmitter, Platform } from 'react-native';

import { ActivityServices } from '@/hooks/domain/activity/activityService';
import { Paths } from '@/navigation/paths';
import { semanticColorsDark } from '@/theme/tokens';
import i18n from '@/translations';

import { plannerPdfFixture } from '@/tests/fixtures/plannerMedia';
import TestAppWrapper from '@/tests/TestAppWrapper';

import { storage } from '@/App';

import PlannerPreviewScreen from './PlannerPreviewScreen';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  usePreventRemove: jest.fn(),
}));
jest.mock('@/hooks/domain/activity/activityService', () => ({
  ActivityServices: { create: jest.fn() },
}));
const unsubscribe = () => {};
const navigation = {
  addListener: jest.fn(() => unsubscribe),
  dispatch: jest.fn(),
  goBack: jest.fn(),
  navigate: jest.fn(),
  popTo: jest.fn(),
};
const renderChat = (scenario: ChatScenario) =>
  render(
    <PlannerPreviewScreen
      {...({
        navigation,
        route: {
          key: 'planner',
          name: Paths.PlannerPreview,
          params: { scenario },
        },
      } as unknown as ComponentProps<typeof PlannerPreviewScreen>)}
    />,
    { wrapper: TestAppWrapper },
  );

beforeEach(() => {
  jest.clearAllMocks();
});

it('shrinks the chat above the Android keyboard without clearing the typed reply', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'android');
  try {
    renderChat('draft');
    const view = screen.getByTestId('planner-chat-keyboard-view');
    fireEvent.changeText(
      screen.getByTestId('planner-input'),
      'Ubah jam\nJangan hapus catatan',
    );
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
      'Ubah jam\nJangan hapus catatan',
    );
    expect(screen.getByText('Belajar algoritma')).toBeOnTheScreen();
  } finally {
    platform.restore();
  }
});

it('clarifies, changes time and saves locally through the card CTA', () => {
  renderChat('clarifying');
  expect(screen.getByText(/Boleh! Mau belajar/)).toHaveStyle({
    fontFamily: 'SourceSans3Regular',
    fontSize: 14,
    lineHeight: 20,
  });
  fireEvent.press(screen.getByRole('button', { name: 'Pukul 10.00 WIB' }));
  expect(screen.getByText('Belajar algoritma')).toHaveStyle({
    fontFamily: 'SairaSemiBold',
    fontSize: 20,
    lineHeight: 28,
  });
  fireEvent.press(screen.getByRole('button', { name: 'Ubah jam' }));
  expect(screen.getByText('Kamis, 8 Okt 2026 · 19.00 WIB')).toBeOnTheScreen();
  expect(
    screen.getByText('Catatan: Fokus materi graph & greedy'),
  ).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('button', { name: 'Simpan ke jadwal' }));
  expect(screen.getByText('TERSIMPAN DI JADWAL ✓')).toBeOnTheScreen();
  expect(screen.getByText('Aktivitas berhasil disimpan')).toBeOnTheScreen();
  expect(jest.mocked(usePreventRemove).mock.lastCall?.[0]).toBe(false);
  fireEvent.press(screen.getByRole('button', { name: 'Lihat di Aktivitas' }));
  expect(navigation.popTo).toHaveBeenCalledWith(Paths.Dashboard, {
    screen: Paths.Aktivitas,
  });
  expect(ActivityServices.create).not.toHaveBeenCalled();
});

it('supports the chat confirmation path and inline notes revision', () => {
  renderChat('revised');
  fireEvent.press(screen.getByRole('button', { name: 'Ubah catatan' }));
  fireEvent.changeText(screen.getByTestId('planner-input'), 'Bawa buku');
  fireEvent.press(screen.getByRole('button', { name: 'Kirim rencana' }));
  expect(screen.getByText('Catatan: Bawa buku')).toBeOnTheScreen();
  fireEvent.changeText(screen.getByTestId('planner-input'), 'Oke');
  fireEvent.press(screen.getByRole('button', { name: 'Kirim rencana' }));
  expect(screen.getByText('TERSIMPAN DI JADWAL ✓')).toBeOnTheScreen();
  expect(ActivityServices.create).not.toHaveBeenCalled();
});

it('requires a selected photo draft and saves only the selected activity', () => {
  renderChat('photo');
  const report = screen.getByRole('checkbox', {
    name: 'Submit laporan praktikum',
  });
  const quiz = screen.getByRole('checkbox', { name: 'Kuis Jaringan Komputer' });
  fireEvent.press(report);
  fireEvent.press(quiz);
  expect(
    screen.getByRole('button', { name: 'Simpan semua (0)' }),
  ).toBeDisabled();
  expect(screen.getByTestId('planner-reply-save')).toBeDisabled();
  fireEvent.press(quiz);
  fireEvent.press(screen.getByRole('button', { name: 'Simpan terpilih (1)' }));
  expect(screen.queryByText('Submit laporan praktikum')).toBeNull();
  expect(screen.getByText('Kuis Jaringan Komputer')).toBeOnTheScreen();
});

it('lets users stop the simulated microphone, edit the transcript and send', () => {
  renderChat('voice');
  expect(screen.getByTestId('planner-input')).toHaveProp('editable', false);
  expect(screen.getByRole('button', { name: 'Kirim rencana' })).toBeDisabled();
  fireEvent.press(
    screen.getByRole('button', { name: 'Berhenti mendengarkan' }),
  );
  expect(screen.getByTestId('planner-input')).toHaveDisplayValue(
    'tambahkan catatan bawa slide',
  );
  fireEvent.changeText(screen.getByTestId('planner-input'), 'Bawa slide');
  fireEvent.press(screen.getByRole('button', { name: 'Kirim rencana' }));
  expect(screen.getByText('Review presentasi')).toBeOnTheScreen();
});

it('moves a conflict to an alternative time', () => {
  renderChat('conflict');
  fireEvent.press(screen.getByRole('button', { name: 'Pindah ke 14.30' }));
  expect(screen.getByText('Rabu, 7 Okt 2026 · 14.30 WIB')).toBeOnTheScreen();
  expect(screen.queryByText('BENTROK JADWAL')).toBeNull();
});

it('supports save-anyway without silently changing the conflicting time', () => {
  renderChat('conflict');
  fireEvent.press(screen.getByTestId('planner-reply-keep'));
  expect(screen.getByText('Rabu, 7 Okt 2026 · 13.00 WIB')).toBeOnTheScreen();
  expect(screen.getByText('TERSIMPAN DI JADWAL ✓')).toBeOnTheScreen();
});

it('retries without losing the failed message', () => {
  renderChat('error');
  const original =
    'Jadwalkan belajar algoritma besok jam 10 pagi dengan pengingat 15 menit';
  fireEvent.press(screen.getByRole('button', { name: 'Coba kirim ulang' }));
  expect(screen.getAllByText(original).length).toBeGreaterThan(0);
  expect(screen.getByText('DRAF AKTIVITAS')).toBeOnTheScreen();
});

it('opens manual creation without removing the conversation', () => {
  renderChat('error');
  fireEvent.press(screen.getByRole('button', { name: 'Buat manual' }));
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.ActivityCreate);
  expect(screen.getByText('Koneksi ke SARA terputus')).toBeOnTheScreen();
});

it('preserves input and drafts when an exit dialog or attachment is cancelled', () => {
  renderChat('draft');
  fireEvent.changeText(
    screen.getByTestId('planner-input'),
    'Jangan hilangkan draf',
  );
  const prevent = jest.mocked(usePreventRemove).mock.lastCall?.[1];
  act(() => {
    prevent?.({ data: { action: { type: 'GO_BACK' } } } as never);
  });
  expect(screen.getByTestId('dialog-illustration')).toHaveStyle({
    alignItems: 'center',
    justifyContent: 'center',
  });
  fireEvent.press(screen.getByRole('button', { name: 'Batal' }));
  expect(screen.getByTestId('planner-input')).toHaveDisplayValue(
    'Jangan hilangkan draf',
  );
  expect(screen.getByText('Belajar algoritma')).toBeOnTheScreen();
  expect(navigation.dispatch).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Tambah gambar' }));
  fireEvent.press(screen.getByTestId('overlay-backdrop'));
  expect(screen.getByTestId('planner-input')).toHaveDisplayValue(
    'Jangan hilangkan draf',
  );
});

it('keeps typed text and earlier drafts when preparing a real local attachment', async () => {
  jest.mocked(pick).mockResolvedValueOnce([plannerPdfFixture]);
  renderChat('draft');
  fireEvent.changeText(screen.getByTestId('planner-input'), 'Masih mengedit');
  fireEvent.press(screen.getByRole('button', { name: 'Lampirkan berkas' }));
  fireEvent.press(screen.getByRole('button', { name: 'Pilih PDF' }));
  expect(await screen.findByText('Lecture notes.pdf')).toBeOnTheScreen();
  expect(screen.getByTestId('planner-input')).toHaveDisplayValue(
    'Masih mengedit',
  );
  expect(screen.queryByText('3 DRAF DITEMUKAN')).toBeNull();
  expect(screen.getByText('Belajar algoritma')).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('button', { name: 'Kirim rencana' }));
  expect(
    await screen.findByText(/Lampiran siap di perangkat/),
  ).toBeOnTheScreen();
  expect(ActivityServices.create).not.toHaveBeenCalled();
});

it('uses semantic dark colors for the draft card and text', () => {
  storage.set('theme', 'dark');
  try {
    renderChat('draft');
    expect(screen.getByTestId('planner-plan-demo-algorithms')).toHaveStyle({
      backgroundColor: semanticColorsDark.bgSurface,
      borderColor: semanticColorsDark.borderControl,
    });
    expect(screen.getByText('Belajar algoritma')).toHaveStyle({
      color: semanticColorsDark.textPrimary,
    });
  } finally {
    storage.remove('theme');
  }
});

it('renders the English multi-draft flow with the correct selection label', async () => {
  await i18n.changeLanguage('en-EN');
  try {
    renderChat('photo');
    expect(screen.getByText('2 DRAFTS FOUND')).toBeOnTheScreen();
    fireEvent.press(
      screen.getByRole('checkbox', { name: 'Submit lab report' }),
    );
    expect(
      screen.getByRole('button', { name: 'Save selected (1)' }),
    ).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Save selected (1)' }));
    expect(screen.getByText('SAVED TO SCHEDULE ✓')).toBeOnTheScreen();
    expect(ActivityServices.create).not.toHaveBeenCalled();
  } finally {
    await act(async () => {
      await i18n.changeLanguage('id-ID');
    });
  }
});
