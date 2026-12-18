# Profile and notifications: what the server must send

## Account details (P1)

**Purpose.** "Accountant · Finance", the company name and the leave balance. Suggested: add the fields to `employee_app.attendance_api.get_employee_data`, which the app already calls.

| Out | Meaning |
| --- | --- |
| `designation`, `department` | From Employee |
| `company_name` | Full name. Today it is known only after a QR sign-in |
| `leave_balance` | Days left of the main leave type |
| `support_contact` | Address, phone or link for Help and support. The row is hidden without it |

Shift time: see [home.md](home.md).

## Notifications (N1, N3)

**Purpose.** Colour and picture per result, and a button that opens the right record. Add these fields to each row of `employee_app.attendance_api.get_notification`, which today returns `name`, `title`, `notification`, `read`, `date` and `type`.

| Out | Meaning |
| --- | --- |
| `module` | `attendance`, `hr`, `implementor`, `stock`, `twofactor` |
| `result` | `approved`, `rejected`, `sent` or empty |
| `reference_doctype`, `reference_name` | The record it is about |
| `reference_date` | For attendance: the day to open with "See the day" |

| In | Meaning |
| --- | --- |
| `limit_start`, `limit_page_length` | Optional. Today the whole inbox is sent every time |
