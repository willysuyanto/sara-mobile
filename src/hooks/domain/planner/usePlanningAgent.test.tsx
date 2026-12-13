/* eslint-disable unicorn/no-null -- Match the API. */
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import { useSession } from '@/hooks/domain/auth/session';

import {
  plannerCommand,
  plannerIds,
  plannerMediaFixture,
  plannerPreviewFixture,
  plannerSavedFixture,
} from '@/tests/fixtures/plannerApi';
import TestAppWrapper from '@/tests/TestAppWrapper';

import { ConversationV2 } from './conversationV2';
import { clearPending, readPending, writePending } from './pendingTurn';
import { PlannerServices } from './plannerService';
import usePlanningAgent from './usePlanningAgent';

jest.mock('./conversationV2', () => ({
  ConversationV2: { detail: jest.fn(), list: jest.fn(), turn: jest.fn() },
}));
jest.mock('./pendingTurn', () => ({
  clearPending: jest.fn(),
  newTurnId: jest.fn(() => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  readPending: jest.fn(),
  writePending: jest.fn(),
}));
jest.mock('./plannerService', () => ({
  PlannerServices: { extract: jest.fn() },
  plannerTimeZone: () => 'Asia/Jakarta',
}));
const service = jest.mocked(ConversationV2);
const HISTORY_LIMIT = 101;
const OVERSIZED_LENGTH = 501;
const SERVICE_UNAVAILABLE = 503;
const preview = () => ({
  ...plannerPreviewFixture(),
  options: [],
  state: 'READY' as const,
  version: 1,
});
const response = () => ({
  conversationId: plannerIds.conversation,
  draft: preview(),
  items: [],
  replayed: false,
  reply: 'Periksa draf ini',
  saved: [],
  serverTime: new Date().toISOString(),
  status: 'draft_ready' as const,
  turnId: plannerIds.firstItem,
});
const detail = () => ({
  ...response(),
  createdAt: new Date().toISOString(),
  idConversation: plannerIds.conversation,
  messages: [],
  timeZone: 'Asia/Jakarta',
  title: 'Belajar',
  updatedAt: new Date().toISOString(),
});
beforeEach(() => {
  jest.clearAllMocks();
  useSession.setState({
    session: {
      status: 'signedIn',
      user: { email: 'jane@example.test', id: 1, name: 'Jane' },
    },
  });
  jest.mocked(readPending).mockResolvedValue(undefined);
  jest.mocked(writePending).mockResolvedValue(undefined);
  jest.mocked(clearPending).mockResolvedValue(undefined);
  service.turn.mockResolvedValue(response());
  service.detail.mockResolvedValue(detail());
});
afterEach(() => {
  useSession.setState(useSession.getInitialState());
});

it('sends contextual messages and only saves after explicit confirmation', async () => {
  const { result } = renderHook(
    () => usePlanningAgent({ message: plannerCommand }),
    { wrapper: TestAppWrapper },
  );
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  expect(service.turn).toHaveBeenCalledWith(
    expect.objectContaining({
      action: 'message',
      conversationId: null,
      locale: 'id-ID',
      text: plannerCommand,
      timeZone: 'Asia/Jakarta',
    }),
    expect.anything(),
  );
  expect(result.current.saved).toEqual([]);
  act(() => {
    result.current.send('Oke');
  });
  await waitFor(() => {
    expect(service.turn).toHaveBeenCalledTimes(2);
  });
  expect(service.turn).toHaveBeenLastCalledWith(
    expect.objectContaining({
      action: 'message',
      conversationId: plannerIds.conversation,
      text: 'Oke',
    }),
    expect.anything(),
  );
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  service.turn.mockResolvedValueOnce({
    ...response(),
    saved: [plannerSavedFixture],
    status: 'saved',
  });
  act(() => {
    result.current.confirm();
  });
  await waitFor(() => {
    expect(result.current.saved).toEqual([plannerSavedFixture]);
  });
  expect(service.turn).toHaveBeenLastCalledWith(
    expect.objectContaining({
      action: 'confirm',
      confirmation: { draftVersion: 1 },
      conversationId: plannerIds.conversation,
    }),
    expect.anything(),
  );
});

it('retries the exact stored turn after a lost response', async () => {
  service.turn.mockRejectedValueOnce(new AuthApiError(0, 'common_error'));
  const { result } = renderHook(
    () => usePlanningAgent({ message: plannerCommand }),
    { wrapper: TestAppWrapper },
  );
  await waitFor(() => {
    expect(result.current.canRetry).toBe(true);
  });
  const request = service.turn.mock.calls[0][0];
  expect(writePending).toHaveBeenCalledWith(1, request);
  act(() => {
    result.current.retry();
  });
  await waitFor(() => {
    expect(service.turn).toHaveBeenCalledTimes(2);
  });
  expect(service.turn.mock.calls[1][0]).toEqual(request);
  await waitFor(() => {
    expect(result.current.canRetry).toBe(false);
  });
  expect(clearPending).toHaveBeenCalled();
});

it('restores input when the backend reports v2 is disabled', async () => {
  service.turn.mockRejectedValueOnce(
    new AuthApiError(SERVICE_UNAVAILABLE, 'common_error', {
      code: 'CONVERSATION_V2_DISABLED',
    }),
  );
  const { result } = renderHook(
    () => usePlanningAgent({ message: plannerCommand }),
    { wrapper: TestAppWrapper },
  );
  await waitFor(() => {
    expect(result.current.error?.code).toBe('CONVERSATION_V2_DISABLED');
  });
  expect(result.current.input).toBe(plannerCommand);
  expect(result.current.canRetry).toBe(false);
  expect(clearPending).toHaveBeenCalled();
});

it('loads a conversation and warns when the server returns its history limit', async () => {
  service.detail.mockResolvedValueOnce({
    ...detail(),
    messages: Array.from({ length: HISTORY_LIMIT }, (_, index) => ({
      content: { text: 'pesan' },
      createdAt: new Date().toISOString(),
      idMessage: String(index),
      role: 'USER' as const,
    })),
  });
  const { result } = renderHook(
    () => usePlanningAgent({ conversationId: plannerIds.conversation }),
    { wrapper: TestAppWrapper },
  );
  await waitFor(() => {
    expect(result.current.historyLimited).toBe(true);
  });
  expect(result.current.messages).toHaveLength(HISTORY_LIMIT);
  expect(result.current.canConfirm).toBe(true);
});

it('requires extracted text to be reviewed and refuses oversized text', async () => {
  jest
    .mocked(PlannerServices.extract)
    .mockResolvedValue('x'.repeat(OVERSIZED_LENGTH));
  const { result } = renderHook(
    () =>
      usePlanningAgent({
        message: 'Catatan tambahan',
        source: plannerMediaFixture,
      }),
    { wrapper: TestAppWrapper },
  );
  await waitFor(() => {
    expect(result.current.reviewOpen).toBe(true);
  });
  act(() => {
    expect(result.current.submitReview()).toBe(false);
  });
  expect(service.turn).not.toHaveBeenCalled();
  act(() => {
    result.current.setReview('Buat jadwal belajar besok');
  });
  act(() => {
    expect(result.current.submitReview()).toBe(true);
  });
  expect(result.current.input).toBe('Catatan tambahan');
  await waitFor(() => {
    expect(service.turn).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'message',
        text: 'Buat jadwal belajar besok',
      }),
      expect.anything(),
    );
  });
});

it('opens the requested conversation while an earlier turn awaits retry', async () => {
  const previous = {
    action: 'message' as const,
    clientTurnId: plannerIds.firstItem,
    conversationId: plannerIds.nextInterpretation,
    text: plannerCommand,
  };
  jest.mocked(readPending).mockResolvedValueOnce(previous);
  const { result } = renderHook(
    () => usePlanningAgent({ conversationId: plannerIds.conversation }),
    { wrapper: TestAppWrapper },
  );
  await waitFor(() => {
    expect(result.current.pendingOther).toBe(true);
  });
  expect(service.detail).toHaveBeenCalledWith(
    plannerIds.conversation,
    expect.anything(),
  );
  expect(result.current.composerBlocked).toBe(true);
  act(() => {
    result.current.retry();
  });
  await waitFor(() => {
    expect(result.current.pendingOther).toBe(false);
  });
  expect(service.turn).toHaveBeenCalledWith(previous, expect.anything());
  expect(service.detail).toHaveBeenLastCalledWith(
    plannerIds.conversation,
    expect.anything(),
  );
});

it('does not send a pending request after the account changes', async () => {
  let finish: (() => void) | undefined;
  jest.mocked(writePending).mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  renderHook(() => usePlanningAgent({ message: plannerCommand }), {
    wrapper: TestAppWrapper,
  });
  await waitFor(() => {
    expect(writePending).toHaveBeenCalled();
  });
  await act(async () => {
    useSession.setState({
      session: {
        status: 'signedIn',
        user: { email: 'other@example.test', id: 2, name: 'Other' },
      },
    });
    finish?.();
    await Promise.resolve();
  });
  expect(service.turn).not.toHaveBeenCalled();
});
