# Dashboard API

`GET /api/dashboard/overview` requires a Bearer access token.

## Query

| Name            | Required | Description                                                 |
| --------------- | -------- | ----------------------------------------------------------- |
| `timeZone`      | yes      | IANA timezone from the device, for example `Asia/Makassar`. |
| `todayLimit`    | no       | Today preview cap, default 20.                              |
| `upcomingLimit` | no       | Upcoming preview cap, default 5.                            |

## `weeklyRhythm`

The mobile dashboard renders a weekly rhythm card, so the response includes:

```json
"weeklyRhythm": {
  "weekStart": "2026-12-07",
  "weekEnd": "2026-12-13",
  "days": [
    {
      "date": "2026-12-07",
      "total": 3,
      "completed": 2,
      "pending": 1,
      "cancelled": 0,
      "overdue": 0
    }
  ],
  "total": 14,
  "completed": 8,
  "pending": 6,
  "cancelled": 1
}
```

Rules:

- the week starts Monday in the requested `timeZone`;
- activities are grouped by their local start date;
- `pending` means nonterminal activities;
- `overdue` is a subset of pending;
- `completed` and `cancelled` are terminal.

## Mapping

- `weekStart` / `weekEnd` define the week range.
- `days[].date` matches the current day for the active state.
- `days[].total > 0` shows the activity dot.
- `completed / total` drives the progress bar.
- `pending` drives the remaining count.
- Days with `completed > 0` drive the “hari teratur” count.
- `upcomingActivities` fills the upcoming carousel.
- Relative labels such as “Dalam 2 jam” are calculated on the device.
