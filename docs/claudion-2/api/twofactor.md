# Two-factor: what the server and the phone must provide

The screens F1 to F14 are an interface on sample data and exist only in test builds. Nothing here is implemented. The shared package `@erpgulf/authenticator` (0.1.0, a scaffold) plans the same pieces: TOTP codes, secure storage and biometrics, device keys that sign answers, a backend API with device registration, and push approval. Method names below are suggestions, under `employee_app.twofactor.*`.

## Security rules for every method

- A request lives at most 60 seconds on the server. After that it is `expired` and cannot be answered.
- One answer only. The first approve or deny wins; later calls get `already_answered`. Retrying the same answer is safe (same result).
- Answers are bound to the device. The phone signs the request id, the answer and a server nonce with a key made on the phone at registration; the server checks it against the public key it stored for that device. The key never leaves the phone.
- Only the account owner's registered devices may list or answer that account's requests.
- A push notification carries only `request_id`, `account_id` and `kind`. Never the facts, never a code, never a secret. The phone fetches the facts with `get_request` after opening. Approve and Deny are never available from the notification itself: the facts screen comes first.
- No method returns or accepts a one-time-code secret after setup. Codes are made on the phone.
- Errors are plain codes (`expired`, `already_answered`, `not_registered`, `forbidden`); the app writes its own sentences.

## Methods

| Purpose | Method | In | Out | Screens |
| --- | --- | --- | --- | --- |
| List pending requests | `list_requests` | `device_id` | `[{ id, account_id, account_name, device, place, created_at, expires_at }]` | F1, Home card |
| One request | `get_request` | `request_id`, `device_id` | the same fields + `status` (`pending`, `approved`, `denied`, `expired`) | Sign-in request, F4 to F6 |
| Approve | `approve_request` | `request_id`, `device_id`, `nonce`, `signature` | `{ status: "approved" }` | F1, F4 |
| Deny | `deny_request` | same | `{ status: "denied" }`; the admin is told | F1, F5 |
| Expiry | server side; `get_request` returns `expired` | | | F6 |
| Register this phone | `register_device` | `account_id`, `public_key`, `device_name`, `push_token`, setup proof from the QR | `{ device_id }` | F7, F8 |
| Account setup | `begin_setup` (shown by ERPNext as a QR) / `confirm_setup` | `confirm_setup`: `account_id`, `device_id`, the first code the person typed in ERPNext | `{ status: "on" }` | F3, F7, F8 |
| Accounts of this phone | `list_accounts` | `device_id` | `[{ id, name, user, server, added_at, approvals: bool, offline_codes: bool }]` | F1, F2, F9, F13 |
| Trusted devices | `list_trusted_devices` | `account_id` | `[{ id, name, kind, place, last_used_at, trusted_since, is_this_device }]` | F10 |
| Remove a trusted device | `remove_trusted_device` | `device_id`, signed by this phone | `{ ok }` | F10 |
| Sign-in history | `list_sign_ins` | `account_id`, `days` (30) | `[{ id, device, place, at, result: approved/denied/code }]` | F11 |
| Move to a new phone | done by the admin in ERPNext (reset), then F7 again with a new QR valid 60 minutes | | | F12 |

Removing an account is done by the admin (F9 says so); there is no account removal method for the phone.

## Push notification payload

```json
{ "type": "twofactor_request", "request_id": "...", "account_id": "..." }
```

Delivered with high priority and a short time to live (60 seconds). The app opens `Sign-in request` with `{ id }`.

## Native work (not in this build)

- Unlock: `authenticateForCodes()` in `v2/modules/twofactor/unlock.js` only returns true after a tap. Replace its body with `expo-local-authentication` and read the secrets from secure storage (`expo-secure-store`, device-only, biometric-protected). Auto-lock after 60 seconds stays.
- Code generation (TOTP) on the phone, offline, from the stored secret. Not written here.
- Scan: `expo-camera` barcode reading for F7. Today F7 is a frame and a button that continues with the sample account; nothing is scanned or stored.
- Device key pair (Ed25519 or P-256) in secure hardware, signing approve and deny.
- Copy a code: needs `expo-clipboard`; the copy icon on the code card is decoration until then.
- Push: the FCM handler routes `twofactor_request` to `navigateSafely('Sign-in request', { id })`.
- Offline banner uses NetInfo `isConnected`; the real rule for deciding whether approvals can reach the phone follows the transport rule of the attendance code.
