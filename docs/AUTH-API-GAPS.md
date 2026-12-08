# Auth API gaps

The Meridian auth flow (Splash → Welcome → Login → Register → OTP → Forgot
Password) is implemented in the app. The API calls below are **client
expectations**, not confirmed backend behavior.

## Implemented against existing endpoints

| Screen          | Request                     | Current contract                                                                                                         |
| --------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Login           | `POST auth/login`           | `{ email, password }` → `{ success: true, data: { token, refreshToken, expiresIn, refreshExpiresAt, sessionId, user } }` |
| Token refresh   | `POST auth/refresh`         | `{ refreshToken }` → `{ success: true, data: { token, refreshToken, expiresIn, refreshExpiresAt, sessionId } }`          |
| Register        | `POST auth/register`        | `{ fullName, email, password }` → `{ success: true, message }`                                                           |
| OTP verify      | `POST auth/verify-email`    | `{ email, code }` → `{ success: true, message }`                                                                         |
| OTP resend      | `POST auth/resend-otp`      | `{ email }` → `{ success: true, message }`                                                                               |
| Session restore | `GET auth/me`               | Bearer token → `{ success: true, data: user }`                                                                           |
| Forgot password | `POST auth/forgot-password` | **Expected** (see below)                                                                                                 |

## 1. Missing forgot-password endpoint

The app now calls:

```http
POST auth/forgot-password
Content-Type: application/json

{ "email": "user@example.com" }
```

Expected response:

```json
{
  "success": true,
  "message": "If this address is registered, a reset link was sent."
}
```

Requirements:

- Return the same `200` response for registered and unregistered addresses to
  avoid account enumeration.
- Rate-limit by account and IP.
- The link should open the app or a web reset page. No reset-token contract exists yet.

## 2. Password reset is not implemented in this pass

The FigCraft design also contains New Password and result screens (`3679`,
`3681`, `5964`). They need a backend contract before implementation:

```http
POST auth/reset-password
{ "token": "...", "password": "..." }
```

Also needed:

- reset-token lifetime and single-use behavior,
- deep-link scheme (for example `saramobile://reset-password?token=...`),
- response when the token is expired or already used.

## 3. Remember me and token refresh

The backend now returns a rotating refresh-token bundle from login. The app stores
that bundle in the keychain when “Ingat saya” is checked and keeps it in memory
when it is unchecked.

Implemented client behavior:

- access tokens are attached as `Authorization: Bearer ...`;
- a `401` triggers one single-flight `POST auth/refresh`, then the request is
  retried once;
- rotated tokens are persisted atomically for remembered sessions;
- a rejected refresh clears the session and cached data;
- network/5xx refresh failures keep the session so the user can retry;
- legacy sessions that stored only an access token still restore, but require
  login when that token expires.

Still outside the app: server-side logout/revocation (`POST auth/logout`) is not
called yet; local sign-out only clears the device session.

## 4. Registration consent is client-only

The design requires accepting Terms & Conditions and the Privacy Policy. The app
blocks submission until the checkbox is checked, but the current register payload
does not include consent because the backend contract has no such field.

Needed:

- legal URLs for Terms and Privacy,
- a consent field and timestamp stored server-side, for example:

```http
POST auth/register
{
  "fullName": "Jane Doe",
  "email": "user@example.com",
  "password": "...",
  "acceptedTerms": true,
  "termsVersion": "2026-12"
}
```

The checkbox is intentionally **not** pre-checked, despite the FigCraft master
showing a checked state.

## 5. OTP success does not create a session

`POST auth/verify-email` currently returns a message, not a token. The app
therefore returns the user to Login with the email prefilled. If the design’s
“Akun siap” result screen should continue directly into the app, the verify
endpoint must return a session:

```json
{
  "success": true,
  "data": { "token": "...", "user": { "id": 1, "name": "...", "email": "..." } }
}
```

## 6. Register/verify copy

The FigCraft login intro contained `Lanjutkan ke akun SARA. kamu.`. The app uses
the corrected copy `Lanjutkan ke akun SARA-mu.`. No API impact.
