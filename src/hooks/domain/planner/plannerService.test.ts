/* eslint-disable unicorn/no-null -- The API uses null for its concurrency token. */
import { FileSystem } from 'react-native-file-access';

import { requestWithAuth } from '@/hooks/domain/auth/session';

import {
  plannerBatchCommand,
  plannerBatchFixture,
  plannerCommand,
  plannerIds,
  plannerMediaFixture,
  plannerPreviewFixture,
  plannerSavedFixture,
} from '@/tests/fixtures/plannerApi';

import { PlannerServices } from './plannerService';

jest.mock('@/hooks/domain/auth/session', () => ({
  requestWithAuth: jest.fn(),
}));
const request = jest.mocked(requestWithAuth);
const file = {
  read: jest.spyOn(FileSystem, 'readFile'),
  stat: jest.spyOn(FileSystem, 'stat'),
};
beforeEach(() => {
  jest.clearAllMocks();
});

it('creates a conversation and submits a complete command with an explicit concurrency token', async () => {
  const conversation = {
    activeInterpretationId: null,
    idConversation: plannerIds.conversation,
    timeZone: 'Asia/Jakarta',
  };
  request.mockResolvedValueOnce({
    data: {
      ...conversation,
    },
    success: true,
  });
  await expect(
    PlannerServices.create(plannerCommand, 'Asia/Jakarta'),
  ).resolves.toMatchObject({ idConversation: plannerIds.conversation });
  const preview = plannerPreviewFixture();
  request.mockResolvedValueOnce({
    data: {
      activeInterpretationId: preview.id,
      conversationId: plannerIds.conversation,
      preview,
    },
    success: true,
  });
  await expect(
    PlannerServices.message(plannerIds.conversation, null, plannerCommand),
  ).resolves.toMatchObject({ preview });
  expect(request).toHaveBeenLastCalledWith(
    `ai/conversations/${plannerIds.conversation}/messages`,
    expect.objectContaining({
      json: { expectedInterpretationId: null, text: plannerCommand },
      method: 'post',
    }),
  );
});
it('only accepts a real matching single confirmation result, including idempotent replay', async () => {
  const data = {
    ...plannerSavedFixture,
    interpretationId: plannerIds.interpretation,
  };
  request.mockResolvedValueOnce({ data, replayed: true, success: true });
  await expect(
    PlannerServices.confirm(plannerIds.interpretation),
  ).resolves.toMatchObject({ data, replayed: true });
  expect(request).toHaveBeenLastCalledWith(
    `ai/interpretations/${plannerIds.interpretation}/confirm`,
    expect.objectContaining({ json: {}, method: 'post' }),
  );
  request.mockResolvedValueOnce({
    data: { ...data, interpretationId: plannerIds.nextInterpretation },
    replayed: false,
    success: true,
  });
  await expect(
    PlannerServices.confirm(plannerIds.interpretation),
  ).rejects.toMatchObject({ code: 'INVALID_PLANNER_RESPONSE' });
});
it('uses the unsaved interpretation conflict endpoint and passes both chosen timestamps on confirmation', async () => {
  const option = {
    reminderTriggerAt: '2030-01-02T03:15:00Z',
    waktuMulai: '2030-01-02T03:30:00Z',
  };
  request.mockResolvedValueOnce({
    data: {
      advisory: true,
      conflicts: [],
      interpretationId: plannerIds.interpretation,
      options: [option],
    },
    success: true,
  });
  await expect(
    PlannerServices.conflicts(plannerIds.interpretation),
  ).resolves.toMatchObject({ options: [option] });
  request.mockResolvedValueOnce({
    data: {
      ...plannerSavedFixture,
      interpretationId: plannerIds.interpretation,
    },
    replayed: false,
    success: true,
  });
  await PlannerServices.confirm(plannerIds.interpretation, option);
  expect(request).toHaveBeenLastCalledWith(
    `ai/interpretations/${plannerIds.interpretation}/confirm`,
    expect.objectContaining({ json: { overrides: option } }),
  );
});
it('parses a real batch and confirms exactly the selected item IDs', async () => {
  request.mockResolvedValueOnce({ data: plannerBatchFixture(), success: true });
  await PlannerServices.batch(plannerBatchCommand, 'Asia/Jakarta');
  expect(request).toHaveBeenLastCalledWith(
    'ai/batch/parse',
    expect.objectContaining({
      json: {
        locale: 'id-ID',
        text: plannerBatchCommand,
        timeZone: 'Asia/Jakarta',
      },
    }),
  );
  const data = {
    activities: [{ ...plannerSavedFixture, itemId: plannerIds.secondItem }],
    batchId: plannerIds.batch,
  };
  request.mockResolvedValueOnce({ data, replayed: false, success: true });
  await expect(
    PlannerServices.confirmBatch(plannerIds.batch, [plannerIds.secondItem]),
  ).resolves.toMatchObject({ data });
  expect(request).toHaveBeenLastCalledWith(
    `ai/batch/interpretations/${plannerIds.batch}/confirm`,
    expect.objectContaining({
      json: { items: [{ itemId: plannerIds.secondItem }] },
    }),
  );
  request.mockResolvedValueOnce({ data, replayed: true, success: true });
  await expect(
    PlannerServices.confirmBatch(plannerIds.batch, [plannerIds.firstItem]),
  ).rejects.toMatchObject({ code: 'INVALID_PLANNER_RESPONSE' });
});
it.each([
  { kind: 'document', mime: 'application/pdf', path: 'document/extract' },
  { kind: 'image', mime: 'image/png', path: 'image/extract' },
  { kind: 'audio', mime: 'audio/wav', path: 'audio/transcribe' },
] as const)(
  'uploads $kind as raw binary, not multipart or base64 JSON',
  async ({ kind, mime, path }) => {
    const bytes = Buffer.from('raw-file');
    file.stat.mockResolvedValueOnce({
      filename: 'clip',
      lastModified: 0,
      path: '/cache/file',
      size: bytes.length,
      type: 'file',
    });
    file.read.mockResolvedValueOnce(bytes.toString('base64'));
    const text = plannerCommand;
    request.mockResolvedValueOnce({
      data:
        kind === 'audio'
          ? { durationSeconds: 2, fitsPlanner: true, language: 'id', text }
          : {
              extractedText: text,
              requiresReview: true,
              sourceType: kind === 'image' ? 'IMAGE' : 'DOCUMENT',
            },
      success: true,
    });
    await expect(
      PlannerServices.extract({ ...plannerMediaFixture, kind, mime }),
    ).resolves.toBe(text);
    const options = request.mock.lastCall?.[1];
    expect(request.mock.lastCall?.[0]).toBe(`ai/${path}`);
    expect(options?.contentType).toBe(mime);
    expect(options?.json).toBeUndefined();
    expect(options?.body).toBeInstanceOf(ArrayBuffer);
    expect(new Uint8Array(options?.body ?? new ArrayBuffer(0))).toEqual(
      new Uint8Array(bytes),
    );
  },
);
it('rejects malformed responses and oversized files instead of inventing a successful result', async () => {
  request.mockResolvedValueOnce({ data: {}, success: true });
  await expect(
    PlannerServices.confirm(plannerIds.interpretation),
  ).rejects.toMatchObject({ code: 'INVALID_PLANNER_RESPONSE' });
  file.stat.mockResolvedValueOnce({
    filename: 'huge',
    lastModified: 0,
    path: '/cache/file',
    size: 6_000_000,
    type: 'file',
  });
  await expect(
    PlannerServices.extract(plannerMediaFixture),
  ).rejects.toMatchObject({ code: 'MEDIA_TOO_LARGE' });
  expect(file.read).not.toHaveBeenCalled();
});

it.each([
  { kind: 'image', mime: 'image/jpeg', sourceType: 'IMAGE' },
  { kind: 'document', mime: 'application/pdf', sourceType: 'DOCUMENT' },
  { kind: 'audio', mime: 'audio/wav', sourceType: 'VOICE' },
] as const)(
  'uploads $kind to the v2 attachment endpoint as original bytes',
  async ({ kind, mime, sourceType }) => {
    const bytes = Buffer.from('original file');
    file.stat.mockResolvedValueOnce({
      filename: 'clip',
      lastModified: 0,
      path: '/cache/file',
      size: bytes.length,
      type: 'file',
    });
    file.read.mockResolvedValueOnce(bytes.toString('base64'));
    const attachment = {
      attachmentId: plannerIds.firstItem,
      expiresAt: plannerPreviewFixture().expiresAt,
      extractedText: plannerCommand,
      requiresReview: true,
      sourceType,
    };
    request.mockResolvedValueOnce({ data: attachment, success: true });
    await expect(
      PlannerServices.attach({ ...plannerMediaFixture, kind, mime }),
    ).resolves.toEqual(attachment);
    expect(request.mock.lastCall?.[0]).toBe('v2/ai/attachments');
    const options = request.mock.lastCall?.[1];
    expect(options?.contentType).toBe(mime);
    expect(options?.json).toBeUndefined();
    expect(new Uint8Array(options?.body ?? new ArrayBuffer(0))).toEqual(
      new Uint8Array(bytes),
    );
  },
);
