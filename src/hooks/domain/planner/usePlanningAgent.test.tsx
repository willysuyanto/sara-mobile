/* eslint-disable unicorn/no-null -- Match the API. */
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { AuthApiError } from '@/hooks/domain/auth/authService';
import { useSession } from '@/hooks/domain/auth/session';
import { HistoryQueryKey } from '@/hooks/domain/history/useHistory';
import i18n from '@/translations';

import {
  plannerCommand,
  plannerIds,
  plannerMediaFixture,
  plannerPreviewFixture,
  plannerSavedFixture,
} from '@/tests/fixtures/plannerApi';
import TestAppWrapper, { testQueryClient } from '@/tests/TestAppWrapper';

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
  PlannerServices: { attach: jest.fn() },
  plannerTimeZone: () => 'Asia/Jakarta',
}));
const service = jest.mocked(ConversationV2);
const HISTORY_LIMIT = 101;
const OVERSIZED_LENGTH = 4097;
const LONG_LENGTH = 4096;
const ATTACHMENT_NOT_FOUND = 404;
const attachmentFixture = () => ({
  attachmentId: plannerIds.firstItem,
  expiresAt: plannerPreviewFixture().expiresAt,
  extractedText: 'Agenda rapat besok',
  requiresReview: true as const,
  sourceType: 'DOCUMENT' as const,
});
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
  testQueryClient.setQueryData([HistoryQueryKey.timeline], []);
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
    expect(
      testQueryClient.getQueryState([HistoryQueryKey.timeline])?.isInvalidated,
    ).toBe(true);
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

it('preserves caption and submits edited OCR separately from the attachment ID', async () => {
  jest
    .mocked(PlannerServices.attach)
    .mockResolvedValueOnce(attachmentFixture());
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
    result.current.setReview('x'.repeat(OVERSIZED_LENGTH));
  });
  act(() => {
    expect(result.current.submitReview()).toBe(false);
  });
  expect(service.turn).not.toHaveBeenCalled();
  const reviewed = 'x'.repeat(LONG_LENGTH);
  act(() => {
    result.current.setReview(reviewed);
  });
  act(() => {
    expect(result.current.submitReview()).toBe(true);
  });
  await waitFor(() => {
    expect(result.current.acceptedMediaUri).toBe(plannerMediaFixture.uri);
  });
  expect(service.turn).toHaveBeenCalledWith(
    expect.objectContaining({
      action: 'message',
      attachmentIds: [plannerIds.firstItem],
      attachmentReviews: [
        { attachmentId: plannerIds.firstItem, extractedText: reviewed },
      ],
      text: 'Catatan tambahan',
    }),
    expect.anything(),
  );
  expect(result.current.saved).toEqual([]);
});

it('sends unedited attachment without caption or redundant OCR and retries the exact turn', async () => {
  jest
    .mocked(PlannerServices.attach)
    .mockResolvedValueOnce(attachmentFixture());
  service.turn.mockRejectedValueOnce(
    new AuthApiError(SERVICE_UNAVAILABLE, 'common_error', {
      code: 'NLP_TIMEOUT',
    }),
  );
  const { result } = renderHook(
    () => usePlanningAgent({ source: plannerMediaFixture }),
    { wrapper: TestAppWrapper },
  );
  await waitFor(() => {
    expect(result.current.reviewOpen).toBe(true);
  });
  act(() => {
    expect(result.current.submitReview()).toBe(true);
  });
  await waitFor(() => {
    expect(result.current.canRetry).toBe(true);
  });
  const request = service.turn.mock.calls[0][0];
  expect(request.attachmentIds).toEqual([plannerIds.firstItem]);
  expect(request.attachmentReviews).toBeUndefined();
  expect(request.text).toBeUndefined();
  expect(result.current.acceptedMediaUri).toBeUndefined();
  act(() => {
    result.current.retry();
  });
  await waitFor(() => {
    expect(result.current.acceptedMediaUri).toBe(plannerMediaFixture.uri);
  });
  expect(service.turn.mock.calls[1][0]).toEqual(request);
  expect(PlannerServices.attach).toHaveBeenCalledTimes(1);
});

it('restores caption and allows a new upload on an expired attachment error', async () => {
  jest.mocked(PlannerServices.attach).mockResolvedValue(attachmentFixture());
  service.turn.mockRejectedValueOnce(
    new AuthApiError(ATTACHMENT_NOT_FOUND, 'common_error', {
      code: 'ATTACHMENT_NOT_FOUND',
    }),
  );
  const { result } = renderHook(
    () =>
      usePlanningAgent({ message: 'Jam 5 sore', source: plannerMediaFixture }),
    { wrapper: TestAppWrapper },
  );
  await waitFor(() => {
    expect(result.current.reviewOpen).toBe(true);
  });
  act(() => {
    expect(result.current.submitReview()).toBe(true);
  });
  await waitFor(() => {
    expect(result.current.error?.code).toBe('ATTACHMENT_NOT_FOUND');
  });
  expect(result.current.input).toBe('Jam 5 sore');
  expect(result.current.acceptedMediaUri).toBeUndefined();
  expect(result.current.canRetry).toBe(false);
  act(() => {
    result.current.extract(plannerMediaFixture);
  });
  await waitFor(() => {
    expect(PlannerServices.attach).toHaveBeenCalledTimes(2);
  });
});

it('accepts short Indonesian replies and long agenda messages', async () => {
  const { result } = renderHook(() => usePlanningAgent({ message: 'Iya' }), {
    wrapper: TestAppWrapper,
  });
  await waitFor(() => {
    expect(result.current.canConfirm).toBe(true);
  });
  expect(service.turn).toHaveBeenCalledWith(
    expect.objectContaining({ action: 'message', text: 'Iya' }),
    expect.anything(),
  );
  act(() => {
    result.current.send('x'.repeat(LONG_LENGTH));
  });
  await waitFor(() => {
    expect(service.turn).toHaveBeenCalledTimes(2);
  });
  expect(service.turn).toHaveBeenLastCalledWith(
    expect.objectContaining({ text: 'x'.repeat(LONG_LENGTH) }),
    expect.anything(),
  );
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

it('uses the selected language on new turns without modifying the pending payload', async () => {
  await i18n.changeLanguage('en-EN');
  try {
    const { result } = renderHook(
      () => usePlanningAgent({ message: plannerCommand }),
      { wrapper: TestAppWrapper },
    );
    await waitFor(() => {
      expect(result.current.canConfirm).toBe(true);
    });
    expect(service.turn).toHaveBeenCalledWith(
      expect.objectContaining({ locale: 'en-EN', text: plannerCommand }),
      expect.anything(),
    );
    act(() => {
      result.current.confirm();
    });
    await waitFor(() => {
      expect(service.turn).toHaveBeenLastCalledWith(
        expect.objectContaining({ action: 'confirm', locale: 'en-EN' }),
        expect.anything(),
      );
    });
  } finally {
    await act(async () => {
      await i18n.changeLanguage('id-ID');
    });
  }
});

it('keeps a new chat empty while recovering an unrelated earlier turn', async () => {
  const previous = {
    action: 'message' as const,
    clientTurnId: plannerIds.firstItem,
    conversationId: plannerIds.conversation,
    text: plannerCommand,
  };
  jest.mocked(readPending).mockResolvedValueOnce(previous);
  const { result } = renderHook(() => usePlanningAgent({}), {
    wrapper: TestAppWrapper,
  });
  await waitFor(() => {
    expect(result.current.canRetry).toBe(true);
  });
  expect(result.current.pendingOther).toBe(true);
  expect(result.current.messages).toEqual([]);
  expect(service.detail).not.toHaveBeenCalled();
  act(() => {
    result.current.retry();
  });
  await waitFor(() => {
    expect(result.current.composerBlocked).toBe(false);
  });
  expect(result.current.messages).toEqual([]);
  expect(result.current.workspace).toBeUndefined();
  act(() => {
    result.current.send('Rencana baru');
  });
  await waitFor(() => {
    expect(service.turn).toHaveBeenLastCalledWith(
      expect.objectContaining({ conversationId: null, text: 'Rencana baru' }),
      expect.anything(),
    );
  });
});

it('does not reopen a previously unsent new conversation in a fresh chat', async () => {
  const previous = {
    action: 'message' as const,
    clientTurnId: plannerIds.firstItem,
    conversationId: null,
    text: plannerCommand,
  };
  jest.mocked(readPending).mockResolvedValueOnce(previous);
  const { result } = renderHook(
    () => usePlanningAgent({ message: 'Rencana baru' }),
    { wrapper: TestAppWrapper },
  );
  await waitFor(() => {
    expect(result.current.canRetry).toBe(true);
  });
  expect(result.current.pendingOther).toBe(true);
  act(() => {
    result.current.retry();
  });
  await waitFor(() => {
    expect(result.current.composerBlocked).toBe(false);
  });
  expect(service.turn).toHaveBeenCalledWith(previous, expect.anything());
  expect(result.current.messages).toEqual([]);
  expect(result.current.workspace).toBeUndefined();
  expect(result.current.input).toBe('Rencana baru');
  expect(service.detail).not.toHaveBeenCalled();
  act(() => {
    result.current.send('Rencana baru');
  });
  await waitFor(() => {
    expect(service.turn).toHaveBeenLastCalledWith(
      expect.objectContaining({ conversationId: null, text: 'Rencana baru' }),
      expect.anything(),
    );
  });
});
