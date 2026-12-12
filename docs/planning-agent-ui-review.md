# Planning Agent

## Status

The nine approved states on `figcraft://node/14308` are implemented. The live
**SARA** tab now uses the Planning API for text drafts, conflict alternatives,
single and batch confirmation, image/PDF extraction, and voice transcription.
Chat revision stays deferred on purpose; see the
[backend handoff](planning-agent-backend-gaps.md).

The old fixture flow is kept only as an explicit development preview at
`plannerPreview`, opened by long-pressing **Asisten SARA**. Normal sends never use
the fixture reducer, and a real attachment never creates sample schedules.

## How it works

- A complete Indonesian command creates a conversation, then a server draft.
- The draft card shows only server fields: name, start, reminder, notes, conflict
  names, expiry, and validation issues.
- Confirmation posts the current interpretation ID and, for a chosen alternative,
  both alternative timestamps. Saved cards use the returned Activity IDs.
- `Oke`/quick replies confirm; they are never sent to the parser.
- Clarification asks for a new complete command because contextual replies are not
  understood by the backend yet.
- Photo/PDF or voice output opens a review sheet first; the user edits the extracted
  text, then chooses a single command or a batch list.
- Media is uploaded as raw binary when sent, deleted from app storage only after a
  reviewed command is accepted, and cleaned up on removal or unmount.
- Successful saves invalidate Activities, Dashboard, and reminder queries.

## Safety behavior

- Timeouts retain the exact request. Retrying confirmation replays that same
  payload to avoid creating duplicate activities.
- An accepted-but-lost message is reconciled from the conversation before
  resubmitting.
- `Retry-After` blocks manual retries until the server-provided time; there are no
  automatic retries.
- Expired, superseded, stale, malformed, rate-limited, provider-disabled, and
  conflict responses never render saved confirmation.
- Saving despite a conflict is not faked: the API lacks an override, so the user is
  told to choose an alternative or create manually.
- Revisions, mixed-source drafts, and batch-item edits show explicit limitations
  instead of changing local state.

## Native inputs

- Photos use the system picker; camera access is opt-in and asks permission only
  where the plugin requires it.
- PDFs use the system document picker and are copied into app-private storage.
- Voice records WAV (16 kHz, mono, 16-bit PCM) after microphone permission.
- Files and recordings are size/format-checked locally; only app-owned files are
  deleted.

## Review the fixture preview

In a development build, long-press **Asisten SARA** and choose one of the nine
states. The picker resets the local fixture and remains a design-review tool only.

## Verification

Automated tests cover service contracts, idempotent recovery, cancellation, draft
expiry, conflict recovery, selected batch confirmation, required media review, and
the UI's refusal to show success before the API returns it. A live authenticated
backend, AI providers, native recording, and camera behavior still need device
acceptance testing with a dedicated test account.
