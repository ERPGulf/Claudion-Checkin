# Flow map

From the Figma prototype. `S1 Continue>S4` means: on screen S1, tapping "Continue" opens S4.

```
S1 Continue>S4
S1 Scan company QR code>S3
S2 Continue>S4
S2 Scan company QR code>S3
S3 Choose from photos>S4
S3 Enter a company code>S1
S4 Send code>S5
S4 Sign in with a password>S6
S5 Use a password>S6
S5 Code>S7
S6 Sign in>S8
S6 Get a one-time code>S5
S7 Save and continue>S8
S9 Continue>S10
S9 Not now>C5
S10 Open Settings>C2
S10 Do it later>C5
H3 Card head · Attendance>B1
H3 Check in>B2
H3 Card head · HR>E1
H3 Request leave>E5
H3 Claim expense>E8
B1 Check in>B2
B3 Take photo>B4
B3 Cancel>B1
B5 Check out>B6
B5 Start break>A3
B6 Cancel>A1
B6 Confirm>B7
B7 Check in again>B2
B8 Turn on location>B1
B9 Open Settings>B1
B10 Try again>B1
B11 Continue>B1
B11 Not now>BACK
A1 Check out>B6
A1 Start break>A3
A2 Can’t check in yet>B1
A3 End break>A1
A4 Mon 14>A5
A5 Request a correction>A6
A6 Send request>D7
A7 Open Settings>C2
A7 Not now>C5
C5 Allow>A7
C9 Try again>C7
D1 New request>D4
D2 New request>D4
D7 New request>D4
D8 New request>D4
D1 Missed punch>D3
D2 Missed punch>D3
D7 Missed punch>D3
D4 Work from home@last>D5
D4 On duty@last>D6
D4 Missed punch@last>A6
D4 Cancel>BACK
D5 Send request>D7
D10 Try again>A4
E1 New request>E2
E1 Annual leave>E4
E1 Expense claim>E3
E1 My QR code>E16
E1 Payslips>E19
E2 Leave@last>E5
E2 Expense claim@last>E8
E2 Loan>E9
E2 Complaint>E10
E2 Resignation>E11
E3 Annual leave>E4
E3 New request>E2
E5 Leave type>E6
E5 Send request>E3
E6 Annual leave@last>E5
E6 Remote>E7
E7 Leave type>E6
E7 Send request>E3
E8 Send claim>E3
E9 Send request>E3
E10 Send complaint>E1
E11 Continue>E12
E12 Cancel>E11
E12 Confirm>E13
E13 Done>E1
E14 Passport>E15
E17 Office closed>E18
E19 November>E20
E21 Send again>E3
H4 Deny>F5
H4 Approve>F4
H4 Overdue task>T4
H4 Card head · AI assistant>G1
H4 Card head · Implementor>T1
H4 Card head · Stock>K7
H4 Card head · Two-factor>F1
H4 Scan item>K1
H5 Home>H4
H5 AI assistant>G1
H5 Implementor>T1
H5 Stock>K7
H5 Two-factor>F1
T1 New task>T5
T1 Task 418>T4
T1 Section · Next up/Action>T2
T1 Section · Projects/Action>T6
T2 Filter · Status>T3
T2 Filter · Priority>T3
T2 Filter · This week>T3
T2 Filter · Project>T3
T2 Task 418>T4
T3 SU/Button>T2
T3 SU/Button@last>T2
T4 Comment>T10
T4 Mark as done>T2
T4 Action>T11
T5 Create task>T2
T6 Project card>T7
T6 New project>T13
T7 New task>T5
T7 Section · Milestones/Action>T14
T7 Section · Next tasks/Action>T2
T8 New to-do>T9
T9 Create to-do>T8
T10 Add note>T4
T11 Delete task>T12
T12 Cancel>T4
T12 Confirm>T2
T13 Create project>T7
T14 Add milestone>T7
T15 Clear filters>T2
G1 How much did we sell>G2
G1 Which projects go live>G4
G1 Voice>G6
G3 Voice>G6
G5 Voice>G6
G6 Stop>G2
G6 Cancel>BACK
G7 Sales this month>G3
G7 Projects going live next>G4
G7 New question>G1
G8 Send feedback>G3
H2 Scan item>K1
H2 Shelf>K7
K1 Viewfinder>K2
K1 Type the barcode>K6
K2 Save count>K3
K3 Viewfinder>K2
K3 Type the barcode>K6
K4 Save zero>K3
K5 Scan again>K1
K5 Type the barcode>K6
K6 Find item>K2
K7 Scan the shelf label>K1
K7 A-04>K1
K8 Steel pipe>K9
K9 Count again>K2
K10 Steel pipe>K9
K10 PVC elbow>K11
K10 Scan an item>K1
K11 Save correction>K10
K12 Open Settings>K1
K12 Type the barcode>K6
K13 Try again>H2
F1 Unlock with Face ID>F2
F1 Approve>F4
F1 Deny>F5
F1 Section · Codes/Action>F7
F1 Section · Trusted devices/Action>F10
F2 Lock now>F1
F2 Code · Rimal>F9
F2 Section · Codes/Action>F7
F2 Section · Trusted devices/Action>F10
F3 I typed the code>F8
F4 Done>H4
F5 Done>H4
F6 Done>H4
F7 Viewfinder>F3
F7 Choose from photos>F3
F8 Done>F2
F10 Keep it>F2
F10 Remove this device>F2
F13 Add an account>F7
P1 Language>P2
P1 Appearance>P3
P1 Notifications>N1
P1 Sign out>P4
P1 Attendance>A1
P1 HR self-service>E1
P3 Light>P1
P3 Dark>P1
P3 Match phone@last>P1
P4 Cancel>P1
P4 Confirm>S1
N1 Missed punch approved>N3
N1 Leave request sent>E4
N1 Office closed>E18
N3 See the day>A5
X5 Back to Home>H3
X6 Try again>A1
X7 Sign in again>S6
```
