# Sign-in: what the server must send

## Company name (S4 to S8)

**Purpose.** The design shows the company above the mobile number, code and password. Today the name is known only after a QR scan. Mobile sign-in shows the rest of the screen without it.

**Where.** The answer to the company code lookup that the app already calls.

| Out | Meaning |
| --- | --- |
| `company_name` | Full name, for example "Rimal Facilities Co." |

## Apps found during setup (S8)

**Purpose.** "Found your apps: Attendance, HR self-service". Needs `get_my_modules` from [API_REQUESTS.md](../API_REQUESTS.md). Until then that line is left out.

## Site name (S9)

**Purpose.** The design names the person's site in the location explanation. The assigned site is not known at that moment, so the sentence is general. Optional.
