# Activity flow

The list, manual create, detail, edit/reminder, confirmation, validation, and load
failure states follow the Activity Flow page in
`design/sara-meridian-design-system.figcraft` (entry: `figcraft://node/13849`).
Activity-card dividers span the card interior; padding belongs to the rows, not
the separators. Forms use existing Meridian controls, dialogs, and tokens.
Successful saves return to the previous screen and show a themed
`react-native-toast-message` toast instead of a success screen. Partial reminder
failures remain in the editor and do not show a success toast.
The account-empty state hides filters and summary counts, keeps the main bottom
navigation, and offers manual creation and SARA planning. Filtering an existing
list down to zero matches does not hide its filters.

## API integration

The [deployed reference](https://sara-api.duckdns.org/api#group-aktivitas) is the
contract. Requests use the existing authenticated client and rotating session.
Activity `404` responses do not expire the user's session.

| Operation              | Endpoint                                                |
| ---------------------- | ------------------------------------------------------- |
| List                   | `GET /api/aktivitas?limit=100&offset=...&sort=startAsc` |
| Create                 | `POST /api/aktivitas`                                   |
| Detail                 | `GET /api/aktivitas/{id}`                               |
| Edit                   | `PATCH /api/aktivitas/{id}`                             |
| Complete/reopen        | `POST /api/aktivitas/{id}/status`                       |
| Delete                 | `DELETE /api/aktivitas/{id}` (204, no body)             |
| Read reminders         | `GET /api/aktivitas/{id}/reminders`                     |
| Add reminder           | `POST /api/aktivitas/{id}/reminders`                    |
| Change/cancel reminder | `PATCH` / `DELETE /api/reminders/{id}`                  |

Response envelopes and nullable record fields are validated with Zod. The shared
activity record schema is also used by the dashboard. List loading follows all
pages before calculating local groups and exact summary counts. This is intended
for modest personal lists; large accounts need server-side grouped pagination and
aggregate counts instead of fetching/rendering all records.

Dates/times are selected in the device timezone, sent as ISO timestamps with a
timezone, and displayed in the selected app language. Today means the local
calendar day, not a UTC date substring. Existing end-time durations are preserved
when moving an activity. Past and unscheduled existing records remain accessible.
New manual activities require a future start; changed reminders require a future
trigger. Unknown legacy status strings are accepted when reading records.

## Optimistic checklist

Checking a row immediately updates its status, reminder indicator, group/filter
placement, and the counts derived from the cached list. The request runs in the
background. Pending rows cannot be toggled again. A failure restores only that
row, not another activity changed concurrently, and shows an error. Successful
mutations invalidate the activity/detail/reminder and dashboard queries. Results
from a previous login session are not restored into the cache after logout.

Completion sends `DONE`. Unchecking a completed activity confirms reopening to
`TO DO`: cancelled reminders are not automatically restored. Cancelled rows can
be opened but do not expose an enabled checklist action.

## Reminder saves and partial failures

Creation sends the optional inline `reminder: { triggerAt }` in the activity POST
so the activity and its first reminder are created atomically.

For editing, the activity PATCH runs first; the server moves existing PENDING
reminders when the start changes. Changing the offset, enabling or disabling the
next reminder then uses separate reminder requests. DUE reminders are cancelled
before a replacement is added; other active reminders are left unchanged and
listed on the detail screen. If a step fails, the form states that the activity
was saved and retains the unfinished commands. Retry runs only the remaining
commands, without repeating the activity PATCH or completed reminder steps.

The server is authoritative for reminder eligibility, terminal states, conflicts,
expiry, and delivery. Configuring a server reminder is not proof of a delivered
push; device registration, permissions, and backend delivery must also be working.
Network/server failures preserve the form. Navigating away from unsaved or
partially saved changes requires confirmation.

## Native setup and verification

`@react-native-community/datetimepicker` supplies the platform date/time pickers.
After installing dependencies, rebuild Android; on macOS also run
`yarn pod-install` and rebuild iOS. A Metro reload alone cannot install this native
module. Jest uses a view mock, so it does not verify the actual OS pickers.

Run `sh scripts/verify.sh`. Focused tests cover request contracts, pagination,
optimistic success/rollback/concurrency, logout safety, form validation, partial
reminder retries, deletion confirmation, and edge-to-edge dividers. Live mutation
tests require a disposable account; mocked tests do not establish live API or push
delivery compatibility.
