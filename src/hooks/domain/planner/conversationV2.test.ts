/* eslint-disable unicorn/no-null -- Match the API. */
import { requestWithAuth } from '@/hooks/domain/auth/session';

import { plannerIds, plannerPreviewFixture } from '@/tests/fixtures/plannerApi';

import { ConversationV2 } from './conversationV2';

jest.mock('@/hooks/domain/auth/session', () => ({
  requestWithAuth: jest.fn(),
}));
const request = jest.mocked(requestWithAuth);
const PAGE_SIZE = 20;

it('parses a v2 turn and sends the supplied idempotency key unchanged', async () => {
  const body = {
    action: 'message' as const,
    clientTurnId: plannerIds.firstItem,
    conversationId: null,
    locale: 'id-ID' as const,
    text: 'Oke',
    timeZone: 'Asia/Jakarta',
  };
  request.mockResolvedValueOnce({
    data: {
      conversationId: plannerIds.conversation,
      draft: { ...plannerPreviewFixture(), options: [], version: 1 },
      items: [],
      replayed: false,
      reply: 'Silakan tinjau',
      saved: [],
      serverTime: new Date().toISOString(),
      status: 'draft_ready',
      turnId: plannerIds.firstItem,
    },
    success: true,
  });
  await expect(ConversationV2.turn(body)).resolves.toMatchObject({
    draft: { version: 1 },
    reply: 'Silakan tinjau',
  });
  expect(request).toHaveBeenCalledWith(
    'v2/ai/conversation',
    expect.objectContaining({ json: body, method: 'post' }),
  );
});

it('rejects malformed saved data rather than reporting success', async () => {
  request.mockResolvedValueOnce({
    data: {
      conversationId: plannerIds.conversation,
      draft: null,
      items: [],
      replayed: false,
      reply: 'saved',
      saved: [{}],
      serverTime: new Date().toISOString(),
      status: 'saved',
      turnId: plannerIds.firstItem,
    },
    success: true,
  });
  await expect(
    ConversationV2.turn({
      action: 'confirm',
      clientTurnId: plannerIds.firstItem,
      confirmation: { draftVersion: 1 },
      conversationId: plannerIds.conversation,
    }),
  ).rejects.toMatchObject({ code: 'INVALID_PLANNER_RESPONSE' });
});

it('loads a page of conversation summaries using the server pagination', async () => {
  const now = new Date().toISOString();
  request.mockResolvedValueOnce({
    data: [
      {
        createdAt: now,
        idConversation: plannerIds.conversation,
        timeZone: 'Asia/Jakarta',
        title: 'Belajar',
        updatedAt: now,
      },
    ],
    pagination: { count: 1, limit: PAGE_SIZE, offset: PAGE_SIZE },
    success: true,
  });
  await expect(ConversationV2.list(PAGE_SIZE)).resolves.toMatchObject({
    data: [{ idConversation: plannerIds.conversation, title: 'Belajar' }],
    pagination: { count: 1, offset: PAGE_SIZE },
  });
  expect(request).toHaveBeenCalledWith(
    'v2/ai/conversations',
    expect.objectContaining({
      method: 'get',
      searchParams: { limit: PAGE_SIZE, offset: PAGE_SIZE },
    }),
  );
});

it('deletes an owned conversation through the authenticated V2 endpoint', async () => {
  request.mockResolvedValueOnce(undefined);
  await expect(
    ConversationV2.delete(plannerIds.conversation),
  ).resolves.toBeUndefined();
  expect(request).toHaveBeenCalledWith(
    `v2/ai/conversations/${plannerIds.conversation}`,
    expect.objectContaining({ method: 'delete' }),
  );
});

it('rejects an unexpected delete response instead of reporting success', async () => {
  request.mockResolvedValueOnce({ success: false });
  await expect(
    ConversationV2.delete(plannerIds.conversation),
  ).rejects.toMatchObject({
    code: 'INVALID_PLANNER_RESPONSE',
  });
});
