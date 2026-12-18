# Attendance requests: what the server must send

Today the app uses `create_attendence_request` and `list_attendance_request`. Until the parts below exist, a release hides them (`SAMPLE_DATA` in `v2/flags.js` shows them with invented data).

## 1. A note with the request

- **Purpose:** the employee explains the request and the manager reads it.
- **Method:** `create_attendence_request`, one more optional field.
- **In:** `explanation` (text, up to 500 characters).
- **Out:** unchanged. `list_attendance_request` already returns `explanation`.
- **Screens:** D5, D6 (the Reason field), D3 (the Reason line).

## 2. Missed punch

- **Purpose:** ask to add a check-in or check-out that is not in the system.
- **Method:** `create_missed_punch_request`.
- **In:** `employee`, `date` (YYYY-MM-DD, not in the future), `log_type` (`IN` or `OUT`), `time` (HH:mm:ss), `explanation`, optional `offline_id` of the saved punch, so a second request for the same punch is refused.
- **Out:** `name`, `status`. In the list: `reason` = `Missed punch`, plus `log_type` and `time`.
- **Screens:** D4 (third type), D1, D2, D3, and A6 of the attendance module.

## 3. Who decides, and where the request is

- **Purpose:** the employee sees who has the request and since when.
- **Method:** `get_attendance_request_detail`, or the same fields in `list_attendance_request`.
- **In:** `name`.
- **Out:** `creation` (sent time), `approver_name`, `status`, `decided_at`, `decision_note`, `steps`: list of `{ title, person, status, at }`.
- **Also:** the status needs a separate `Rejected`. Today the list knows Open, Approved and Cancelled only, so a refusal shows as Cancelled.
- **Screens:** D3, and the Rejected label in D1 and D2.

## 4. Totals

- **Purpose:** the numbers on the tabs and "9 this year".
- **Method:** `list_attendance_request`, extra output.
- **Out:** `total`, `pending`, `approved` for the year.
- **Today:** the app asks for 20 requests and shows the numbers only when there are fewer.
- **Screens:** D1, D2.
