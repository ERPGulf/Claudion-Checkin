# App-wide screens: what the server must send

## Minimum app version (X4 Update needed)

**Purpose.** Stop a version that no longer works with the company's server and send the person to the store. Without it the app shows ordinary errors instead.

**Suggested method.** `employee_app.modules.get_app_requirements`, readable before sign-in. An old version may not be able to sign in.

| In | Meaning |
| --- | --- |
| `platform` | `ios` or `android` |
| `version` | Installed version, for example `1.2.1` |

| Out | Meaning |
| --- | --- |
| `minimum_version` | Oldest version that still works. Empty means every version |
| `company_name` | Name to show in the sentence |

The store link is fixed in the app and never comes from the server.

**Rules for the app.** A failed or missing answer never blocks anyone. Punches waiting on the phone stay there and are still sent while this screen shows.

## Which apps a person has (X5 App not turned on)

See `get_my_modules` in [API_REQUESTS.md](../API_REQUESTS.md). The server must refuse a request for an app that is off, with a stable error code.
