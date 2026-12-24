# apps-backend API

Base URL: the Worker URL, e.g. `https://apps-backend.<account>.workers.dev` (no trailing slash).
All bodies and responses are JSON (UTF-8). Errors look like `{ "error": "<code>" }`.

## Conventions

- **Weeks** are ISO 8601 weeks in **UTC**, written `YYYY-Www` (zero-padded), e.g. `2026-W48`. Clients must compute the week in UTC.
- **Hot window:** only the current and the previous week can be written or read. Older weeks are exported to the laptop and pruned.
- **Identity:** a Google **ID token** (a JWT, not an access token) is sent as `Authorization: Bearer <id_token>`. The Worker checks the
  signature against Google's public keys, the issuer, expiry and that `aud` equals this app's Google client ID. The user is stored only as a
  keyed hash (HMAC) of the Google account ID. ID tokens live about an hour: get a fresh one before each call.
- **Browser access:** only allow-listed origins (CORS). Calls without an `Origin` header (server-side) are allowed but still need their token.
- **Privacy:** nothing is stored until the user opts in and a summary is sent. Country is the two-letter code Cloudflare sees for the request.
- **Limits:** request bodies up to 1 KB; roughly 60 requests/min per IP and 10 writes/min per user (per Cloudflare location, approximate).
  A `429` carries `Retry-After`.

## Endpoints

### `GET /health`
Liveness check, no database. `200 { "ok": true }`. Use it to detect "backend down" and hide the leaderboard gracefully.

### `POST /summary`  (Google ID token)
Create or replace this user's summary for a week. Body must have exactly these fields:

```json
{
  "app": "tasker",
  "week": "2026-W48",
  "display_name": "Aseem M.",
  "goals_set": 5,
  "goals_completed": 3,
  "goal_minutes": 420
}
```

| Field | Rule |
|---|---|
| `app` | one of the allow-listed apps (`tasker`) |
| `week` | current or previous UTC ISO week |
| `display_name` | 1 to 30 characters; letters, digits, space, `.` `_` `'` `-`; must start with a letter or digit; no emoji |
| `goals_set` | integer 0 to 200 |
| `goals_completed` | integer 0 to `goals_set` |
| `goal_minutes` | integer 0 to 10080 (minutes in a week) |

`200 { "ok": true, "week": "2026-W48", "qualifies": true }` where `qualifies` is `goals_set >= 3`.
Sending the same app and week again replaces the earlier values. Errors: `400` (`invalid_body`, `invalid_fields`, `invalid_app`, `invalid_week`,
`invalid_display_name`, `invalid_numbers`, `invalid_json`, `empty_body`), `401 unauthorized`, `413 too_large`, `415 unsupported_media_type`,
`429 rate_limited`, `503 auth_unavailable` (Google keys unreachable).

### `GET /leaderboard?app=tasker&board=pct&week=2026-W48`  (public)
Top 20 for a week. `board`: `pct` (goals completed / goals set) or `time` (minutes on goals). `week` defaults to the current week; `app` defaults to `tasker`.
Only users with at least 3 goals set appear. Ties break on goals completed, then earliest update.

```json
{
  "app": "tasker", "week": "2026-W48", "board": "pct", "min_goals": 3, "qualified": 12, "generated_at": 1795875447,
  "entries": [
    { "rank": 1, "name": "Ann", "country": "DE", "goals_set": 4, "goals_completed": 4, "goal_minutes": 100, "value": 100 }
  ]
}
```

`value` is a percentage (one decimal) for `pct` and minutes for `time`. `qualified` is the number of qualifying users; clients should hide
any popularity-style board until enough users exist (the plan uses 5). Responses are cached for 60 seconds (`Cache-Control: public, max-age=60`).
No user identifiers are ever returned.

### `DELETE /me`  (Google ID token)
Deletes every row stored for the caller, across all apps. `200 { "ok": true, "deleted": 3 }`.

### `GET /export?since=0&after=0&limit=500`  (admin, `Authorization: Bearer <EXPORT_TOKEN>`)
Rows changed since a cursor, oldest first, for the weekly laptop export. Start with `since=0&after=0`; while `has_more` is true, repeat with
`since`/`after` taken from `next`. Rows include `id`, `app`, `user_hash`, `week`, `display_name`, `goals_set`, `goals_completed`,
`goal_minutes`, `country`, `updated_at` (unix seconds). Upsert on `(app, user_hash, week)`: a changed row reappears with a newer `updated_at`.
`limit` 1 to 1000. `503 disabled` until the secret is configured.

### `POST /prune`  (admin, `Authorization: Bearer <PRUNE_TOKEN>`)
Deletes rows with `week < before_week` once the export has been verified. Body: `{ "before_week": "2026-W47", "expected_rows": 120 }`.
`before_week` may be at most the previous week (the hot window is never touched). If the number of matching rows is not exactly
`expected_rows`, nothing is deleted and the response is `409 { "error": "count_mismatch", "actual": N }`. Success: `200 { "ok": true, "deleted": N }`.

## Notes for the frontend (Phase 3)

- Obtain an ID token with Google Identity Services (`google.accounts.id`), not the Drive access token used for storage.
- Show the opt-in text and the exact list of fields above before the first `POST /summary`. Sending nothing is the default.
- Treat any non-2xx response and network errors as "backend unavailable": keep the app working and retry later.
