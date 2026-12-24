/* eslint-disable unicorn/no-null -- The v2 API uses null for a new conversation. */
import type { ConversationTurn, ConversationView } from './conversationV2';
import type {
  PlannerAttachment,
  PlannerBatch,
  PlannerOption,
  PlannerPreview,
  PlannerSource,
  SavedPlan,
} from './schema';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ActivityQueryKey } from '@/hooks/domain/activity/useActivity';
import { AuthApiError } from '@/hooks/domain/auth/authService';
import { useSession } from '@/hooks/domain/auth/session';
import { DashboardQueryKey } from '@/hooks/domain/dashboard/useDashboard';
import { HistoryQueryKey } from '@/hooks/domain/history/useHistory';
import i18n from '@/translations';

import { ConversationV2 } from './conversationV2';
import {
  clearPending,
  newTurnId,
  readPending,
  writePending,
} from './pendingTurn';
import { PlannerServices, plannerTimeZone } from './plannerService';
import { conversationTextSchema } from './schema';

export type PlannerLimitation = 'mixed' | 'overlap' | 'revision';
export type PlannerWorkspace =
  | { batch: PlannerBatch; kind: 'batch' }
  | { kind: 'single'; preview: PlannerPreview; timeZone: string };
type Message = {
  attachment?: PlannerSource['kind'];
  attachmentName?: string;
  id: number | string;
  sender: 'sara' | 'user';
  text: string;
};
type Working = 'confirm' | 'confirmBatch' | 'extract' | 'load' | 'message';
const HISTORY_LIMIT = 101;
const INPUT_ERROR = 422;
const CLIENT_ERROR = 400;
const SERVER_ERROR = 500;
const RATE_LIMIT = 429;
const CONFLICT = 409;

const replyLocale = (): NonNullable<ConversationTurn['locale']> =>
  i18n.language === 'en-EN' ? 'en-EN' : 'id-ID';

export default function usePlanningAgent(initial: {
  conversationId?: string;
  message?: string;
  source?: PlannerSource;
}) {
  const client = useQueryClient();
  const [input, setInput] = useState(initial.message ?? '');
  const [workspace, setWorkspace] = useState<PlannerWorkspace>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [saved, setSaved] = useState<SavedPlan[]>([]);
  const [savedNotice, setSavedNotice] = useState(0);
  const [selection, setSelection] = useState<string[]>([]);
  const [options, setOptions] = useState<PlannerOption[]>([]);
  const [chosen, setChosen] = useState<PlannerOption>();
  const [working, setWorking] = useState<Working>();
  const [error, setError] = useState<AuthApiError>();
  const [review, setReview] = useState<string>();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [acceptedMediaUri, setAcceptedMediaUri] = useState<string>();
  const reviewAttachment = useRef<
    | {
        attachment: PlannerAttachment;
        ownerId: number;
        uri: string;
      }
    | undefined
  >(undefined);
  const [retryBlocked, setRetryBlocked] = useState(false);
  const [expired, setExpired] = useState(false);
  const [limitation, setLimitation] = useState<PlannerLimitation>();
  const [historyLimited, setHistoryLimited] = useState(false);
  const [pendingState, setPendingState] = useState<ConversationTurn>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [initializeAttempt, setInitializeAttempt] = useState(0);
  const thread = useRef<{ id: string; timeZone: string } | undefined>(
    undefined,
  );
  const draftVersion = useRef<number | undefined>(undefined);
  const pending = useRef<ConversationTurn | undefined>(undefined);
  const restoredPending = useRef(false);
  const busy = useRef(false);
  const mounted = useRef(true);
  const sequence = useRef(0);
  const abort = useRef<AbortController | undefined>(undefined);
  const started = useRef(false);

  const apply = useCallback((view: ConversationView, timeZone: string) => {
    const draft = view.draft;
    draftVersion.current = draft?.version;
    setSaved(view.saved);
    setChosen(undefined);
    setOptions(draft?.options ?? []);
    if (!draft) {
      setWorkspace(undefined);
      setSelection([]);
      return;
    }
    if (draft.structuredDraft) {
      setWorkspace({
        kind: 'single',
        preview: {
          conflicts: draft.conflicts,
          expiresAt: draft.expiresAt,
          id: draft.id,
          issues: draft.issues,
          missingFields: draft.missingFields,
          referenceAt: draft.expiresAt,
          state: draft.state,
          structuredDraft: draft.structuredDraft,
        },
        timeZone,
      });
      setSelection([]);
    } else {
      setWorkspace({
        batch: {
          activities: view.items,
          expiresAt: draft.expiresAt,
          id: draft.id,
          referenceAt: draft.expiresAt,
          state:
            draft.state === 'CONFIRMED'
              ? 'CONFIRMED'
              : draft.state === 'EXPIRED'
                ? 'EXPIRED'
                : 'PENDING',
          timeZone,
        },
        kind: 'batch',
      });
      setSelection(
        view.items
          .filter(
            (item) =>
              item.state === 'READY' &&
              item.conflicts.length === 0 &&
              item.conflictingItemIds.length === 0,
          )
          .map((item) => item.itemId),
      );
    }
  }, []);
  const append = useCallback((sender: Message['sender'], text: string) => {
    setMessages((current) => [
      ...current,
      { id: `local-${++sequence.current}`, sender, text },
    ]);
  }, []);
  const load = useCallback(
    async (id: string, signal: AbortSignal) => {
      const session = useSession.getState().session;
      const result = await ConversationV2.detail(id, signal);
      if (signal.aborted || useSession.getState().session !== session) return;
      setLoadFailed(false);
      thread.current = { id, timeZone: result.timeZone };
      apply(result, result.timeZone);
      setHistoryLimited(result.messages.length >= HISTORY_LIMIT);
      setMessages(
        result.messages.map((message) => ({
          id: message.idMessage,
          sender: message.role === 'USER' ? 'user' : 'sara',
          text: message.content.text ?? message.content.reply ?? '',
        })),
      );
    },
    [apply],
  );
  const perform = useCallback(
    async (request: ConversationTurn, retry = false) => {
      if (busy.current) return;
      const session = useSession.getState().session;
      if (session.status !== 'signedIn') return;
      busy.current = true;
      const controller = new AbortController();
      abort.current = controller;
      const current = () =>
        mounted.current &&
        !controller.signal.aborted &&
        useSession.getState().session === session;
      setWorking(
        request.action === 'confirm'
          ? request.confirmation?.itemIds
            ? 'confirmBatch'
            : 'confirm'
          : 'message',
      );
      setError(undefined);
      let accepted = false;
      const displayedId = thread.current?.id;
      const belongsToCurrent =
        request.conversationId === (displayedId ?? null) &&
        (!restoredPending.current || displayedId !== undefined);
      try {
        if (!retry) {
          await writePending(session.user.id, request);
          pending.current = request;
          restoredPending.current = false;
          if (!current()) return;
          setPendingState(request);
          if (request.action === 'message')
            append('user', request.text ?? '[Lampiran]');
        }
        const result = await ConversationV2.turn(request, controller.signal);
        accepted = true;
        if (!current()) return;
        await clearPending();
        pending.current = undefined;
        restoredPending.current = false;
        if (!current()) return;
        setPendingState(undefined);
        const reviewed = reviewAttachment.current;
        if (
          reviewed &&
          request.attachmentIds?.includes(reviewed.attachment.attachmentId)
        ) {
          setAcceptedMediaUri(reviewed.uri);
          reviewAttachment.current = undefined;
          setReview(undefined);
          setReviewOpen(false);
        }
        const zone =
          thread.current?.timeZone ?? request.timeZone ?? plannerTimeZone();
        const retryingOther =
          retry &&
          (!belongsToCurrent ||
            (displayedId !== undefined &&
              displayedId !== result.conversationId));
        if (!retryingOther) {
          thread.current = { id: result.conversationId, timeZone: zone };
          apply(result, zone);
        }
        if (!retry) {
          append('sara', result.reply);
        }
        if (result.saved.length > 0) {
          if (request.action === 'confirm')
            setSavedNotice((count) => count + 1);
          void Promise.all([
            client.invalidateQueries({ queryKey: [ActivityQueryKey.list] }),
            client.invalidateQueries({ queryKey: [ActivityQueryKey.detail] }),
            client.invalidateQueries({
              queryKey: [ActivityQueryKey.reminders],
            }),
            client.invalidateQueries({
              queryKey: [DashboardQueryKey.overview],
            }),
            client.invalidateQueries({
              queryKey: [HistoryQueryKey.timeline],
            }),
          ]);
        }
        if (retry && (!retryingOther || displayedId)) {
          await load(
            displayedId ?? result.conversationId,
            controller.signal,
          ).catch((error: unknown) => {
            if (current()) setLoadFailed(true);
            throw error;
          });
        }
      } catch (error_) {
        if (!current()) return;
        const failure =
          error_ instanceof AuthApiError
            ? error_
            : new AuthApiError(0, 'common_error');
        if (
          !accepted &&
          !pending.current &&
          request.action === 'message' &&
          request.text
        )
          setInput(request.text);
        if (
          !accepted &&
          ((failure.status >= CLIENT_ERROR &&
            failure.status < SERVER_ERROR &&
            failure.status !== RATE_LIMIT) ||
            failure.code === 'CONVERSATION_V2_DISABLED')
        ) {
          await clearPending().catch(() => undefined);
          pending.current = undefined;
          restoredPending.current = false;
          if (!current()) return;
          setPendingState(undefined);
          if (request.action === 'message' && belongsToCurrent) {
            const text = request.text;
            if (text) setInput((value) => value || text);
            if (failure.code === 'ATTACHMENT_NOT_FOUND') {
              reviewAttachment.current = undefined;
              setReview(undefined);
              setReviewOpen(false);
            }
          }
          if (
            request.conversationId &&
            failure.status === CONFLICT &&
            thread.current?.id === request.conversationId
          ) {
            await load(request.conversationId, controller.signal).catch(() => {
              setLoadFailed(true);
            });
          }
        }
        setError(failure);
      } finally {
        busy.current = false;
        if (current()) setWorking(undefined);
      }
    },
    [append, apply, client, load],
  );
  const extract = useCallback(async (source: PlannerSource) => {
    if (busy.current || pending.current) return;
    const session = useSession.getState().session;
    if (session.status !== 'signedIn') return;
    busy.current = true;
    const controller = new AbortController();
    abort.current = controller;
    const current = () =>
      mounted.current &&
      !controller.signal.aborted &&
      useSession.getState().session === session;
    setWorking('extract');
    setError(undefined);
    reviewAttachment.current = undefined;
    setReview(undefined);
    setReviewOpen(false);
    try {
      const attachment = await PlannerServices.attach(
        source,
        controller.signal,
      );
      if (!current()) return;
      reviewAttachment.current = {
        attachment,
        ownerId: session.user.id,
        uri: source.uri,
      };
      setReview(attachment.extractedText);
      setReviewOpen(true);
    } catch (error_) {
      if (current())
        setError(
          error_ instanceof AuthApiError
            ? error_
            : new AuthApiError(0, 'common_error'),
        );
    } finally {
      busy.current = false;
      if (current()) setWorking(undefined);
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    if (!started.current) {
      started.current = true;
      const controller = new AbortController();
      abort.current = controller;
      const initialize = async () => {
        setWorking('load');
        busy.current = true;
        try {
          const session = useSession.getState().session;
          if (session.status !== 'signedIn') return;
          const previous = await readPending(session.user.id);
          if (!mounted.current || controller.signal.aborted) return;
          setLoadFailed(false);
          if (previous) {
            pending.current = previous;
            restoredPending.current = true;
            setPendingState(previous);
            const openId = initial.conversationId;
            if (openId) await load(openId, controller.signal);
            setError(new AuthApiError(0, 'common_error'));
          } else if (initial.conversationId ?? thread.current?.id) {
            const openId = initial.conversationId ?? thread.current?.id;
            if (openId) await load(openId, controller.signal);
          }
        } catch (error_) {
          if (!pending.current) setLoadFailed(true);
          if (mounted.current && !controller.signal.aborted)
            setError(
              error_ instanceof AuthApiError
                ? error_
                : new AuthApiError(0, 'common_error'),
            );
          return;
        } finally {
          busy.current = false;
          if (mounted.current && !controller.signal.aborted)
            setWorking(undefined);
        }
        // The component may have unmounted while the conversation was loading.
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        if (pending.current || !mounted.current || controller.signal.aborted)
          return;
        if (!thread.current && initial.source) void extract(initial.source);
        else if (!thread.current && initial.message?.trim()) {
          const text = initial.message.trim();
          if (conversationTextSchema.safeParse(text).success) {
            setInput('');
            void perform({
              action: 'message',
              clientTurnId: newTurnId(),
              conversationId: null,
              locale: replyLocale(),
              text,
              timeZone: plannerTimeZone(),
            });
          } else
            setError(
              new AuthApiError(INPUT_ERROR, 'common_error', {
                code: 'INVALID_COMMAND',
              }),
            );
        }
      };
      void initialize();
    }
    return () => {
      mounted.current = false;
      abort.current?.abort();
    };
  }, [
    extract,
    initial.conversationId,
    initial.message,
    initial.source,
    initializeAttempt,
    load,
    perform,
  ]);
  const expiresAt =
    workspace?.kind === 'single'
      ? workspace.preview.expiresAt
      : workspace?.batch.expiresAt;
  useEffect(() => {
    setExpired(expiresAt !== undefined && Date.parse(expiresAt) <= Date.now());
    if (!expiresAt) return;
    const timer = setTimeout(
      () => {
        setExpired(true);
      },
      Math.max(0, Date.parse(expiresAt) - Date.now()),
    );
    return () => {
      clearTimeout(timer);
    };
  }, [expiresAt]);
  useEffect(() => {
    const delay = (error?.retryAt ?? 0) - Date.now();
    setRetryBlocked(delay > 0);
    if (delay <= 0) return;
    const timer = setTimeout(() => {
      setRetryBlocked(false);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [error?.retryAt]);
  const state =
    workspace?.kind === 'single'
      ? workspace.preview.state
      : workspace?.batch.state;
  const hasPendingDraft =
    saved.length === 0 && workspace !== undefined && state !== 'CONFIRMED';
  const selectedItems =
    workspace?.kind === 'batch'
      ? workspace.batch.activities.filter((item) =>
          selection.includes(item.itemId),
        )
      : [];
  const selectedConflict = selectedItems.some(
    (item) =>
      item.conflicts.length > 0 ||
      item.state !== 'READY' ||
      item.conflictingItemIds.some((id) => selection.includes(id)),
  );
  const confirmationPending = pendingState?.action === 'confirm';
  const canConfirm =
    !working &&
    !pendingState &&
    !loadFailed &&
    !expired &&
    !error &&
    saved.length === 0 &&
    (workspace?.kind === 'single'
      ? state === 'READY' &&
        (workspace.preview.conflicts.length === 0 || chosen !== undefined)
      : state === 'PENDING' && selection.length > 0 && !selectedConflict);
  const confirm = () => {
    if (!workspace || !thread.current || !draftVersion.current || !canConfirm)
      return;
    const confirmation = {
      draftVersion: draftVersion.current,
      ...(workspace.kind === 'batch'
        ? { itemIds: [...selection] }
        : chosen
          ? { overrides: chosen }
          : {}),
    };
    void perform({
      action: 'confirm',
      clientTurnId: newTurnId(),
      confirmation,
      conversationId: thread.current.id,
      locale: replyLocale(),
    });
  };
  const send = (value: string) => {
    const text = value.trim();
    if (busy.current || pending.current || loadFailed || !text) return;
    if (!conversationTextSchema.safeParse(text).success) {
      setError(
        new AuthApiError(INPUT_ERROR, 'common_error', {
          code: 'INVALID_COMMAND',
        }),
      );
      return;
    }
    setInput((value) => (value.trim() === text ? '' : value));
    void perform({
      action: 'message',
      clientTurnId: newTurnId(),
      conversationId: thread.current?.id ?? null,
      locale: replyLocale(),
      text,
      ...(thread.current ? {} : { timeZone: plannerTimeZone() }),
    });
  };
  return {
    acceptedMediaUri,
    canConfirm,
    canRetry: (!!pendingState || loadFailed) && !working && !retryBlocked,
    choose: (option: PlannerOption) => {
      if (!busy.current && !pending.current) {
        setChosen(option);
        setError(undefined);
      }
    },
    chosen,
    clearError: () => {
      if (!pending.current) setError(undefined);
    },
    clearLimitation: () => {
      setLimitation(undefined);
    },
    closeReview: () => {
      if (!busy.current) setReviewOpen(false);
    },
    composerBlocked: !!pendingState || loadFailed,
    confirm,
    confirmationPending,
    discardReview: () => {
      if (busy.current || pending.current) return;
      reviewAttachment.current = undefined;
      setReview(undefined);
      setReviewOpen(false);
    },
    error,
    expired,
    extract: (source: PlannerSource) => {
      if (busy.current || pending.current || loadFailed || retryBlocked) return;
      const previous = reviewAttachment.current;
      const session = useSession.getState().session;
      if (
        session.status === 'signedIn' &&
        previous?.ownerId === session.user.id &&
        previous.uri === source.uri &&
        Date.parse(previous.attachment.expiresAt) > Date.now() &&
        review !== undefined
      )
        setReviewOpen(true);
      else void extract(source);
    },
    hasPendingDraft,
    historyLimited,
    input,
    limitation,
    messages,
    options,
    pendingOther:
      !!pendingState &&
      ((restoredPending.current && !thread.current) ||
        pendingState.conversationId !== (thread.current?.id ?? null)),
    retry: () => {
      if (pending.current && !retryBlocked) void perform(pending.current, true);
      else if (loadFailed && !busy.current) {
        started.current = false;
        setError(undefined);
        setInitializeAttempt((attempt) => attempt + 1);
      }
    },
    retryBlocked,
    review,
    reviewOpen,
    saved,
    savedNotice,
    selectedConflict,
    selection,
    send,
    setInput,
    setReview,
    showLimitation: (value: PlannerLimitation) => {
      setLimitation(value);
    },
    state,
    submitReview: () => {
      const reviewed = reviewAttachment.current;
      const caption = input.trim();
      const session = useSession.getState().session;
      if (
        session.status !== 'signedIn' ||
        reviewed?.ownerId !== session.user.id ||
        review === undefined ||
        busy.current ||
        pending.current ||
        loadFailed ||
        !conversationTextSchema.safeParse(review).success ||
        (caption && !conversationTextSchema.safeParse(caption).success)
      )
        return false;
      if (Date.parse(reviewed.attachment.expiresAt) <= Date.now()) {
        reviewAttachment.current = undefined;
        setReview(undefined);
        setReviewOpen(false);
        setError(
          new AuthApiError(INPUT_ERROR, 'common_error', {
            code: 'ATTACHMENT_NOT_FOUND',
          }),
        );
        return false;
      }
      const text = review.trim();
      const attachmentId = reviewed.attachment.attachmentId;
      setReviewOpen(false);
      setInput((value) => (value.trim() === caption ? '' : value));
      void perform({
        action: 'message',
        attachmentIds: [attachmentId],
        ...(text === reviewed.attachment.extractedText
          ? {}
          : {
              attachmentReviews: [{ attachmentId, extractedText: text }],
            }),
        clientTurnId: newTurnId(),
        conversationId: thread.current?.id ?? null,
        locale: replyLocale(),
        ...(caption ? { text: caption } : {}),
        ...(thread.current ? {} : { timeZone: plannerTimeZone() }),
      });
      return true;
    },
    toggle: (id: string) => {
      if (!busy.current && !pending.current)
        setSelection((value) =>
          value.includes(id)
            ? value.filter((item) => item !== id)
            : [...value, id],
        );
    },
    working,
    workspace,
  };
}
