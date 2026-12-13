# Planning Agent backend handoff

> This document describes the earlier v1 integration. See the
> [v2 backend handoff](planning-agent-v2-backend-handoff.md) for current gaps.

## Decision and scope

Preserve the approved nine-state Planning Agent flow. Revision API integration is
deferred, not removed from the intended product. Do not replace contextual
revision with client-side language parsing or fake successful edits.

This mobile slice installs native file/photo selection, foreground WAV recording,
permission handling, local attachment review, and safe cache cleanup. It also
connects the supported Planning APIs: conversation messages, interpretation reads,
conflict alternatives, single/batch confirmation, and image/PDF/voice processing.
Chat revision stays deferred. Saving despite a conflict and combining pending
drafts from different sources remain backend gaps, so the UI shows explicit
limitations rather than faking those paths. The development scenario picker remains
an explicit fixture review tool and never runs in the normal send path.

## References and evidence

- [Deployed reference](https://sara-api.duckdns.org/api#group-nlp)
- [OpenAPI](https://github.com/ryanazryan/sara-backend/blob/main/docs/api/SARA_OpenAPI_v1.yaml)
- [Conversation contract](https://github.com/ryanazryan/sara-backend/blob/main/docs/AI_CONVERSATION_V1.md)
- [Conversation controller](https://github.com/ryanazryan/sara-backend/blob/main/src/controllers/conversation.controller.ts)
- [NLP controller](https://github.com/ryanazryan/sara-backend/blob/main/src/controllers/nlp.controller.ts)
- [Batch controller](https://github.com/ryanazryan/sara-backend/blob/main/src/controllers/nlp-batch.controller.ts)

Reviewed against the deployed documentation and linked `main` contracts in
December 2026. Some older per-module documents describe earlier PRs; they are not
proof of current deployment behavior. Authenticated live flows and provider
configuration were not tested in this analysis.

## Backend gaps and acceptance criteria

### 1. Explicit save despite conflict — required

The design offers **Tetap simpan**. NLP confirmation currently always rejects an
overlapping schedule with `409 SCHEDULE_CONFLICT`; there is no approved override
field. Normal Activity CRUD must not be used to bypass interpretation confirmation.

- Provide an explicit user-approved conflict policy on confirmation.
- Recheck current conflicts under the existing owner lock; define what happens
  when new conflicts appear after the user reviewed the warning.
- Include the policy in confirmation hashing/replay and audit attribution.
- Save activity, reminder, history, and confirmation result atomically.
- Test concurrent confirmation, identical replay, changed replay, and foreign IDs.

Unsaved-draft alternatives are already covered by
`GET /api/ai/interpretations/{id}/conflicts`. Use this instead of Smart Assistance's
existing-activity suggestion endpoint. No activity should be created just to get
alternative times.

### 2. Mixed-source pending drafts — required for the complete flow

The UI keeps earlier drafts when a user adds a photo/PDF. A conversation currently
has one active single interpretation; batches are separate resources. One batch's
confirmation endpoint cannot atomically save a selection spanning those resources.

- Define a conversation/workspace association for pending drafts from each source.
- Preserve earlier drafts when new input is added; keep stable resource/item IDs.
- Define one atomic combined-selection confirmation, or an explicit transaction
  boundary and recoverable partial-result contract agreed with mobile.
- Do not silently discard unselected drafts; document their post-confirm state.
- Clarify the 10-item batch limit when several sources are combined.
- Test mixed single/batch selection, intra-selection conflicts, timeout recovery,
  and identical confirmation replay.

### 3. Natural-language input coverage — required

Conversation `/messages` accepts complete explicit Indonesian creation commands,
not arbitrary replies. The deterministic intent guard runs before optional Gemini
processing. Approved suggestion phrases without a creation verb may be rejected.
Natural reminder offsets are not currently extracted into the required trigger
time; a reminder request can resolve to the activity start instead.

- Accept the approved suggestion phrases or agree an explicit, visible command
  format; do not silently invent scheduling facts on mobile.
- Resolve explicit 15/30-minute reminder offsets correctly.
- Distinguish explicitly supplied notes from the activity title; preserve existing
  notes and the privacy rule for data sent to external providers.
- Document supported language and date/time expressions. English UI localization
  is not equivalent to English command support.
- Return ambiguity/missing fields instead of guessing a date, timezone or reminder.

### 4. Contextual single-draft revision — deferred

Current `/revise` supports structured overrides. It does not interpret **Pukul
10.00**, **Ubah ke jam 19.00**, or **30 menit sebelumnya** against the active draft.

- Accept contextual text plus the current expected interpretation ID.
- Preserve unchanged name, date, notes, timezone, and reminder relationship.
- Return a new validated immutable preview without creating an activity.
- Reject stale requests and confirmation of superseded drafts.
- Preserve the intended absolute date across midnight and expiry recovery; do not
  silently reinterpret an old **besok** against a new reference day.

### 5. Batch-item revision — deferred

Batch confirmation accepts explicit corrections, but there is no separate
persisted revision/validation endpoint before saving, nor contextual item editing.

- Target a stable item ID, not only a visual row index.
- Support explicit corrections and the approved **Ubah jadwal ke-1** interaction.
- Return an updated preview, readiness, conflicts, and stale-write protection.
- Preserve sibling items and the current selection; do not reparse the whole
  source and silently change unrelated drafts.
- Keep revision distinct from confirmation.

### 6. Precise response and recovery contracts — integration prerequisite

- Fully document `activeDraft`, message `content`, conflict objects, and all
  relevant error codes in OpenAPI rather than generic objects.
- Clarify persistence of confirmation turns: current confirmation is visible in
  `activeDraft.result`, not a separately persisted chat message.
- Define retry/reconciliation for an accepted request whose response is lost.
  Keep identical single/batch confirmation idempotent. Document create/message
  idempotency or how clients identify the accepted operation after a timeout.
- Publish feature availability or deployment configuration confirmation for voice,
  image/PDF extraction and batch parsing. A healthy documentation/API page does not
  establish AI-provider readiness.
- Document provider budgets, timeouts, `Retry-After`, and disabled-feature errors.

## Existing media contracts to retain

| Input          | Contract                                                                 |
| -------------- | ------------------------------------------------------------------------ |
| Voice          | Raw `audio/wav`, RIFF PCM 16-bit, mono, 16 kHz; 1–60 seconds; max. 2 MiB |
| Photo          | Raw JPEG/PNG/WebP; max. 5 MiB                                            |
| Document       | Raw PDF; max. 5 MiB                                                      |
| Extracted text | Review before planning; up to 4,096 characters                           |
| Single command | 4–500 characters; explicit IANA timezone                                 |
| Batch          | 1–10 items; selected confirmation is atomic within that batch            |

No multipart/base64 upload fallback, no provider secrets in the mobile app, and no
automatic saving after extraction/transcription. Native media is opt-in and
foreground-only; the mobile app does not request broad storage permissions.

## Required joint acceptance

Exercise real text → clarification → preview → confirmed save, file extraction
review, edited voice transcript, selected batch save, approved conflict override,
stale revision, expired draft, denied/blocked permissions, provider disabled,
network timeout after commit, app background/interruption, and account changes.
Confirm resulting Activity/Reminder IDs, reminder timing, audit attribution, and
absence of duplicate activities. Use a dedicated test account/environment.
