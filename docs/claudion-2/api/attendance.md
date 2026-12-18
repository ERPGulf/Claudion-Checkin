# Attendance: what the server must send

Live today: check-in and check-out, break start and end, today's breaks, the punch list (`get_attendance_details`), the photo upload, the employee's places and the assigned shift (`get_employee_data` → `shift_details`, kept in `services/offline/attendanceConfigCache.js`). Everything below shows only in sample builds, or is left out.

## 1. Shift per day in the history (A4, A5)

**Purpose.** "Late 18 m", "On time", the shift window on each day row, "of 45 h", "55% of target", "Overtime 0:42 h". The app knows today's assigned shift only, not the shift of past days, the grace period or the work days. Computing lateness on the phone would disagree with HR's own rules.

**Suggested method.** `employee_app.attendance_api.get_attendance_summary`

| In | Meaning |
| --- | --- |
| `employee` | Employee ID |
| `from_date`, `to_date` | A month |

| Out, per date | Meaning |
| --- | --- |
| `date` | `YYYY-MM-DD` |
| `shift_start`, `shift_end` | Assigned shift that day, or null on a day off |
| `late_minutes` | After the grace period, as HR counts it; 0 when on time |
| `worked_minutes` | Breaks taken off, as `get_total_hours` counts it |
| `overtime_minutes` | As HR counts it |

| Out, once | Meaning |
| --- | --- |
| `week_target_minutes` | Target of the current week |

## 2. Place and photo per punch (A5, A1 punch list)

**Purpose.** "Photo · Head office" under each punch, and "All punches inside Head office · 4 of 4 verified".

**Where.** Add to each row of `get_attendance_details`:

| Out | Meaning |
| --- | --- |
| `location` | Name of the place the punch was made at, or null |
| `within_radius` | 1 when the server checked it was inside, 0 when outside, null when not checked |
| `has_photo` | 1 when `custom_image` is set |

## 3. Breaks of any date (A5)

**Purpose.** "Break 30 min" and the break rows on a past day. `get_today_breaks` takes `date` but always answers for today.

**Where.** Use the `date` parameter of `get_today_breaks`, same answer (`breaks`, `total_break_minutes`).

## 4. GPS accuracy (A1, B1, B2)

**Purpose.** "±6 m" beside "Verified 07:52". The app has it from the phone, but the attendance hook does not pass it on yet. App side only, no server change.

## 5. Missed punch request (A6)

**Purpose.** Ask for a forgotten check-in or check-out on a date, with a reason, approved by the manager. The current attendance request only takes "Work From Home" and "On Duty".

**Suggested method.** Allow `reason = "Missed Punch"` in `employee_app.attendance_api.create_attendance_request`, or a new `employee_app.attendance_api.create_missed_punch_request`.

| In | Meaning |
| --- | --- |
| `employee` | Employee ID |
| `date` | `YYYY-MM-DD` |
| `log_type` | `IN` or `OUT` |
| `time` | `HH:mm` |
| `explanation` | The employee's reason |

| Out | Meaning |
| --- | --- |
| `name` | Request ID |
| `approver_name` | Who approves it, for "Khalid Nasser approves it" |

## 6. Company name (B3)

**Purpose.** "Sent with your check-in to Rimal Facilities Co." Same field as in [auth.md](auth.md) (`company_name`).

## 7. Server time zone (A1, B1)

**Purpose.** "AST" under the clock. The app shows "AST" only when the phone is in a Gulf zone and its clock agrees with the server; otherwise "UTC+3", or nothing. Suggested: add `time_zone` (for example `Asia/Qatar`) to the answer the server clock is read from.
