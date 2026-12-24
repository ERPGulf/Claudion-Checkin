# What Claudion 2.0 needs from the backend

For the ERPGulf backend team. The app is being built first, with sample data in test builds. A module or a part of a screen stays hidden in the released app until its method works.

Details per module, with the fields each screen uses, are in [api/](api/).

## 1. Answer these first

They decide how the whole app works.

1. **One sign-in for everything.** Can the sign-in the app uses today (`employee_app`) also open Implementor, Stock and the AI assistant on the same company server, with the same token and the same refresh? If not, what should the app use for each one?
2. **Which modules does this person have?** The app needs one answer after sign-in. Suggested: `employee_app.modules.get_my_modules` returning a list such as `[{"key": "attendance", "enabled": true}, {"key": "stock", "enabled": true, "default_warehouse": "…"}]`. The keys are `attendance`, `hr`, `assistant`, `implementor`, `stock` and `twofactor`.
   - A person with one module opens straight into it. A person with two or more gets a Home screen.
   - The server must also refuse requests for modules the person does not have. Hiding a module in the app is not security.
3. **Error answers.** Please send a short, stable error code with every refusal (for example `OUTSIDE_WORK_AREA`), not only a message. The app shows its own wording in English and Arabic.
4. **Which design does a company want?** The app has two: `standard`, and `simple` with big buttons and few words. Please add `app_design` with one of these two words to the answer of `employee_app.gauth.employee_checkin_setting`, per company or per employee. Without it people get `standard`. A person can always change it in Profile. The app already reads the field; send the word in small letters. An empty field means `standard`.

## 2. Screens that wait for a method

| Area | Needed for |
| --- | --- |
| Attendance | Request a missed punch; approval steps of a request |
| HR | Leave balance; approval steps of a request; notices from HR, with "I have read this"; payslips (list, detail, PDF) |
| Notifications and profile | Notifications grouped by module with a link to the right record; profile details shown in the design |
| AI assistant | Saved conversations; feedback on an answer |
| Stock | List of shelves in a warehouse |
| Two-factor | Sign-in requests with approve and deny; trusted devices; sign-in history |
