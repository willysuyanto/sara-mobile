# Planning Agent: one conversational endpoint

> Historical proposal: the implemented v2 endpoint is
> `POST /api/v2/ai/conversation`. See the
> [v2 backend handoff](planning-agent-v2-backend-handoff.md) for current mobile
> integration gaps and the linked backend guide for the deployed contract.

## Proposal

Replace the client-facing split between `/ai/parse`, `/ai/interpretations`,
`/ai/conversations/{id}/messages`, `/ai/conversations/{id}/revise`, and
`/ai/batch/*` with **one endpoint** that accepts a conversation turn and returns
the assistant reply plus whatever state the turn produced.

The client should not decide whether a message is a creation, revision,
clarification, batch, or free chat. The server owns conversation context and
routing. Confirmation stays **explicit and deterministic**; the LLM may propose a
draft but must never perform a write on its own.

## Endpoint

`POST /api/ai/conversation` — JSON, `Authorization: Bearer <JWT>`.

### Request

```json
{
  "conversationId": "uuid | null",
  "clientTurnId": "uuid",
  "action": "message | confirm",
  "text": "Ubah ke jam 19.00",
  "timeZone": "Asia/Jakarta",
  "locale": "id-ID",
  "attachmentIds": ["uuid"],
  "confirmation": {
    "draftVersion": 4,
    "itemIds": ["uuid"],
    "overrides": {
      "waktuMulai": "2030-01-02T12:00:00Z",
      "reminderTriggerAt": "2030-01-02T11:30:00Z"
    },
    "allowOverlap": false
  }
}
```

| Field            | Rule                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| `conversationId` | `null` creates a conversation and returns its ID.                                                            |
| `clientTurnId`   | Idempotency key. Repeating the same turn returns the original result.                                        |
| `action`         | `message` for text, revisions, clarification replies, free chat, and attachment turns. `confirm` for writes. |
| `text`           | 4–500 characters. Optional when `attachmentIds` is present.                                                  |
| `attachmentIds`  | References already-uploaded files. Binary upload remains a separate transport endpoint.                      |
| `confirmation`   | Required only for `confirm`. Must include the current draft version.                                         |

### Response

```json
{
  "conversationId": "uuid",
  "turnId": "uuid",
  "reply": "Sudah kuperbarui ke 19.00. Perlu kusimpan?",
  "status": "draft_ready",
  "draft": {
    "version": 4,
    "expiresAt": "2030-01-01T10:15:00Z",
    "structuredDraft": {
      "namaAktivitas": "Belajar algoritma",
      "waktuMulai": "2030-01-02T12:00:00Z",
      "reminderTriggerAt": "2030-01-02T11:30:00Z",
      "idKegiatan": null,
      "catatan": "Bawa buku"
    },
    "missingFields": [],
    "issues": [],
    "conflicts": [],
    "options": []
  },
  "items": [],
  "saved": [],
  "serverTime": "2030-01-01T10:00:00Z"
}
```

| Field    | Meaning                                                                                                    |
| -------- | ---------------------------------------------------------------------------------------------------------- |
| `reply`  | Assistant copy for the turn. Always present, including free chat and errors that are not transport errors. |
| `status` | `draft_ready`, `needs_clarification`, `awaiting_confirmation`, `saved`, `informational`, or `unsupported`. |
| `draft`  | One draft, or `null` when the turn has none.                                                               |
| `items`  | Multi-draft items. The server may return both `draft` and `items` when several sources are involved.       |
| `saved`  | Real Activity/Reminder results after confirmation.                                                         |
| `status` | Drives UI state; the client must not infer readiness or success from prose.                                |

## Server flow

1. Load and lock the conversation; reject stale version or turn conflicts.
2. Build a **bounded** model context: recent turns, active draft, user timezone,
   current local time. Never resend the full history.
3. The LLM returns a typed envelope: `{ reply, intent, draftPatch, newDraft }`.
   Reject output outside the schema.
4. Normalize dates, apply the patch, validate required fields, and recompute
   conflicts. Persist a new immutable draft version.
5. A message never creates activities.
6. `confirm` skips the LLM. It validates ownership, draft version, expiry,
   selection, reminders, and conflicts under the existing owner lock, then writes
   Activity/Reminder/History transactionally.
7. Revisions are messages. “19.00”, “ubah pengingat 30 menit”, “catatan: bawa slide”
   apply to the active draft.
8. “Oke” resolves to `awaiting_confirmation`; the client sends a separate
   `confirm`, or the endpoint accepts an explicit confirm turn.
9. Idempotency:
   - repeated `clientTurnId` returns the stored result;
   - repeated confirmation with the same payload returns `replayed: true`;
   - stale draft versions return a typed conflict.

## Attachments

Keep binary upload separate (`POST /api/ai/attachments`) so this JSON endpoint stays
JSON. The upload returns an `attachmentId` plus reviewable extracted text; the turn
references the IDs. Voice, image, PDF, and text then share the same conversational
result shape.

## Router rules

The deterministic server layer, not the model, decides:

- whether an action is `create`, `revise`, `clarify`, `chat`, or `unsupported`;
- whether the user is confirming or asking something else;
- whether the draft is stale or expired;
- whether a conflict can be saved.

The LLM only extracts intent and proposes copy/draft changes. It never authorizes
a save, never bypasses validation, and never sees another account’s data.

## Migration

1. Implement the turn endpoint as an adapter over the existing services.
2. Keep `/parse`, `/interpretations`, `/conversations/messages`, `/revise`, and
   `/batch/*` internal or deprecated rather than removing them immediately.
3. Switch mobile reads/writes behind a feature flag and compare draft output.
4. Retire the split endpoints once confirmation, clarification, attachments, and
   stale-turn recovery match current behavior.

## Acceptance criteria

- One request covers: new conversation, complete command, clarification reply,
  contextual revision, free chat, attachment-derived drafts, and confirmation.
- Draft creation, revision, confirmation, and replay are transactional and
  idempotent.
- No duplicate Activity is created when a response is lost and the client retries.
- The client never builds scheduling facts, alternative times, or saved Activity IDs
  locally.
- Errors are typed (`code`, `message`, `retryAfter`) and never return partial
  success.
- Confirmation with a stale draft version, expired draft, or changed selection is
  rejected without writes.
- Conflict overrides are explicit and audited; the LLM cannot produce them.
- Context is bounded, and history is not sent unbounded to any provider.

## Open decisions

- Whether `confirm` shares this endpoint (`action: "confirm"`) or gets a separate
  write route. Sharing reduces client branching; separating keeps write permissions
  easier to audit.
- Whether `allowOverlap` is a product feature at all. If yes, its UI copy and audit
  attribution must be defined before implementation.
- Retention and privacy policy for conversation turns, attachments, and extracted
  text.
- Supported language scope. The current parser is Indonesian-only; the contract
  should state that explicitly rather than implying free-form multilingual chat.
