/* eslint-disable unicorn/no-null -- Exercise API concurrency tokens. */
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { AuthApiError } from '@/hooks/domain/auth/authService';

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

import { PlannerServices } from './plannerService';
import usePlanningAgent from './usePlanningAgent';

jest.mock('./plannerService', () => ({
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
const services = jest.mocked(PlannerServices);
const option = {
  reminderTriggerAt: '2030-01-02T03:15:00Z',
  waktuMulai: '2030-01-02T03:30:00Z',
};
const conflict = {
  idAktivitas: 99,
  namaAktivitas: 'Real existing meeting',
  status: 'TO DO',
  waktuMulai: '2030-01-02T03:00:00Z',
  waktuSelesai: '2030-01-02T04:00:00Z',
};
const defaultInitial: Parameters<typeof usePlanningAgent>[0] = {
  message: plannerCommand,
};
const renderAgent = (
  initial: Parameters<typeof usePlanningAgent>[0] = defaultInitial,
) => renderHook(() => usePlanningAgent(initial), { wrapper: TestAppWrapper });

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
  services.conflicts.mockResolvedValue({
    advisory: true,
    conflicts: [conflict],
    interpretationId: plannerIds.interpretation,
    options: [option],
  });
  services.extract.mockResolvedValue(plannerBatchCommand);
});
afterEach(() => {
  testQueryClient.clear();
  jest.useRealTimers();
});

it('gets a real preview before enabling save, and only displays saved data after confirmation', async () => {
  const { result } = renderAgent();
  expect(result.current.saved).toEqual([]);
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  expect(services.create).toHaveBeenCalledWith(
    plannerCommand,
    'Asia/Jakarta',
    expect.any(AbortSignal),
  );
  expect(services.message).toHaveBeenCalledWith(
    plannerIds.conversation,
    null,
    plannerCommand,
    expect.any(AbortSignal),
  );
  expect(services.confirm).not.toHaveBeenCalled();
  act(() => {
    result.current.confirm();
  });
  await waitFor(() => {
    expect(result.current.saved).toEqual([
      expect.objectContaining(plannerSavedFixture),
    ]);
  });
  expect(services.confirm).toHaveBeenCalledTimes(1);
  expect(testQueryClient.isFetching()).toBe(0);
});

it('clears the composer as soon as a valid chat is sent', async () => {
  const { result } = renderAgent({});
  act(() => {
    result.current.setInput(plannerCommand);
  });
  act(() => {
    result.current.send(plannerCommand);
  });
  expect(result.current.input).toBe('');
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
});

it('routes explicit Oke to confirmation, never to the language parser', async () => {
  const { result } = renderAgent();
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  act(() => {
    result.current.send('Oke!');
  });
  await waitFor(() => {
    expect(result.current.saved).toHaveLength(1);
  });
  expect(services.message).toHaveBeenCalledTimes(1);
  expect(services.confirm).toHaveBeenCalledTimes(1);
});

it('does not fabricate revisions or allow a conflict override', async () => {
  services.message.mockResolvedValueOnce({
    activeInterpretationId: plannerIds.interpretation,
    conversationId: plannerIds.conversation,
    preview: plannerPreviewFixture({ conflicts: [conflict] }),
  });
  const { result } = renderAgent();
  await waitFor(() => {
    expect(result.current.options).toHaveLength(1);
  });
  act(() => {
    result.current.confirm();
  });
  expect(result.current.limitation).toBe('overlap');
  expect(services.confirm).not.toHaveBeenCalled();
  act(() => {
    result.current.send('Ubah ke jam 19.00');
  });
  expect(result.current.limitation).toBe('revision');
  expect(services.message).toHaveBeenCalledTimes(1);
  expect(result.current.saved).toEqual([]);
});

it('preserves a failed message and reconciles an accepted-but-lost turn before resubmitting', async () => {
  services.message.mockRejectedValueOnce(new AuthApiError(0, 'Offline'));
  const { result } = renderAgent();
  await waitFor(() => {
    expect(result.current.error?.status).toBe(0);
  });
  expect(result.current.input).toBe('');
  expect(result.current.messages.at(-1)).toMatchObject({
    sender: 'user',
    text: plannerCommand,
  });
  services.conversation.mockResolvedValueOnce({
    activeDraft: plannerPreviewFixture(),
    activeInterpretationId: plannerIds.interpretation,
    idConversation: plannerIds.conversation,
    messages: [
      {
        content: { text: plannerCommand, type: 'COMMAND' },
        idMessage: '1',
        role: 'USER',
      },
    ],
    timeZone: 'Asia/Jakarta',
  });
  act(() => {
    result.current.retry();
  });
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  expect(services.message).toHaveBeenCalledTimes(1);
  expect(
    result.current.messages.filter((message) => message.sender === 'user'),
  ).toHaveLength(1);
});

it('replays the exact frozen confirmation after a timeout and rejects edits while the outcome is unknown', async () => {
  services.confirm.mockRejectedValueOnce(new AuthApiError(0, 'Timeout'));
  const { result } = renderAgent();
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  act(() => {
    result.current.confirm();
  });
  await waitFor(() => {
    expect(result.current.error?.status).toBe(0);
  });
  expect(result.current.confirmationPending).toBe(true);
  act(() => {
    result.current.choose(option);
    result.current.send('Jadwalkan kegiatan lain besok pukul 19.00');
  });
  expect(result.current.chosen).toBeUndefined();
  services.confirm.mockResolvedValueOnce({
    data: {
      ...plannerSavedFixture,
      interpretationId: plannerIds.interpretation,
    },
    replayed: true,
    success: true,
  });
  act(() => {
    result.current.retry();
  });
  await waitFor(() => {
    expect(result.current.saved).toHaveLength(1);
  });
  expect(services.confirm.mock.calls.map((call) => call.slice(0, 2))).toEqual([
    [plannerIds.interpretation, undefined],
    [plannerIds.interpretation, undefined],
  ]);
  expect(services.message).toHaveBeenCalledTimes(1);
});

const CONFLICT_STATUS = 409;
const RATE_LIMIT_STATUS = 429;

it('rechecks a confirmation conflict and sends both timestamps for a server-provided alternative', async () => {
  services.confirm.mockRejectedValueOnce(
    new AuthApiError(CONFLICT_STATUS, 'Conflict', {
      code: 'SCHEDULE_CONFLICT',
    }),
  );
  const { result } = renderAgent();
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  act(() => {
    result.current.confirm();
  });
  await waitFor(() => {
    expect(result.current.options).toEqual([option]);
  });
  act(() => {
    result.current.choose(option);
  });
  expect(result.current.canConfirm).toBe(true);
  act(() => {
    result.current.confirm();
  });
  await waitFor(() => {
    expect(result.current.saved).toHaveLength(1);
  });
  expect(services.confirm).toHaveBeenLastCalledWith(
    plannerIds.interpretation,
    option,
    expect.any(AbortSignal),
  );
});

it('keeps clarification drafts unsaved and accepts a new complete command with the current token', async () => {
  services.message.mockResolvedValueOnce({
    activeInterpretationId: plannerIds.interpretation,
    conversationId: plannerIds.conversation,
    preview: plannerPreviewFixture({
      issues: ['Sebutkan waktu.'],
      missingFields: ['waktuMulai'],
      state: 'NEEDS_CLARIFICATION',
    }),
  });
  const { result } = renderAgent();
  await waitFor(() => {
    expect(result.current.state).toBe('NEEDS_CLARIFICATION');
  });
  act(() => {
    result.current.confirm();
  });
  expect(services.confirm).not.toHaveBeenCalled();
  act(() => {
    result.current.send(plannerCommand);
  });
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  expect(services.message).toHaveBeenLastCalledWith(
    plannerIds.conversation,
    plannerIds.interpretation,
    plannerCommand,
    expect.any(AbortSignal),
  );
});

it('requires extracted-text review and only confirms selected batch items', async () => {
  services.confirmBatch.mockResolvedValueOnce({
    data: {
      activities: [{ ...plannerSavedFixture, itemId: plannerIds.secondItem }],
      batchId: plannerIds.batch,
    },
    replayed: false,
    success: true,
  });
  const { result } = renderAgent({ source: plannerMediaFixture });
  await waitFor(() => {
    expect(result.current.reviewOpen).toBe(true);
  });
  expect(result.current.review).toBe(plannerBatchCommand);
  expect(services.batch).not.toHaveBeenCalled();
  expect(services.create).not.toHaveBeenCalled();
  act(() => {
    result.current.closeReview();
  });
  expect(result.current.review).toBe(plannerBatchCommand);
  act(() => {
    result.current.extract(plannerMediaFixture);
  });
  expect(result.current.reviewOpen).toBe(true);
  expect(services.extract).toHaveBeenCalledTimes(1);
  act(() => {
    result.current.submitReview();
  });
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  act(() => {
    result.current.toggle(plannerIds.firstItem);
  });
  act(() => {
    result.current.confirm();
  });
  await waitFor(() => {
    expect(result.current.saved).toHaveLength(1);
  });
  expect(services.confirmBatch).toHaveBeenCalledWith(
    plannerIds.batch,
    [plannerIds.secondItem],
    expect.any(AbortSignal),
  );
});

it('blocks selected batch items that conflict with one another, without changing the preview', async () => {
  const batch = plannerBatchFixture();
  batch.activities[0].conflictingItemIds = [plannerIds.secondItem];
  batch.activities[1].conflictingItemIds = [plannerIds.firstItem];
  services.batch.mockResolvedValueOnce(batch);
  const { result } = renderAgent({ source: plannerMediaFixture });
  await waitFor(() => {
    expect(result.current.reviewOpen).toBe(true);
  });
  act(() => {
    result.current.submitReview();
  });
  await waitFor(() => {
    expect(result.current.state).toBe('PENDING');
  });
  expect(result.current.selectedConflict).toBe(true);
  expect(result.current.canConfirm).toBe(false);
  act(() => {
    result.current.toggle(plannerIds.secondItem);
  });
  expect(result.current.canConfirm).toBe(true);
  expect(services.confirmBatch).not.toHaveBeenCalled();
});

it('expires drafts locally and never silently shifts their dates', async () => {
  jest.useFakeTimers();
  const { result } = renderAgent();
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  const original = result.current.workspace;
  const expiry = 900_001;
  act(() => {
    jest.advanceTimersByTime(expiry);
  });
  expect(result.current.expired).toBe(true);
  act(() => {
    result.current.confirm();
  });
  expect(services.confirm).not.toHaveBeenCalled();
  expect(result.current.workspace).toEqual(original);
});

it('honors Retry-After without automatic retries', async () => {
  jest.useFakeTimers();
  const delay = 60_000;
  services.message.mockRejectedValueOnce(
    new AuthApiError(RATE_LIMIT_STATUS, 'Rate limit', {
      retryAt: Date.now() + delay,
    }),
  );
  const { result } = renderAgent();
  await waitFor(() => {
    expect(result.current.error?.status).toBe(RATE_LIMIT_STATUS);
  });
  expect(result.current.canRetry).toBe(false);
  act(() => {
    result.current.retry();
  });
  expect(services.message).toHaveBeenCalledTimes(1);
  act(() => {
    jest.advanceTimersByTime(delay);
  });
  expect(result.current.canRetry).toBe(true);
  expect(services.message).toHaveBeenCalledTimes(1);
});

it('allows a fresh command after saving and does not carry the previous success into a new draft', async () => {
  const { result } = renderAgent();
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  act(() => {
    result.current.confirm();
  });
  await waitFor(() => {
    expect(result.current.saved).toHaveLength(1);
  });
  services.message.mockResolvedValueOnce({
    activeInterpretationId: plannerIds.nextInterpretation,
    conversationId: plannerIds.conversation,
    preview: plannerPreviewFixture({ id: plannerIds.nextInterpretation }),
  });
  act(() => {
    result.current.send(plannerCommand);
  });
  await waitFor(() => {
    expect(result.current.saved).toHaveLength(0);
  });
  expect(result.current.canConfirm).toBe(true);
  expect(services.create).toHaveBeenCalledTimes(1);
});

it('aborts on unmount and never renders a late network response as success', async () => {
  let finish:
    | ((turn: Awaited<ReturnType<typeof PlannerServices.message>>) => void)
    | undefined;
  services.message.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const { result, unmount } = renderAgent();
  await waitFor(() => {
    expect(services.message).toHaveBeenCalledTimes(1);
  });
  const signal = services.message.mock.calls[0][3];
  unmount();
  expect(signal?.aborted).toBe(true);
  await act(async () => {
    finish?.({
      activeInterpretationId: plannerIds.interpretation,
      conversationId: plannerIds.conversation,
      preview: plannerPreviewFixture(),
    });
    await Promise.resolve();
  });
  expect(result.current.saved).toEqual([]);
});
