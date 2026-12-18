# Implementor: server methods

The module runs on sample data (`v2/modules/implementor/data.js`). Screens read only `useImplementor()`, so a real source replaces that file. The sibling Implementor app already calls the backend below; methods are `implementor.api.<name>` unless stated. Field names are those the sibling app documents as confirmed live. Nothing here has been called from this app.

Not in the sibling app's list items: dates are "YYYY-MM-DD", numbers sometimes come as strings, `done` is 0/1.

## Existing methods per screen

| Screen | Method | Fields |
| --- | --- | --- |
| T1 Overview | `dashboard_summary` (GET) | Only `emergencies` is typed; counts (overdue, due today, in progress) can be taken from `get_tasks` instead |
| T1, T6 Projects | `get_projects` (GET, `limit`, `offset`) | `name`, `title`, `client`, `status` (`del_status`), `pm`, `percent`, `deadline`, `remaining_days` |
| T2, T3, T15 Tasks | `get_tasks` (GET, `limit`, `offset`) | `name`, `title`, `project`, `status`, `urgency`, `deadline`, `assigned_by`, `type` (division in the business sense), `percent`, `description`, `comments[]` (`content`, `comment_email`, `creation`), `remaining_days`, `completed_on` |
| T3 filters | `get_options` (POST `doc`, `field`) | Valid status and urgency values |
| T4 Task detail | `get_tasks` (row) | As above; the work notes are `comments` |
| T4 Complete / reopen, T11 status | `set_status` (POST `doctype`, `name`, `status`) | Echoes the document |
| T11 urgency | `set_urgency` (POST `doctype`, `name`, `urgency`) | Values `Low`, `Normal`, `Urgent`, `Emergency` |
| T11 due date | `saveDueDate` (POST form `doctype`, `name`, `dateStr`) | Returns the saved date |
| T11 assigned to | `get_users` (GET, `role?`) for the list; `assign_todo` exists for to-dos only | `name`, `full_name`, `user_image`, `imp_division` |
| T10 Add note | `add_work_note` (POST `doctype`, `name`, `text`) | `{ ok }`; reload the task to see it |
| T12 Delete | `deleteproj` (POST form `doctype`, `id`) | Works for Project, Task and ToDo |
| T5 New task | `frappe.client.insert` with a `Task` doc | `subject`, `project`, `priority`, `type`, `imp_division`, `exp_end_date`, `custom_assigned_to`, `custom_assigned_by`, `description`; the sibling notes that Assigned To and Type are mandatory |
| T6, T7 | `set_project_manager` (POST `project`, `project_manager`) | Not used by a screen yet |
| T7 Milestones | `get_milestone` (GET `project`) | `name`, `m_title`, `duration`, `completion_status`, `payment_percent`, `payment_status` |
| T14 Add milestone | `set_milestone` (GET `project`, `title`, `estart`, `edate`, `percent`, `cstatus`, `pstatus`, `duration`, `c_perc`, `nofmod`) | Returns the whole milestone list |
| T8 To-dos | `get_todos` (GET, `limit`, `offset`) | `name`, `title`, `done` (0/1), `priority`, `deadline`, `task`, `assignee`, `status`, `reference_type` |
| T8 Tick | `toggle_todo_done` (POST `todo`) | `done`, `status`, `task_percent`, `project_percent` (so project progress can refresh) |
| T9 New to-do | `frappe.client.insert` with a `ToDo` doc | `description`, `date`, `priority`, `allocated_to`, `reference_type`, `reference_name` |
| T13 New project | `frappe.client.insert` with a `Project` doc | `project_name`, `customer`, `company`, `imp_project_manager`, `project_template`, `status` |

## Missing or unconfirmed

- A task, project and to-do **detail** method. Today the lists carry everything; a detail call by `name` would save loading the whole list.
- `get_projects` has no stage (active, go-live, hypercare, AMC) and no health (on track, at risk) field; the app needs both, plus the number of tasks done and in total (it has `percent` only), and the manager name and company.
- `get_tasks` has no `created` date, no creator name, and no explicit "completed" counter per project.
- `get_projects` with a filter (stage, search text) and `get_tasks` with filters (status, priority, due, project, search): today the whole list is loaded and filtered on the phone.
- Task status values: the sample uses Open, Working, Completed, Cancelled. Confirm the real list with `get_options`.
- A list of project templates (name, task count, milestone titles) and of customers and companies for T13.
- Assigning an existing **task** to another person (`assign_todo` is for to-dos). Whether `frappe.client.set_value` on `custom_assigned_to` is allowed is unknown.
- Priority P1 to P4 versus the server's urgency (`Emergency`, `Urgent`, `Normal`, `Low`): agree the mapping.
- Attaching a photo or file to a note (`add_attachment` exists; the app does not offer it yet).
- Whether a milestone can be edited or deleted from the phone (`delete_milestone` exists; no screen uses it).
- Which people may see the module: the server sends no module list yet (see API_REQUESTS.md).
