# Auth API gaps

The auth flow implements registration, email verification, login, session
restoration, token rotation, logout, and OTP-based password recovery against the
[deployed API reference](https://sara-api.duckdns.org/api#group-authentication).
Mocked tests verify client behavior, not live backend compatibility.

## Implemented against existing endpoints

| Screen          | Request                      | Current contract                                                                                                         |
| --------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Login           | `POST auth/login`            | `{ email, password }` → `{ success: true, data: { token, refreshToken, expiresIn, refreshExpiresAt, sessionId, user } }` |
| Token refresh   | `POST auth/refresh`          | `{ refreshToken }` → `{ success: true, data: { token, refreshToken, expiresIn, refreshExpiresAt, sessionId } }`          |
| Register        | `POST auth/register`         | `{ fullName, email, password }` → `{ success: true, message }`                                                           |
| OTP verify      | `POST auth/verify-email`     | `{ email, code }` → `{ success: true, message }`                                                                         |
| OTP resend      | `POST auth/resend-otp`       | `{ email }` → `{ success: true, message }`                                                                               |
| Session restore | `GET auth/me`                | Bearer token → `{ success: true, data: user }`                                                                           |
| Forgot password | `POST auth/forgot-password`  | `{ email }` → `{ success: true, message }`; requests or resends a recovery OTP                                           |
| Recovery verify | `POST auth/verify-reset-otp` | `{ email, code }` → `{ success: true, data: { resetToken, expiresIn: 600 } }`                                            |
| Password reset  | `POST auth/reset-password`   | `{ email, resetToken, newPassword, confirmPassword }` → `{ success: true, message }`                                     |
| Logout          | `POST auth/logout`           | Bearer token → `204`, no response body                                                                                   |

## 1. Password recovery

Recovery stays in the Forgot Password screen:

1. Request a code with the account email. The API returns a neutral response for
   unknown or ineligible accounts; the app does not infer whether an account exists.
2. Submit the six-digit code, preserving leading zeroes. Recovery OTPs expire
   after five minutes; resend uses `auth/forgot-password` with a 60-second cooldown,
   not the email-verification resend endpoint.
3. Exchange the OTP for a one-use reset token valid for ten minutes. Keep that
   proof in memory only, never in navigation parameters or persistent storage.
4. Submit matching new passwords with the email and reset token. On success,
   clear the proof/password form and mutation state, then offer a return to Login
   with the email prefilled. No session is created by password recovery.

Invalid/expired proofs and rate limits are shown using the server error message.
Users can restart recovery if the reset proof expires. The server is authoritative
for expiry, attempt limits, password validation, and session revocation.

## 2. Persistent sessions and token refresh

The backend returns a rotating refresh-token bundle from login. Every successful
login stores that bundle securely in the device keychain before opening the
signed-in screens. There is no “Remember me” option or memory-only session mode.
Reopening the app restores the saved session and refreshes expired access tokens;
server-side expiry or revocation still requires logging in again.

Implemented client behavior:

- access tokens are attached as `Authorization: Bearer ...`;
- a `401` triggers one single-flight `POST auth/refresh`, then the request is
  retried once;
- rotated tokens are persisted atomically for every session;
- a rejected or thrown persistence failure invalidates the local session so the
  consumed refresh token is not reused;
- a rejected refresh clears the session and cached data;
- network/5xx refresh failures keep the session so the user can retry;
- legacy sessions that stored only an access token still restore, but require
  login when that token expires.

Logout waits for an in-flight rotation/write, calls `POST auth/logout`, then
removes local credentials and cached data. An expired access token is refreshed
once to revoke the session. Already-revoked sessions are cleared locally.
Network/server errors leave the session available for retry and show the existing
sign-out error; the app does not claim successful revocation while offline.
Legacy access-only tokens cannot use individual-session logout (409); logout-all
is not invoked automatically because it would revoke the user's other devices.

## 3. Registration consent is client-only

The app blocks registration until Terms & Conditions and the Privacy Policy are
accepted, but does not submit a server-side legal acknowledgement.

The deployed portal and its linked GitHub OpenAPI differ: the newer GitHub file
adds legal metadata/consent endpoints and mode-dependent registration fields
(`acceptedTerms`, `termsVersion`, `acceptedPrivacy`, `privacyVersion`). Confirm the
deployed contract and legal mode before integrating these fields; blindly sending
them can fail in disabled mode, while omitting them fails in required mode.

The checkbox is intentionally **not** pre-checked, despite the FigCraft master
showing a checked state.

## 4. OTP success does not create a session

`POST auth/verify-email` returns a message, not a token. The app correctly returns
the user to Login with the email prefilled. Verified accounts do not need another
OTP at login.

## Remaining account features

The settings flow supports profile reads and updates, profile photo reads and
uploads, password changes, and active session listing. Logout-all, photo deletion,
and individual session revocation remain unimplemented. Profile and photo calls
are covered by client-side checks; native media handling and the deployed backend
still require device verification.

## 5. Register/verify copy

The FigCraft login intro contained `Lanjutkan ke akun SARA. kamu.`. The app uses
the corrected copy `Lanjutkan ke akun SARA-mu.`. No API impact.
