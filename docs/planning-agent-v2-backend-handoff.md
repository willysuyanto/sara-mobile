# Conversation v2: backend follow-up

The mobile app uses `/api/v2/ai` for new conversations. Existing v1 threads
remain separate. The current mobile release uses a reduced conversation list and
reviewed-text flow until the contracts below are available.

## Conversation list and search

`GET /api/v2/ai/conversations` currently returns the thread title, timezone,
revision and timestamps. Extend each owned thread summary with:

- The latest displayable message and timestamp, including rules for attachment
  messages and truncation.
- Total message count, current draft count and status (including saved,
  clarification and conflicts), plus source type if the design icon uses it.
- A documented server-side search parameter, matching and ordering rules, and
  pagination metadata indicating whether more results exist.

Search and summaries must remain scoped to the authenticated account. Define
what message or extracted text is safe to include in the preview. Mobile currently
shows title and time, searches only loaded results, and omits unavailable badges.

## Complete conversation history

`GET /api/v2/ai/conversations/{id}` currently returns the oldest 101 messages
without pagination. Return a bounded latest page and an opaque cursor for older
pages, with a stable order and an explicit `hasMore`. Document how concurrent
new messages and confirmation messages interact with pagination. Continue to
return the current draft, items, and saved results independently of the page.
Test threads of 0, 101 and more than 101 messages, including new turns while
older messages are being loaded. Mobile warns when 101 messages are returned.

## Reviewed attachment text

Provide a way to associate user-reviewed or edited extraction with an owned
attachment before a conversation turn consumes it. Specify whether this creates
an immutable version or an explicitly reviewed copy, and document ownership,
expiry, length, idempotency, and retry behavior. The model must consume the
reviewed text rather than the original alongside it.

Mobile currently uses existing extraction endpoints, requires review, then sends
the edited result as ordinary text without an attachment ID. It limits that text
to 500 characters and cannot retain attachment association.

## Contract and operational readiness

- Publish complete schemas and examples for list entries, pagination, detail
  messages and content variants, draft and item conflicts/options, saved
  activities, attachment review, errors, and replayed turns.
- Confirm that v2, migrations, and required providers are enabled in the target
  environment. Document provider-disabled errors and retry timing.
- Validate new and reopened conversations, clarification and revision, selected
  batch confirmation, conflicts, stale and expired drafts, and response loss after
  commit. Verify the same turn ID replays the exact result without duplicate
  activities.
- Test media review changes, expired attachments, ownership isolation, concurrent
  updates, history pagination, and account deletion. Document retention and
  cleanup for reviewed and extracted text.

Reference: [v2 backend guide](https://github.com/ryanazryan/sara-backend/blob/main/docs/AI_CONVERSATION_V2.md).
