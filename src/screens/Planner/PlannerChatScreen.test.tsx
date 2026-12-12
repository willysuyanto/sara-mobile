/* eslint-disable unicorn/no-null -- Match API payloads. */
import type { ComponentProps } from 'react';

import { usePreventRemove } from '@react-navigation/native';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import { PlannerServices } from '@/hooks/domain/planner/plannerService';
import { Paths } from '@/navigation/paths';

import {
  plannerBatchCommand,
  plannerBatchFixture,
  plannerCommand,
  plannerIds,
  plannerMediaFixture,
  plannerPreviewFixture,
  plannerSavedFixture,
} from '@/tests/fixtures/plannerApi';
import TestAppWrapper, { testQueryClient } from '@/tests/TestAppWrapper';

import PlannerChatScreen from './PlannerChatScreen';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  usePreventRemove: jest.fn(),
}));
jest.mock('@/hooks/domain/planner/plannerService', () => ({
  PlannerServices: {
    batch: jest.fn(),
    confirm: jest.fn(),
    confirmBatch: jest.fn(),
    conflicts: jest.fn(),
    conversation: jest.fn(),
    create: jest.fn(),
    extract: jest.fn(),
    interpretation: jest.fn(),
    message: jest.fn(),
  },
  plannerTimeZone: () => 'Asia/Jakarta',
}));
const unsubscribe = () => {};
const navigation = {
  addListener: jest.fn(() => unsubscribe),
  dispatch: jest.fn(),
  goBack: jest.fn(),
  navigate: jest.fn(),
  popTo: jest.fn(),
};
const services = jest.mocked(PlannerServices);
type Parameters = NonNullable<
  ComponentProps<typeof PlannerChatScreen>['route']['params']
>;
const defaultParameters: Parameters = { message: plannerCommand };
const renderChat = (parameters = defaultParameters) =>
  render(
    <PlannerChatScreen
      {...({
        navigation,
        route: {
          key: 'live-planner',
          name: Paths.PlannerChat,
          params: parameters,
        },
      } as unknown as ComponentProps<typeof PlannerChatScreen>)}
    />,
    { wrapper: TestAppWrapper },
  );

beforeEach(() => {
  jest.clearAllMocks();
  testQueryClient.clear();
  services.create.mockResolvedValue({
    activeInterpretationId: null,
    idConversation: plannerIds.conversation,
    timeZone: 'Asia/Jakarta',
  });
  services.message.mockImplementation(() =>
    Promise.resolve({
      activeInterpretationId: plannerIds.interpretation,
      conversationId: plannerIds.conversation,
      preview: plannerPreviewFixture(),
    }),
  );
  services.confirm.mockResolvedValue({
    data: {
      ...plannerSavedFixture,
      interpretationId: plannerIds.interpretation,
    },
    replayed: false,
    success: true,
  });
  services.batch.mockImplementation(() =>
    Promise.resolve(plannerBatchFixture()),
  );
  services.extract.mockResolvedValue(plannerBatchCommand);
});
afterEach(() => {
  testQueryClient.clear();
});

it('renders real response fields, waits for confirmation, and opens the returned Activity ID', async () => {
  let finish:
    | ((response: Awaited<ReturnType<typeof PlannerServices.confirm>>) => void)
    | undefined;
  services.confirm.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  renderChat();
  expect(
    await screen.findByRole('header', { name: 'Belajar algoritma' }),
  ).toBeOnTheScreen();
  expect(screen.getByText('Catatan: Bawa buku & slide')).toBeOnTheScreen();
  expect(screen.queryByText('TERSIMPAN DI JADWAL ✓')).toBeNull();
  fireEvent.press(screen.getByRole('button', { name: 'Simpan ke jadwal' }));
  expect(services.confirm).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('TERSIMPAN DI JADWAL ✓')).toBeNull();
  await act(async () => {
    finish?.({
      data: {
        ...plannerSavedFixture,
        interpretationId: plannerIds.interpretation,
      },
      replayed: false,
      success: true,
    });
    await Promise.resolve();
  });
  expect(await screen.findByText('TERSIMPAN DI JADWAL ✓')).toBeOnTheScreen();
  expect(screen.getByText('Aktivitas berhasil disimpan')).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('button', { name: 'Lihat di Aktivitas' }));
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.ActivityDetail, {
    id: plannerSavedFixture.activity.idAktivitas,
  });
});

it('shows deferred revision without changing the real draft', async () => {
  renderChat();
  fireEvent.press(await screen.findByRole('button', { name: 'Ubah jam' }));
  expect(screen.getByText(/Revisi lewat chat ditunda/)).toBeOnTheScreen();
  expect(services.message).toHaveBeenCalledTimes(1);
  expect(services.confirm).not.toHaveBeenCalled();
});

it('uses real conflict names and options and never bypasses rejection with a fake save', async () => {
  const conflict = {
    idAktivitas: 99,
    namaAktivitas: 'Server meeting',
    status: 'TO DO',
    waktuMulai: '2030-01-02T03:00:00Z',
    waktuSelesai: null,
  };
  const option = {
    reminderTriggerAt: '2030-01-02T03:15:00Z',
    waktuMulai: '2030-01-02T03:30:00Z',
  };
  services.message.mockResolvedValueOnce({
    activeInterpretationId: plannerIds.interpretation,
    conversationId: plannerIds.conversation,
    preview: plannerPreviewFixture({ conflicts: [conflict] }),
  });
  services.conflicts.mockResolvedValueOnce({
    advisory: true,
    conflicts: [conflict],
    interpretationId: plannerIds.interpretation,
    options: [option],
  });
  renderChat();
  expect(
    await screen.findByText('Bentrok dengan: Server meeting'),
  ).toBeOnTheScreen();
  const reply = await screen.findByTestId(`planner-reply-${option.waktuMulai}`);
  await waitFor(() => {
    expect(reply).not.toBeDisabled();
  });
  fireEvent.press(screen.getByRole('button', { name: 'Tetap simpan' }));
  expect(
    screen.getByText(/Backend saat ini menolak aktivitas/),
  ).toBeOnTheScreen();
  expect(services.confirm).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Mengerti' }));
  fireEvent.press(reply);
  expect(screen.getByText('ALTERNATIF DIPILIH')).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('button', { name: 'Simpan ke jadwal' }));
  await waitFor(() => {
    expect(services.confirm).toHaveBeenCalledWith(
      plannerIds.interpretation,
      option,
      expect.any(AbortSignal),
    );
  });
});

it('keeps a rejected command visible and never displays a saved confirmation', async () => {
  const unsupported = 422;
  services.message.mockRejectedValueOnce(
    new AuthApiError(unsupported, 'Unsupported', {
      code: 'INTENT_UNSUPPORTED',
    }),
  );
  renderChat();
  expect(
    await screen.findByText(/Gunakan perintah Indonesia yang lengkap/),
  ).toBeOnTheScreen();
  expect(screen.getByTestId('planner-input')).toHaveDisplayValue('');
  expect(screen.getByText(plannerCommand)).toBeOnTheScreen();
  expect(screen.queryByText('TERSIMPAN DI JADWAL ✓')).toBeNull();
  expect(services.confirm).not.toHaveBeenCalled();
});

it('reviews real extracted text before batch parsing and saves only selected server items', async () => {
  services.confirmBatch.mockResolvedValueOnce({
    data: {
      activities: [{ ...plannerSavedFixture, itemId: plannerIds.secondItem }],
      batchId: plannerIds.batch,
    },
    replayed: false,
    success: true,
  });
  renderChat({ media: plannerMediaFixture });
  const review = await screen.findByTestId('planner-review-text');
  expect(review).toHaveDisplayValue(plannerBatchCommand);
  expect(services.batch).not.toHaveBeenCalled();
  fireEvent.press(
    screen.getByRole('button', { name: 'Buat draf dari teks yang ditinjau' }),
  );
  expect(
    await screen.findByRole('checkbox', { name: 'Kuliah' }),
  ).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('checkbox', { name: 'Kuliah' }));
  fireEvent.press(screen.getByRole('button', { name: 'Simpan terpilih (1)' }));
  await waitFor(() => {
    expect(services.confirmBatch).toHaveBeenCalledWith(
      plannerIds.batch,
      [plannerIds.secondItem],
      expect.any(AbortSignal),
    );
  });
  expect(await screen.findByText('TERSIMPAN DI JADWAL ✓')).toBeOnTheScreen();
});

it('requires voice transcript review and supports explicit chat confirmation after parsing', async () => {
  services.extract.mockResolvedValueOnce(plannerCommand);
  renderChat({
    media: {
      ...plannerMediaFixture,
      kind: 'audio',
      mime: 'audio/wav',
      name: 'Voice.wav',
    },
  });
  expect(await screen.findByTestId('planner-review-text')).toHaveDisplayValue(
    plannerCommand,
  );
  expect(services.message).not.toHaveBeenCalled();
  fireEvent.press(
    screen.getByRole('button', { name: 'Buat draf dari teks yang ditinjau' }),
  );
  expect(
    await screen.findByRole('button', { name: 'Simpan ke jadwal' }),
  ).toBeOnTheScreen();
  fireEvent.changeText(screen.getByTestId('planner-input'), 'Oke');
  fireEvent.press(screen.getByRole('button', { name: 'Kirim rencana' }));
  expect(await screen.findByText('TERSIMPAN DI JADWAL ✓')).toBeOnTheScreen();
  expect(services.message).toHaveBeenCalledTimes(1);
});

it('retains unsent text when an exit dialog is cancelled', async () => {
  renderChat();
  expect(await screen.findByText('DRAF AKTIVITAS')).toBeOnTheScreen();
  fireEvent.changeText(screen.getByTestId('planner-input'), 'Masih menulis');
  const prevent = jest.mocked(usePreventRemove).mock.lastCall?.[1];
  act(() => {
    prevent?.({ data: { action: { type: 'GO_BACK' } } } as never);
  });
  fireEvent.press(screen.getByRole('button', { name: 'Batal' }));
  expect(screen.getByTestId('planner-input')).toHaveDisplayValue(
    'Masih menulis',
  );
  expect(navigation.dispatch).not.toHaveBeenCalled();
});
