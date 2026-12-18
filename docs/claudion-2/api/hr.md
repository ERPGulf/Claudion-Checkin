# HR self-service: what the server must send

Today the app uses the existing leave, expense, loan, complaint, resignation, `get_shortcut_1/2/3` and `qr_code` methods. Until the parts below exist, a release hides them (`SAMPLE_DATA` in `v2/flags.js` shows them with invented data). Every method must take the employee from the session and refuse other people's records.

## 1. Leave balance

- **Purpose:** the employee sees how many days are left before asking.
- **Method:** `get_leave_balance`.
- **In:** `employee`, optional `date` (default today).
- **Out:** list of `{ leave_type, allocated, taken, pending, balance }`, and `as_of` (date).
- **Screens:** E1 (balance card), later E5.

## 2. Who decides, and where the request is

- **Purpose:** the employee sees who has the request, when it was sent and why it was refused.
- **Method:** `get_hr_request_detail`.
- **In:** `request_type` (`leave`, `expense`, `loan`), `name`.
- **Out:** `creation` (sent time), `status`, `approver_name`, `decided_at`, `decision_note`, `steps`: list of `{ title, person, status, at }`.
- **Screens:** E4 (Progress, "Sent 13 Dec, 11:20").

## 3. Currency, dates and totals in the request lists

- **Purpose:** show "SAR 320" instead of a bare number, and count correctly.
- **Method:** the existing expense, leave and loan lists, extra output.
- **Out:** `currency` on expense and loan rows (the app already shows it when present); `posting_date`, the claim `name` and `total_claimed_amount` on expense rows; `total` and `pending` for each list.
- **Today:** expenses come as one row per expense line. Leave and loan lists stop at 20 records, so the app hides its counts when a page is full.
- **Screens:** E1, E3, E4, and the amount field of E8 and E9 ("In your company's currency").

## 4. Last working day

- **Purpose:** the design asks for the last working day. ERPNext has `last_working_date` and `resignation_date`; the app can send only `resignation_date`.
- **Method:** the existing resignation method, one more field.
- **In:** `last_working_date` (YYYY-MM-DD). `resignation_date` becomes the day of sending.
- **Out:** `name`, `creation`, `last_working_date`, `notice_period`.
- **Today:** the live form says "Resignation date". With this field, pass `lastDay` to `ResignFormView` and `ResignSentView` to get the words of the design.
- **Screens:** E11, E12, E13.

## 5. One answer for a request and its file

- **Purpose:** a failed upload must not look like a failed request.
- **Method:** the create methods of complaints, leave and expenses accept the file id of an upload made before, or return `name` and `file_status` (`attached`, `failed`).
- **Today:** a complaint whose attachment fails is reported as not sent although the server has it. Sending again makes a second complaint.
- **Screens:** E5, E8, E10, E21.

## 6. Documents

- **Purpose:** the right icon, label and state without guessing from field names.
- **Method:** `get_employee_documents`, replaces three calls.
- **In:** `employee`.
- **Out:** list of `{ id, type (passport, residence, insurance, other), title, number, expires_on, renew_before_days, fields: [{ label, value, kind (text, date, code) }] }`, with `title` and `label` in the language of the request.
- **Today:** the app reads the state from the name of a field (expiry, valid until, remaining days) and calls 30 days or less "Renew soon".
- **Screens:** E14, E15.

## 7. Notices

- **Purpose:** news from HR to everybody or to a group.
- **Methods:** `get_notices`, `get_notice`, `mark_notice_read`.
- **In:** `limit`, `start`; for one notice `name`.
- **Out:** list of `{ name, title, department, published_at, read, kind (news, payroll, insurance) }`; for one notice also `body` (plain text or a small safe HTML subset) and `attachments`: list of `{ name, size, url }`.
- **Also:** `get_notification` exists, but it holds personal messages for the bell, not notices.
- **Screens:** E17, E18 and the Notices tab.

## 8. Payslips

- **Purpose:** the employee reads the payslip and keeps the PDF.
- **Methods:** `get_payslips`, `get_payslip`, `get_payslip_pdf`.
- **In:** optional `year`; for one payslip `name`.
- **Out:** list of `{ name, start_date, end_date, posting_date, net_pay, currency }`; for one payslip also `earnings` and `deductions`: lists of `{ label, amount }`. Only submitted salary slips.
- **Also:** pay is private. Send nothing about it in a push message, and never make the PDF a public file.
- **Screens:** E19, E20 and the Payslips row of E1.

## 9. Private files

- **Purpose:** open an attachment from the app.
- **Method:** a short-lived download link for a file, or a download with the session token.
- **In:** `file_url`. **Out:** the file, or a link that works for a few minutes.
- **Today:** the app shows the name of a private file but cannot open it.
- **Screens:** E4, E18, E20.
