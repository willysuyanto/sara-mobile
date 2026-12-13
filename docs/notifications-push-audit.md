# Notifications and push delivery

The notification inbox is account-level and contains reminder-due events. Push
delivery history is separate: FCM acceptance does not mean the device received
or displayed a notification. The inbox remains available when push permission
is denied or delivery fails.

## Mobile lifecycle

- Permission is requested only from Settings. A granted installation registers
  with `POST /api/devices`, and token/permission changes are reconciled on
  foreground, sign-in, and token refresh.
- The installation ID and backend device ID are stored locally; raw FCM tokens
  are not logged or persisted by app code. Sign-out attempts to unregister the
  device before revoking the session. Registration failures remain retryable.
- Foreground messages show an in-app toast and refresh the inbox and dashboard.
  The operating system displays background notification payloads; their taps
  open the inbox after authentication and navigation are ready.

## Backend and release follow-up

- Push payload `notificationId` identifies a delivery, not an inbox event.
  Include the owned `idInbox` in future payloads if a push tap should mark a
  particular inbox entry read. Until then, opening a push does not mark one read.
- Inbox entries currently cover only reminder-due events; the design's agent,
  conflict, and activity categories require new backend event contracts.
- FCM delivery is at least once. A provider acceptance response is not proof of
  device receipt, and OS-level duplicates remain possible after worker retries.
- Enable the backend notification worker and FCM provider, verify the Firebase
  project and service-account configuration, and configure APNs credentials and
  matching signing profiles. Never commit provider credentials or device tokens.
- iOS uses development APNs entitlement for Debug and production for Release;
  verify both signed builds against their matching provisioning profiles.
- Run real-device tests for Android and iOS: permission denied/granted, token
  refresh, foreground/background/quit delivery, app resume, sign-out, switching
  accounts, and backend/provider failures. Simulator and mocked tests do not
  establish end-to-end delivery.

References: [backend inbox guide](https://github.com/ryanazryan/sara-backend/blob/main/docs/DASHBOARD_ACTIVITY_INBOX_V1.md)
and [notification service](https://github.com/ryanazryan/sara-backend/blob/main/docs/api/SARA_Notification_API.md).
