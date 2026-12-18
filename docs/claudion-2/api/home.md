# Home: what the server must send

Live today: attendance state, place, photo rule, leave and expense requests. Everything below shows only in sample builds.

## Shift time (H3, H4, P1)

**Purpose.** "Not checked in · shift 08:00 – 17:00".

**Where.** Nothing new on the server: `employee_app.attendance_api.get_employee_data` already returns `shift_details`. The app drops it in `services/offline/attendanceConfigCache.js` (`buildConfig`).

| Out | Meaning |
| --- | --- |
| `shift_details.start_time`, `end_time` | Times of the assigned shift. The object is empty when there is none |

## HR notices (H3)

**Purpose.** "Office closed 17 Dec". Suggested method: `employee_app.home.get_notices`.

| In | Meaning |
| --- | --- |
| `employee` | Employee ID |

| Out (list) | Meaning |
| --- | --- |
| `name`, `title`, `subtitle` | Text as HR wrote it |
| `valid_to` | Last day to show it |

## Home summary (H4, H5)

**Purpose.** One line per module and the "Needs you" list, in one request. Suggested method: `employee_app.home.get_summary`. No fields in: the server uses the signed-in person and leaves out modules that person does not have.

| Out | Meaning |
| --- | --- |
| `implementor.due_today`, `implementor.overdue` | Numbers |
| `implementor.tasks` | At most 2: `name`, `title`, `project`, `priority`, `due` |
| `stock.warehouse`, `stock.shelf` | Last place used |
| `twofactor.accounts` | Number of accounts |
| `needs_you` | List: `kind` (`sign_in` or `task`), `name`, `title`, `subtitle`, `time` |
| `assistant.questions` | At most 2 suggested questions |

Approve and Deny on a sign-in request belong to the Two-factor module.
