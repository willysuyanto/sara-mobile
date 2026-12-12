/* eslint-disable unicorn/no-null -- Conversation concurrency tokens use API null. */
import type {
  ConfirmOverrides,
  PlannerBatch,
  PlannerOption,
  PlannerPreview,
  PlannerSource,
  SavedPlan,
} from './schema';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ActivityQueryKey } from '@/hooks/domain/activity/useActivity';
import type { AuthApiError as ApiError } from '@/hooks/domain/auth/authService';
import { AuthApiError } from '@/hooks/domain/auth/authService';
import { useSession } from '@/hooks/domain/auth/session';
import { DashboardQueryKey } from '@/hooks/domain/dashboard/useDashboard';

import { PlannerServices, plannerTimeZone } from './plannerService';
import { batchCommandSchema, commandSchema } from './schema';

export type PlannerLimitation = 'mixed' | 'overlap' | 'revision';
export type PlannerWorkspace =
  | { batch: PlannerBatch; kind: 'batch' }
  | { kind: 'single'; preview: PlannerPreview; timeZone: string };
type Pending =
  | { expected: null | string; kind: 'message'; text: string }
  | { id: string; itemIds: string[]; kind: 'confirmBatch' }
  | { id: string; kind: 'confirm'; overrides?: ConfirmOverrides }
  | { kind: 'batch'; text: string }
  | { kind: 'extract'; source: PlannerSource };
type Turn = {
  attachment?: PlannerSource['kind'];
  attachmentName?: string;
  id: number;
  sender: 'sara' | 'user';
  text: string;
};
const INVALID_INPUT_STATUS = 422;
const CONFLICT_STATUS = 409;
const CONFIRMATIONS = new Set([
  'ok',
  'oke',
  'oke simpan',
  'oke simpan jadwalnya ya',
  'save',
  'save all',
  'simpan',
  'simpan semua',
  'ya',
  'ya simpan',
  'yes',
]);

export default function usePlanningAgent(initial: {
  message?: string;
  source?: PlannerSource;
}) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [input, setInput] = useState(initial.message ?? '');
  const [workspace, setWorkspace] = useState<PlannerWorkspace>();
  const [messages, setMessages] = useState<Turn[]>([]);
  const [saved, setSaved] = useState<SavedPlan[]>([]);
  const [selection, setSelection] = useState<string[]>([]);
  const [options, setOptions] = useState<PlannerOption[]>([]);
  const [chosen, setChosen] = useState<PlannerOption>();
  const [working, setWorking] = useState<Pending['kind']>();
  const [error, setError] = useState<ApiError>();
  const [expired, setExpired] = useState(false);
  const [review, setReview] = useState<string>();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewSource, setReviewSource] = useState<string>();
  const [retryBlocked, setRetryBlocked] = useState(false);
  const [reviewMode, setReviewMode] = useState<'batch' | 'single'>('single');
  const [limitation, setLimitation] = useState<PlannerLimitation>();
  const thread = useRef<
    { active: null | string; id: string; timeZone: string } | undefined
  >(undefined);
  const pending = useRef<Pending | undefined>(undefined);
  const busy = useRef(false);
  const mounted = useRef(true);
  const controller = useRef<AbortController | undefined>(undefined);
  const started = useRef(false);
  const sequence = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);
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

  const addTurn = useCallback(
    (sender: Turn['sender'], text: string, source?: PlannerSource) => {
      const id = ++sequence.current;
      setMessages((current) => [
        ...current,
        {
          attachment: source?.kind,
          attachmentName: source?.name,
          id,
          sender,
          text,
        },
      ]);
    },
    [],
  );
  const applySingle = useCallback(
    (preview: PlannerPreview, timeZone: string) => {
      setWorkspace({
        kind: 'single',
        preview,
        timeZone: preview.timeZone ?? timeZone,
      });
      setSelection([]);
      setOptions([]);
      setChosen(undefined);
      if (thread.current) thread.current.active = preview.id;
      if (preview.state === 'CONFIRMED' && preview.result)
        setSaved([preview.result]);
      else setSaved([]);
    },
    [],
  );

  const perform = useCallback(
    async (operation: Pending, recovering = false) => {
      if (busy.current || (error?.retryAt ?? 0) > Date.now()) return;
      busy.current = true;
      const abort = new AbortController();
      controller.current = abort;
      const session = useSession.getState().session;
      const current = () =>
        mounted.current &&
        !abort.signal.aborted &&
        useSession.getState().session === session;
      pending.current = operation;
      setWorking(operation.kind);
      setError(undefined);
      if (!recovering) {
        if (operation.kind === 'message' || operation.kind === 'batch')
          addTurn('user', operation.text);
        else if (operation.kind === 'extract')
          addTurn('user', t('planning.api.mediaMessage'), operation.source);
        else addTurn('user', t('planning.confirmReply'));
      }
      try {
        switch (operation.kind) {
          case 'batch': {
            const batch = await PlannerServices.batch(
              operation.text,
              plannerTimeZone(),
              abort.signal,
            );
            if (!current()) return;
            setWorkspace({ batch, kind: 'batch' });
            setSaved([]);
            setOptions([]);
            setChosen(undefined);
            setSelection(
              batch.activities
                .filter(
                  (item) =>
                    item.state === 'READY' && item.conflicts.length === 0,
                )
                .map((item) => item.itemId),
            );
            setInput((value) => (value.trim() === operation.text ? '' : value));
            addTurn(
              'sara',
              t('planning.api.batchReady', { count: batch.activities.length }),
            );

            break;
          }
          case 'extract': {
            const text = await PlannerServices.extract(
              operation.source,
              abort.signal,
            );
            if (!current()) return;
            setReview(text);
            setReviewSource(operation.source.uri);
            setReviewOpen(true);
            setReviewMode(
              operation.source.kind === 'audio' ? 'single' : 'batch',
            );

            break;
          }
          case 'message': {
            let conversation = thread.current;
            if (!conversation) {
              const created = await PlannerServices.create(
                operation.text,
                plannerTimeZone(),
                abort.signal,
              );
              if (!current()) return;
              conversation = {
                active: created.activeInterpretationId,
                id: created.idConversation,
                timeZone: created.timeZone,
              };
              thread.current = conversation;
            }
            let preview: PlannerPreview | undefined;
            if (recovering) {
              const live = await PlannerServices.conversation(
                conversation.id,
                abort.signal,
              );
              if (!current()) return;
              if (live.activeInterpretationId !== operation.expected) {
                let lastUserText: string | undefined;
                for (const message of live.messages) {
                  if (message.role === 'USER')
                    lastUserText = message.content.text;
                }
                if (lastUserText !== operation.text || !live.activeDraft) {
                  if (live.activeDraft)
                    applySingle(live.activeDraft, live.timeZone);
                  throw new AuthApiError(CONFLICT_STATUS, 'common_error', {
                    code: 'STALE_DRAFT',
                  });
                }
                preview = live.activeDraft;
              }
            }
            if (!preview) {
              const turn = await PlannerServices.message(
                conversation.id,
                operation.expected,
                operation.text,
                abort.signal,
              );
              preview = turn.preview;
            }
            if (!current()) return;
            applySingle(preview, conversation.timeZone);
            setInput((value) => (value.trim() === operation.text ? '' : value));
            addTurn(
              'sara',
              t(
                preview.state === 'NEEDS_CLARIFICATION'
                  ? 'planning.api.clarify'
                  : preview.state === 'CONFIRMED'
                    ? 'planning.api.saved'
                    : 'planning.messages.draft.assistant',
              ),
            );
            if (preview.state === 'READY' && preview.conflicts.length > 0) {
              const conflict = await PlannerServices.conflicts(
                preview.id,
                abort.signal,
              );
              if (!current()) return;
              setOptions(conflict.options);
            }

            break;
          }
          default: {
            const result =
              operation.kind === 'confirm'
                ? await PlannerServices.confirm(
                    operation.id,
                    operation.overrides,
                    abort.signal,
                  )
                : await PlannerServices.confirmBatch(
                    operation.id,
                    operation.itemIds,
                    abort.signal,
                  );
            if (!current()) return;
            const plans =
              'activities' in result.data
                ? result.data.activities
                : [result.data];
            setSaved(plans);
            setInput((value) =>
              CONFIRMATIONS.has(
                value
                  .toLowerCase()
                  .replaceAll(/[!,.]+/g, '')
                  .trim(),
              )
                ? ''
                : value,
            );
            addTurn('sara', t('planning.api.saved', { count: plans.length }));
            void Promise.all([
              client.invalidateQueries({ queryKey: [ActivityQueryKey.list] }),
              client.invalidateQueries({ queryKey: [ActivityQueryKey.detail] }),
              client.invalidateQueries({
                queryKey: [ActivityQueryKey.reminders],
              }),
              client.invalidateQueries({
                queryKey: [DashboardQueryKey.overview],
              }),
            ]);
          }
        }
        if (current()) pending.current = undefined;
      } catch (error_) {
        if (!current()) return;
        const failure =
          error_ instanceof AuthApiError
            ? error_
            : new AuthApiError(0, 'common_error');
        setError(failure);
        if (failure.code === 'STALE_DRAFT') pending.current = undefined;
        if (
          operation.kind === 'confirm' &&
          failure.code === 'SCHEDULE_CONFLICT'
        ) {
          pending.current = undefined;
          setChosen(undefined);
          try {
            const conflict = await PlannerServices.conflicts(
              operation.id,
              abort.signal,
            );
            if (current()) {
              setOptions(conflict.options);
              setWorkspace((value) =>
                value?.kind === 'single'
                  ? {
                      ...value,
                      preview: {
                        ...value.preview,
                        conflicts: conflict.conflicts,
                      },
                    }
                  : value,
              );
            }
          } catch {
            /* Preserve the original confirmation failure when refreshing alternatives fails. */
          }
        } else if (
          operation.kind === 'confirm' &&
          ['DRAFT_EXPIRED', 'DRAFT_NOT_READY', 'DRAFT_SUPERSEDED'].includes(
            failure.code ?? '',
          )
        ) {
          pending.current = undefined;
          try {
            const live = await PlannerServices.interpretation(
              operation.id,
              abort.signal,
            );
            if (current())
              applySingle(live, thread.current?.timeZone ?? plannerTimeZone());
          } catch {
            /* The draft stays unsaved; retry remains explicit. */
          }
        }
      } finally {
        busy.current = false;
        if (current()) setWorking(undefined);
      }
    },
    [addTurn, applySingle, client, error?.retryAt, t],
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (initial.source)
      void perform({ kind: 'extract', source: initial.source });
    else if (initial.message?.trim()) {
      if (commandSchema.safeParse(initial.message).success) {
        setInput('');
        void perform({
          expected: null,
          kind: 'message',
          text: initial.message.trim(),
        });
      } else {
        setError(
          new AuthApiError(INVALID_INPUT_STATUS, 'common_error', {
            code: 'INVALID_COMMAND',
          }),
        );
      }
    }
  }, [initial.message, initial.source, perform]);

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
  const confirmationPending =
    pending.current?.kind === 'confirm' ||
    pending.current?.kind === 'confirmBatch';
  const canConfirm =
    !working &&
    !expired &&
    !error &&
    saved.length === 0 &&
    (workspace?.kind === 'single'
      ? state === 'READY' &&
        (workspace.preview.conflicts.length === 0 || chosen !== undefined)
      : state === 'PENDING' && selection.length > 0 && !selectedConflict);

  const confirm = () => {
    if (!workspace || busy.current) return;
    if (
      workspace.kind === 'single' &&
      workspace.preview.conflicts.length > 0 &&
      !chosen
    ) {
      setLimitation('overlap');
      return;
    }
    if (!canConfirm) return;
    void perform(
      workspace.kind === 'single'
        ? { id: workspace.preview.id, kind: 'confirm', overrides: chosen }
        : {
            id: workspace.batch.id,
            itemIds: [...selection],
            kind: 'confirmBatch',
          },
    );
  };
  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy.current || confirmationPending) return;
    const isConfirmation = CONFIRMATIONS.has(
      trimmed
        .toLowerCase()
        .replaceAll(/[!,.]+/g, '')
        .trim(),
    );
    if (saved.length > 0 && isConfirmation) {
      setInput('');
      return;
    }
    if (hasPendingDraft && isConfirmation) {
      setInput('');
      confirm();
      return;
    }
    if (
      hasPendingDraft &&
      !expired &&
      state !== 'EXPIRED' &&
      state !== 'SUPERSEDED' &&
      !(
        workspace.kind === 'single' &&
        workspace.preview.state === 'NEEDS_CLARIFICATION'
      )
    ) {
      setLimitation('revision');
      return;
    }
    if (!commandSchema.safeParse(trimmed).success) {
      setError(
        new AuthApiError(INVALID_INPUT_STATUS, 'common_error', {
          code: 'INVALID_COMMAND',
        }),
      );
      return;
    }
    setInput('');
    void perform({
      expected: thread.current?.active ?? null,
      kind: 'message',
      text: trimmed,
    });
  };
  return {
    canConfirm,
    canRetry: pending.current !== undefined && !working && !retryBlocked,
    choose: (option: PlannerOption) => {
      if (!busy.current && !confirmationPending) {
        setChosen(option);
        setError(undefined);
        pending.current = undefined;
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
    confirm,
    confirmationPending,
    error,
    expired,
    extract: (source: PlannerSource) => {
      if (!busy.current && !confirmationPending) {
        if (reviewSource === source.uri && review !== undefined)
          setReviewOpen(true);
        else void perform({ kind: 'extract', source });
      }
    },
    hasPendingDraft,
    input,
    limitation,
    messages,
    options,
    retry: () => {
      if (pending.current) void perform(pending.current, true);
    },
    retryBlocked,
    review,
    reviewMode,
    reviewOpen,
    saved,
    selectedConflict,
    selection,
    send,
    setInput,
    setReview,
    setReviewMode,
    showLimitation: (value: PlannerLimitation) => {
      setLimitation(value);
    },
    state,
    submitReview: () => {
      if (review === undefined || busy.current || confirmationPending)
        return false;
      if (
        hasPendingDraft &&
        !expired &&
        state !== 'EXPIRED' &&
        state !== 'SUPERSEDED'
      ) {
        setLimitation('mixed');
        return false;
      }
      const schema =
        reviewMode === 'batch' ? batchCommandSchema : commandSchema;
      if (!schema.safeParse(review).success) {
        setError(
          new AuthApiError(INVALID_INPUT_STATUS, 'common_error', {
            code: 'INVALID_COMMAND',
          }),
        );
        return false;
      }
      const text = review.trim();
      setReviewOpen(false);
      void perform(
        reviewMode === 'batch'
          ? { kind: 'batch', text }
          : { expected: thread.current?.active ?? null, kind: 'message', text },
      );
      return true;
    },
    toggle: (id: string) => {
      if (!busy.current && !confirmationPending) {
        setError(undefined);
        setSelection((value) =>
          value.includes(id)
            ? value.filter((item) => item !== id)
            : [...value, id],
        );
      }
    },
    working,
    workspace,
  };
}
