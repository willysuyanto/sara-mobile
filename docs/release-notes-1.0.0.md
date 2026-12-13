# SARA Mobile 1.0.0

Changes since 0.3.0.

## Planning assistant

- Create and reopen conversations with the conversation v2 API, and browse or
  search loaded conversations from the planner.
- Describe activities in chat, review proposed plans and conflicts, and confirm
  individual or selected activities. Saved activities show a temporary success
  message.
- Use photos, PDF documents, and voice input to extract text for review before
  sending it to the assistant.

## Activity history

- View the account's activity timeline, grouped by day, with refresh and retry
  states. Activity changes update the history view.

## Notifications and dashboard

- Open the notification inbox from the dashboard, filter all or unread reminders,
  mark reminders read, and open the associated activity when available.
- Register devices for push notifications after permission is enabled in
  Settings. Foreground notifications show a message; notification taps open the
  inbox.
- See a greeting and icon selected for the local time of day.

## Account and settings

- Edit profile details and photo, access security settings, and change a password.
- See the current application version in Settings.

## Known limitations and deployment follow-up

- Conversation list previews and search are limited by the current backend;
  long conversation history and reviewed attachments also have reduced support.
  See [the backend handoff](planning-agent-v2-backend-handoff.md).
- The notification inbox currently contains reminder events. Push taps open the
  inbox without marking an item read because the payload does not identify an
  inbox entry.
- Push delivery requires the backend notification worker, Firebase and APNs
  configuration, and real-device verification. See the
  [notifications and push audit](notifications-push-audit.md).
