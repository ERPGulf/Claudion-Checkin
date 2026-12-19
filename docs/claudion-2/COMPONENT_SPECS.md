# Swiss Utility component specs

Exported from Figma (file g9Ziikz2ja6xBdoqiGB5VM, page "Swiss Utility"). Read only the components you need.

Since 19 Dec 2026 the code is ahead of this export on the visual polish in `GUIDE.md` rule 14. Until Figma is updated, ignore here: `e:Glow` (primary buttons and Check in use Raised), the 36–44 px tiles behind row and card-head icons (a bare 20–22 px icon now), weight 700 titles (600 now) and "Good morning" (the date and shift now).

How to read a line: `Name WxH f:<fill> s:<stroke>/<width> r<radius> H|V g<gap> p<top,right,bottom,left> e:<shadow> {children}`.
`T "text" <text style> <colour>` is text, `I` is an instance (an icon when 28 px or smaller). Names such as `ink-2` are theme tokens.

## Structure (first variant of each component)

```
# SU/Button [Style=Primary, Size=L, Direction=LTR / Style=Primary, Size=M, Direction=LTR / Style=Dark, Size=L, Direction=LTR / Style=Dark, Size=M, Direction=LTR / Style=Secondary, Size=L, Direction=LTR / Style=Secondary, Size=M, Direction=LTR / Style=Tertiary, Size=L, Dire]
Style=Primary, Siz 240x56 f:action r12 H g10 p0,20,0,20 e:Glow {T "Button" Button on-action; I Icon 20x20}
# SU/Icon button [Style=Outline / Style=Plain / Style=Tint / Style=Inverse / Style=Accent]
Style=Outline 44x44 f:surface s:line/1 r12 H g0 p0,0,0,0 {I Icon 22x22}
# SU/Punch [State=In, Direction=LTR / State=Out, Direction=LTR / State=Working, Direction=LTR / State=Done, Direction=LTR / State=Blocked, Direction=LTR / State=Break, Direction=LTR / State=Offline, Direction=LTR]
State=In, Directio 353x72 f:action r16 H g14 p12,20,12,12 e:Glow {Tile 48x48 f:veil r12 H g0 p0,0,0,0 {I Icon 26x26}; Text 223x48 V g2 p0,0,0,0 {T "Check in" Title on-action; T "Inside the site " Body S on-action}; I Icon 22x22}
# SU/Status [Tone=Neutral, Surface=Light, Direction=LTR / Tone=Neutral, Surface=Dark, Direction=LTR / Tone=Accent, Surface=Light, Direction=LTR / Tone=Accent, Surface=Dark, Direction=LTR / Tone=OK, Surface=Light, Direction=LTR / Tone=OK, Surface=Dark, Direction=LTR / Tone=]
Tone=Neutral, Surf 68x24 f:sunken r6 H g6 p4,8,4,8 {Signal 6x6 f:ink-3 r2; T "Status" Badge ink-2}
# SU/Priority [Level=Urgent, Direction=LTR / Level=High, Direction=LTR / Level=Medium, Direction=LTR / Level=Low, Direction=LTR]
Level=Urgent, Dire 74x22 H g6 p0,0,0,0 {Code 24x22 f:alert r4 H g0 p2,4,2,4 {T "P1" Mono on-accent}; T "Urgent" Label alert}
# SU/Toast [Tone=Success, Direction=LTR / Tone=Info, Direction=LTR / Tone=Warn, Direction=LTR / Tone=Error, Direction=LTR]
Tone=Success, Dire 353x64 f:brand r14 H g12 p12,14,12,14 e:Overlay {Tile 32x32 f:ok r8 H g0 p0,0,0,0 {I Icon 18x18}; Text 234x40 V g2 p0,0,0,0 {T "Checked in at 07" Label on-dark; T "Al Yasmin site ·" Body S on-dark-2}; T "Undo" Label accent-bright}
# SU Icon/options []
SU Icon/options 24x24 {Vector 16x10 s:ink/2; Vector 5x5 s:ink/2; Vector 5x5 s:ink/2}
# SU/Segment [State=Default, Direction=LTR / State=Selected, Direction=LTR]
State=Default, Dir 93x44 r8 H g6 p0,12,0,12 {T "Open" Label ink-2; Count 27x18 r6 H g0 p0,6,0,6 {T "12" Caption ink-3}}
# SU/Tab [State=Default / State=Selected]
State=Default 80x67 V g4 p0,4,6,4 {Indicator 28x3 f:surface r2 o0.00; Gap 4x4; I Icon 24x24; T "Home" Caption ink-3}
# SU/Header [Direction=LTR]
Direction=LTR 393x134 V g12 p8,20,12,20 {Bar 353x44 H g8 p0,0,0,0 {I Back 44x44 f:surface s:line/1 r12 H g0 p0,0,0,0 {I Icon 22x22}; Spacer 249x1 H g0 p0,0,0,0; I Action 44x44 f:surface s:line/1 r12 H g0 p0,0,0,0 {I Icon 22x22}}; Titles 353x58 V g4 p0,0,0,0 {T "Security" Title L ink; T "Two-factor authe" Body S ink-2}}
# SU/Section head [Direction=LTR]
Direction=LTR 353x24 H g8 p0,0,0,0 {T "Tasks" Heading ink; Count 24x22 f:sunken r6 H g0 p2,8,2,8 {T "7" Caption ink-2}; Spacer 196x1 H g0 p0,0,0,0; Action 59x18 H g2 p0,0,0,0 {T "See all" Label accent; I Icon 14x14}}
# SU/App bar [Kind=Home, Direction=LTR / Kind=Module, Direction=LTR / Kind=Switcher, Direction=LTR]
Kind=Home, Directi 393x64 V g4 p8,20,8,20 {Row 353x48 H g12 p0,0,0,0 {I Avatar 40x40 f:brand r12 H g0 p0,0,0,0 {T "KN" Label on-dark}; Titles 245x48 V g2 p0,0,0,0 {T "Good morning" Body S ink-3; T "Khalid Nasser" Title ink}; I Bell 44x44 f:surface s:line/1 r12 H g0 p0,0,0,0 {I Icon/notifications 22x22; Badge 10x10 f:alert s:surface/2}}}
# SU/Module tabs [Tabs=3, Direction=LTR / Tabs=2, Direction=LTR / Tabs=4, Direction=LTR]
Tabs=3, Direction= 393x68 f:surface s:line/m V g0 p0,0,0,0 {Tabs 393x67 H g0 p0,8,0,8 {I Tab 1 126x65 V g4 p0,4,6,4 {Indicator 28x3 f:accent r2; Gap 4x4; I Icon 24x24; T "Today" Badge ink}; I Tab 2 126x67 V g4 p0,4,6,4 {Indicator 28x3 f:surface r2 o0.00; Gap 4x4; I Icon 24x24; T "History" Caption ink-3}; I Tab 3 126x67 V g4 p0,4,6,4 {Indicator 28x3 f:surface r2 o0.00; Gap 4x4; I Icon 24x24; T "Requests" Caption ink-3}}}
# SU/Card head [Direction=LTR]
Direction=LTR 353x44 H g12 p0,0,0,0 {Tile 40x40 f:accent-surface r10 H g0 p0,0,0,0 {I Icon 22x22}; Titles 269x44 V g2 p0,0,0,0 {T "Attendance" Headline ink; T "Shift 07:00 – 15" Body S ink-3}; I Chevron 20x20}
# SU/Needs you [Kind=Approve, Direction=LTR / Kind=Open, Direction=LTR]
Kind=Approve, Dire 353x130 f:surface s:line/1 r16 V g12 p14,16,14,16 {Top 319x44 H g12 p0,0,0,0 {Tile 36x36 f:warn-tint r10 H g0 p0,0,0,0 {I Icon 20x20}; Titles 271x44 V g2 p0,0,0,0 {T "Sign-in request " Headline ink; T "Chrome on Window" Body S ink-2}}; Actions 319x44 H g8 p0,0,0,0 {I Deny 157x44 f:surface s:line-strong/1 r10 H g10 p0,16,0,16 {T "Deny" Button ink}; I Approve 155x44 f:brand r10 H g10 p0,16,0,16 {T "Approve" Button on-dark}}}
# SU/Chip [State=Dropdown, Direction=LTR / State=Active, Direction=LTR / State=Option, Direction=LTR / State=Selected, Direction=LTR]
State=Dropdown, Di 127x44 f:surface s:line-strong/1 r10 H g6 p0,12,0,12 {T "High priority" Label ink; I Icon 16x16}
# SU/Search [Direction=LTR]
Direction=LTR 353x44 f:surface s:line/1 r12 H g10 p0,14,0,14 {I Icon 20x20; T "Search tasks, pr" Body ink-3}
# SU/Input [State=Default, Direction=LTR / State=Focused, Direction=LTR / State=Filled, Direction=LTR / State=Error, Direction=LTR]
State=Default, Dir 320x106 V g8 p0,0,0,0 {T "Work email" Label ink-2; Field 320x52 f:surface s:line-strong/1 r12 H g8 p0,14,0,14 {T "Enter your work " Body M ink-3}; T "We will send a c" Body S ink-3}
# SU/OTP cell [State=Empty / State=Filled / State=Focused / State=Error / State=Verified]
State=Empty 48x58 f:surface s:line-strong/1 r12 H g0 p0,0,0,0
# SU/Avatar [Size=S, Style=Tint / Size=S, Style=Solid / Size=M, Style=Tint / Size=M, Style=Solid / Size=L, Style=Tint / Size=L, Style=Solid]
Size=S, Style=Tint 28x28 f:accent-tint r8 H g0 p0,0,0,0 {T "SA" Badge accent}
# SU/Switch [State=On, Direction=LTR / State=Off, Direction=LTR]
State=On, Directio 48x28 f:accent r8 H g0 p3,3,3,3 {Knob 22x22 f:surface r6 e:Raised}
# SU/List row [Tone=Brand, Direction=LTR / Tone=Green, Direction=LTR / Tone=Neutral, Direction=LTR / Tone=Red, Direction=LTR / Tone=Warn, Direction=LTR]
Tone=Brand, Direct 353x68 H g12 p12,16,12,16 {Tile 36x36 f:accent-surface r10 H g0 p0,0,0,0 {I Icon 20x20}; Text 212x44 V g2 p0,0,0,0 {T "Two-factor authe" Body M ink; T "Approvals and of" Body S ink-3}; T "On" Body ink-2; I Chevron 16x16; Divider 289x1 f:line}
# SU/Quick action [Direction=LTR]
Direction=LTR 84x120 f:accent-surface r16 V g10 p14,12,14,12 {Tile 36x36 f:surface r10 H g0 p0,0,0,0 {I Icon 20x20}; T "Leave" Label ink; T "12 days" Caption ink-2}
# SU/Activity [Tone=OK, Direction=LTR / Tone=Accent, Direction=LTR / Tone=Warn, Direction=LTR / Tone=Neutral, Direction=LTR]
Tone=OK, Direction 353x66 H g12 p0,0,0,0 {Rail 32x66 V g4 p0,0,0,0 {Tile 32x32 f:ok-tint r10 H g0 p0,0,0,0 {I Icon 18x18}; Line 2x30 f:line r2}; Text 309x66 V g2 p6,0,16,0 {Top 309x22 H g8 p0,0,0,0 {T "Checked out" Body M ink; T "15:04" Caption ink-3}; T "Yesterday · Al Y" Body S ink-3}}
# SU/Geofence [State=Verified, Surface=Light, Direction=LTR / State=Verified, Surface=Dark, Direction=LTR / State=Checking, Surface=Light, Direction=LTR / State=Checking, Surface=Dark, Direction=LTR / State=Outside, Surface=Light, Direction=LTR / State=Outside, Surface=Dark,]
State=Verified, Su 353x70 f:surface s:line/1 r14 H g12 p10,10,10,10 {Map 48x48 f:accent-surface r10 {Grid 1x48 f:surface; Grid 48x1 f:surface; Grid 1x48 f:surface; Grid 48x1 f:surface; Geofence 30x30 f:ok-tint s:ok/1.5; You 10x10 f:accent s:surface/2}; Text 184x44 V g2 p0,0,0,0 {T "Inside Al Yasmin" Body M ink; T "Verified 06:51 ·" Body S ink-3}; I Badge 75x24 f:ok-tint r6 H g6 p4,8,4,8 {Signal 6x6 f:ok r2; T "Verified" Badge ok}}
# SU/Shift progress [Direction=LTR]
Direction=LTR 353x86 V g10 p0,0,0,0 {Top 353x36 H g6 p0,0,0,0 {T "7 h 24 m" Numeric L ink; T "of 8 h" Body S ink-3; Spacer 100x1 H g0 p0,0,0,0; T "36 min left" Label ink-2}; Blocks 353x12 H g4 p0,0,0,0 {Hour 7 41x12 f:accent r4 H g0 p0,0,0,0; Hour 8 41x12 f:accent r4 H g0 p0,0,0,0; Hour 9 41x12 f:accent r4 H g0 p0,0,0,0; Hour 10 41x12 f:accent r4 H g0 p0,0,0,0; Hour 11 41x12 f:accent r4 H g0 p0,0,0,0; Hour 12 41x12 f:accent r4 H g0 p0,0,0,0; Hour 13 41x12 f:accent r4 H g0 p0,0,0,0; Hour 14 41x12 f:sunken r4 H g0 p0,0,0,0 {Elapsed 16x12 f:accent}}; Ticks 353x18 H g0 p0,0,0,0 {T "07:00" Caption ink-3; T "09:00" Caption ink-3; T "11:00" Caption ink-3; T "13:00" Caption ink-3; T "15:00" Caption ink-3}}
# SU/Week chart [Direction=LTR]
Direction=LTR 353x190 V g14 p0,0,0,0 {Head 353x56 H g8 p0,0,0,0 {Total 235x56 V g2 p0,0,0,0 {T "This week" Label ink-2; Row 235x36 H g6 p0,0,0,0 {T "15 h 47 m" Numeric L ink; T "of 40 h" Body S ink-3}}; I SU/Status 110x24 f:accent-tint r6 H g6 p4,8,4,8 {Signal 6x6 f:accent r2; T "39% of target" Badge accent}}; Chart 353x88 H g8 p0,0,0,0 {Sun 44x88 V g6 p0,0,0,0 {Area 28x64 V g0 p0,0,0,0 {Bar 24x50 f:warn r6}; T "Sun" Caption ink-3}; Mon 44x88 V g6 p0,0,0,0 {Area 28x64 V g0 p0,0,0,0 {Bar 24x52 f:accent r6}; T "Mon" Caption ink-3}; Tue 44x86 V g6 p0,0,0,0 {Area 28x64 V g0 p0,0,0,0 {Today 24x52 f:accent-surface s:accent/1.5 r6}; T "Tue" Badge accent}; Wed 44x88 V g6 p0,0,0,0 {Area 28x64 V g0 p0,0,0,0 {Track 24x52 f:sunken r6}; T "Wed" Caption ink-3}; Thu 44x88 V g6 p0,0,0,0 {Area 28x64 V g0 p0,0,0,0 {Track 24x52 f:sunken r6}; T "Thu" Caption ink-3}; Fri 44x88 V g6 p0,0,0,0 {Area 28x64 V g0 p0,0,0,0 {Off 24x4 f:line r2}; T "Fri" Caption ink-3}; Sat 44x88 V g6 p0,0,0,0 {Area 28x64 V g0 p0,0,0,0 {Off 24x4 f:line r2}; T "Sat" Caption ink-3}; Target 8 h 353x0 s:ink-3/1}; Legend 353x18 H g16 p0,0,0,0 {On time 62x18 H g6 p0,0,0,0 {Swatch 10x10 f:accent r4; T "On time" Caption ink-2}; Late 42x18 H g6 p0,0,0,0 {Swatch 10x10 f:warn r4; T "Late" Caption ink-2}; Upcoming 77x18 H g6 p0,0,0,0 {Swatch 10x10 f:sunken s:line-strong/1 r4; T "Upcoming" Caption ink-2}}}
# SU/Day row [State=OnTime, Direction=LTR / State=Late, Direction=LTR / State=Today, Direction=LTR]
State=OnTime, Dire 353x72 H g12 p12,16,12,16 {Date 36x44 V g0 p0,0,0,0 {T "Mon" Caption ink-3; T "14" Numeric M ink}; Middle 186x36 V g8 p0,0,0,0 {T "07:01 – 15:04" Body M ink; Timeline 160x6 f:sunken r2 {Shift window 107x6 f:line-strong; Worked 107x6 f:ok r2}}; Right 75x48 V g6 p0,0,0,0 {T "8 h 03 m" Label ink; I Badge 75x24 f:ok-tint r6 H g6 p4,8,4,8 {Signal 6x6 f:ok r2; T "On time" Badge ok}}; Divider 289x1 f:line}
# SU/Stat [Direction=LTR]
Direction=LTR 100x48 V g4 p0,0,0,0 {T "Overtime" Caption ink-2; Row 100x26 H g4 p0,0,0,0 {T "0:03" Numeric M ink; T "h" Body S ink-3}}
# SU/Punch row [Direction=LTR]
Direction=LTR 353x99 V g0 p0,0,0,0 {Row 353x98 H g12 p12,0,12,0 {T "07:02" Mono M ink; Tile 32x32 f:sunken r8 H g0 p0,0,0,0 {I Icon 18x18}; Titles 255x74 V g4 p0,0,0,0 {T "Check in" Body M ink; T "Automatic · Al Y" Body S ink-3; I Sync 57x24 f:ok-tint r6 H g6 p4,8,4,8 {Signal 6x6 f:ok r2; T "Sent" Badge ok}}}; Divider 353x1 f:line}
# SU/Automatic attendance [State=Active, Direction=LTR / State=Permission, Direction=LTR]
State=Active, Dire 353x90 f:surface s:line/1 r16 H g12 p14,16,14,16 {Tile 40x40 f:ok-tint r10 H g0 p0,0,0,0 {I Icon 20x20}; Titles 188x60 V g2 p0,0,0,0 {T "Automatic attend" Label ink; T "Checks you in an" Body S ink-2}; I State 67x24 f:ok-tint r6 H g6 p4,8,4,8 {Signal 6x6 f:ok r2; T "Active" Badge ok}}
# SU/Banner [Tone=Offline, Direction=LTR / Tone=Info, Direction=LTR / Tone=Warn, Direction=LTR / Tone=Alert, Direction=LTR]
Tone=Offline, Dire 353x84 f:sunken r12 H g12 p12,14,12,14 {I Icon 20x20; Titles 293x60 V g2 p0,0,0,0 {T "No connection" Label ink; T "Showing what was" Body S ink-2}}
# SU/Task card [State=Default, Direction=LTR / State=Overdue, Direction=LTR / State=Done, Direction=LTR]
State=Default, Dir 353x165 f:surface s:line/1 r16 V g10 p14,16,14,16 {Top 319x24 H g8 p0,0,0,0 {I Priority 82x22 H g6 p0,0,0,0 {Code 24x22 f:accent r4 H g0 p2,4,2,4 {T "P3" Mono on-accent}; T "Medium" Label ink-2}; T "TASK-2026-00422" Mono ink-3; Spacer 17x1 H g0 p0,0,0,0; I Status 79x24 f:accent-tint r6 H g6 p4,8,4,8 {Signal 6x6 f:accent r2; T "Working" Badge accent}}; T "Map the chart of" Headline ink; Project 319x20 H g6 p0,0,0,0 {I Icon 14x14; T "Desert Rose Trad" Body S ink-2}; Divider 319x1 f:line; Footer 319x28 H g6 p0,0,0,0 {I Icon 14x14; T "Due 18 Dec" Label ink-2; Spacer 185x1 H g0 p0,0,0,0; I Assignee 28x28 f:accent-tint r8 H g0 p0,0,0,0}}
# SU/Code card [Direction=LTR]
Direction=LTR 353x184 f:brand r20 V g16 p20,20,20,20 e:Raised {Account 313x44 H g12 p0,0,0,0 {Logo 40x40 f:action r10 H g0 p0,0,0,0 {T "R" Heading on-action}; Name 229x44 V g2 p0,0,0,0 {T "Rimal Facilities" Body M on-dark; T "ERPNext · sara.a" Body S on-dark-2}; I Icon 20x20}; Code row 313x48 H g12 p0,0,0,0 {T "482 913" Code on-dark; Countdown 48x48 H g0 p0,0,0,0 {Track 48x48 f:brand-line; Remaining 48x48 f:accent-bright; T "18" Label on-dark}}; T "New code every 3" Body S on-dark-2}
# SU/Stepper [Direction=LTR]
Direction=LTR 353x30 H g8 p0,0,0,0 {Step 1 112x30 V g8 p0,0,0,0 {Bar 112x4 f:ok r2; Label 112x18 H g6 p0,0,0,0 {I Icon 16x16; T "Scan" Label ink-2}}; Step 2 112x30 V g8 p0,0,0,0 {Bar 112x4 f:accent r2; Label 112x18 H g6 p0,0,0,0 {T "2" Badge ink; T "Verify" Label ink}}; Step 3 112x30 V g8 p0,0,0,0 {Bar 112x4 f:sunken r2; Label 112x18 H g6 p0,0,0,0 {T "3" Badge ink-3; T "Done" Label ink-3}}}
# SU/Dialog [Direction=LTR]
Direction=LTR 329x276 f:surface r20 V g16 p24,24,24,24 e:Overlay {Tile 44x44 f:warn-tint r12 H g0 p0,0,0,0 {I Icon 22x22}; T "Check out early?" Title ink; T "You have worked " Body ink-2; Buttons 281x44 H g12 p0,0,0,0 {I Cancel 136x44 f:surface s:line-strong/1 r10 H g10 p0,16,0,16 {T "Not yet" Button ink}; I Confirm 134x44 f:brand r10 H g10 p0,16,0,16 {T "Check out" Button on-dark}}}
# SU/Bottom sheet [Direction=LTR]
Direction=LTR 393x655 f:surface rm V g0 p0,0,0,0 e:Overlay {Handle 393x16 V g0 p8,0,4,0 {Grip 36x4 f:line-strong r2}; Head 393x56 H g8 p8,20,4,20 {T "Filter tasks" Title ink; I Close 44x44 r12 H g0 p0,0,0,0 {I Icon 22x22}}; Body 393x484 V g20 p12,20,20,20 {Status 353x124 V g10 p0,0,0,0 {T "Status" Label ink-2; Chips 353x96 H g8 p0,0,0,0 {I SU/Chip 94x44 f:brand r10 H g6 p0,12,0,12 {I Icon 14x14; T "Open" Label on-dark; T "3" Caption on-dark-2}; I SU/Chip 112x44 f:brand r10 H g6 p0,12,0,12 {I Icon 14x14; T "Working" Label on-dark; T "2" Caption on-dark-2}; I SU/Chip 111x44 f:surface s:line-strong/1 r10 H g6 p0,12,0,12 {T "Completed" Label ink; T "1" Caption ink-3}; I SU/Chip 105x44 f:surface s:line-strong/1 r10 H g6 p0,12,0,12 {T "Cancelled" Label ink; T "9" Caption ink-3}}}; Priority 353x124 V g10 p0,0,0,0 {T "Priority" Label ink-2; Chips 353x96 H g8 p0,0,0,0 {I SU/Chip 123x44 f:brand r10 H g6 p0,12,0,12 {I Icon 14x14; T "P1 Urgent" Label on-dark; T "1" Caption on-dark-2}; I SU/Chip 109x44 f:brand r10 H g6 p0,12,0,12 {I Icon 14x14; T "P2 High" Label on-dark; T "3" Caption on-dark-2}; I SU/Chip 112x44 f:surface s:line-strong/1 r10 H g6 p0,12,0,12 {T "P3 Medium" Label ink; T "2" Caption ink-3}; I SU/Chip 88x44 f:surface s:line-strong/1 r10 H g6 p0,12,0,12 {T "P4 Low" Label ink; T "1" Caption ink-3}}}; Due 353x72 V g10 p0,0,0,0 {T "Due" Label ink-2; Chips 353x44 H g8 p0,0,0,0 {I SU/Chip 80x44 f:surface s:line-strong/1 r10 H g6 p0,12,0,12 {T "Today" Label ink; T "2" Caption ink-3}; I SU/Chip 123x44 f:brand r10 H g6 p0,12,0,12 {I Icon 14x14; T "This week" Label on-dark; T "5" Caption on-dark-2}; I SU/Chip 104x44 f:surface s:line-strong/1 r10 H g6 p0,12,0,12 {T "Any time" Label ink; T "12" Caption ink-3}}}; Project 353x72 V g10 p0,0,0,0 {T "Project" Label ink-2; Chips 353x44 H g8 p0,0,0,0 {I SU/Chip 121x44 f:surface s:line-strong/1 r10 H g6 p0,12,0,12 {T "All projects" Label ink; I Icon 16x16}}}}; Actions 393x65 s:line/m H g12 p12,20,8,20 {I SU/Button 77x44 f:surface s:line-strong/1 r10 H g10 p0,16,0,16 {T "Reset" Button ink}; I SU/Button 264x44 f:action r10 H g10 p0,16,0,16 e:Glow {T "Show 3 tasks" Button on-action}}; I Home indicator 393x34 {Bar 134x5 f:? r3}}
# SU/Attachment [State=Empty, Direction=LTR / State=Attached, Direction=LTR]
State=Empty, Direc 353x70 f:surface s:line-strong/1 r12 H g12 p12,16,12,12 {Tile 40x40 f:accent-surface r10 H g0 p0,0,0,0 {I Icon/attach-outlin 22x22}; Titles 239x44 V g2 p0,0,0,0 {T "Add a receipt" Body M ink; T "Photo or PDF · o" Body S ink-3}; I End icon 20x20}
# SU/Quantity []
SU/Quantity 353x82 f:surface s:line-strong/1 r16 H g12 p12,12,12,12 {I Less 56x56 f:surface s:line/1 r12 H g0 p0,0,0,0 {I Icon 22x22}; Count 191x54 V g0 p0,0,0,0 {T "118" Numeric L ink; T "Nos" Caption ink-3}; I More 56x56 f:surface s:line/1 r12 H g0 p0,0,0,0 {I Icon 22x22}}
# SU/Check row [State=On, Direction=LTR / State=Off, Direction=LTR]
State=On, Directio 353x60 H g12 p8,0,8,0 {Box 26x26 f:accent r8 H g0 p0,0,0,0 {I Icon/checkmark 16x16}; Titles 315x44 V g2 p0,0,0,0 {T "I have read the " Body M ink; T "Required for rem" Body S ink-3}}
# SU/To-do row [State=Open, Direction=LTR / State=Overdue, Direction=LTR / State=Done, Direction=LTR]
State=Open, Direct 
```

Not shown above because the export was cut: To-do row (72 high: box 26x26 r8, titles, priority, divider), Message (chat bubble, `brand` fill, r16, Body M `on-dark`), Composer (field `surface`, `accent` border 1.5 when focused, r12, mic and send icons), Skeleton (`sunken` bars, r6). Use the pictures for these.

## Colours per variant

```
# SU/Button
Style=Primary, Size=L 56 → Style=Prim:action e:Glow{Label:on-action,Icon{Glyph:on-action}}
Style=Dark, Size=L 56 → Style=Dark:brand{Label:on-dark,Icon{Glyph:on-dark}}
Style=Secondary, Size=L 56 → Style=Seco:surface/line-strong1{Label:ink,Icon{Glyph:ink}}
Style=Tertiary, Size=L 56 → Style=Tert{Label:accent,Icon{Glyph:accent}}
Style=Danger, Size=L 56 → Style=Dang:alert-tint{Label:alert,Icon{Glyph:alert}}
# SU/Icon button
Style=Outline 44 → Style=Outl:surface/line1{Icon{Glyph:ink}}
Style=Plain 44 → Style=Plai{Icon{Glyph:ink}}
Style=Tint 44 → Style=Tint:accent-surface{Icon{Glyph:accent}}
Style=Inverse 44 → Style=Inve:brand{Icon{Glyph:on-dark}}
Style=Accent 44 → Style=Acce:action{Icon{Glyph:on-action}}
# SU/Punch
State=In 72 → State=In, :action e:Glow{Tile:veil{Icon},Text{Title:on-action,Subtitle:on-action},Icon{Glyph:on-action}}
State=Out 72 → State=Out,:brand{Tile:brand-2{Icon},Text{Title:on-dark,Subtitle:on-dark-2},Icon{Glyph:on-dark}}
State=Working 72 → State=Work:accent-pressed{Tile:veil{Spinner},Text{Title:on-dark,Subtitle:on-dark}}
State=Done 74 → State=Done:ok-tint/ok1{Tile:ok{Icon},Text{Title:ink,Subtitle:ok}}
State=Blocked 75 → State=Bloc:surface/alert1.5{Tile:alert-tint{Icon},Text{Title:ink,Subtitle:alert},Icon{Glyph:accent}}
State=Break 75 → State=Brea:surface/warn1.5{Tile:warn-tint{Icon},Text{Title:ink,Subtitle:ink-2},Icon{Glyph:ink}}
State=Offline 72 → State=Offl:sunken{Tile:surface{Icon},Text{Title:ink-2,Subtitle:ink-3},Icon{Glyph:ink-3}}
# SU/Status
Tone=Neutral, Surface=Light 24 → Tone=Neutr:sunken{Signal:ink-3,Label:ink-2}
Tone=Neutral, Surface=Dark 24 → Tone=Neutr:brand-2{Signal:on-dark-2,Label:on-dark-2}
Tone=Accent, Surface=Light 24 → Tone=Accen:accent-tint{Signal:accent,Label:accent}
Tone=Accent, Surface=Dark 24 → Tone=Accen:brand-2{Signal:accent-bright,Label:accent-bright}
Tone=OK, Surface=Light 24 → Tone=OK, S:ok-tint{Signal:ok,Label:ok}
Tone=OK, Surface=Dark 24 → Tone=OK, S:brand-2{Signal:ok-bright,Label:ok-bright}
Tone=Warn, Surface=Light 24 → Tone=Warn,:warn-tint{Signal:warn,Label:warn}
Tone=Warn, Surface=Dark 24 → Tone=Warn,:brand-2{Signal:warn-bright,Label:warn-bright}
Tone=Alert, Surface=Light 24 → Tone=Alert:alert-tint{Signal:alert,Label:alert}
Tone=Alert, Surface=Dark 24 → Tone=Alert:brand-2{Signal:alert-bright,Label:alert-bright}
# SU/Priority
Level=Urgent 22 → Level=Urge{Code:alert{Text:on-accent},Label:alert}
Level=High 22 → Level=High{Code:warn{Text:on-accent},Label:warn}
Level=Medium 22 → Level=Medi{Code:accent{Text:on-accent},Label:ink-2}
Level=Low 22 → Level=Low,{Code:sunken{Text:ink-2},Label:ink-2}
# SU/Toast
Tone=Success 64 → Tone=Succe:brand e:Overlay{Tile:ok{Icon},Text{Title:on-dark,Body:on-dark-2},Action:accent-bright}
Tone=Info 64 → Tone=Info,:brand e:Overlay{Tile:action{Icon},Text{Title:on-dark,Body:on-dark-2},Action:accent-bright}
Tone=Warn 64 → Tone=Warn,:brand e:Overlay{Tile:warn{Icon},Text{Title:on-dark,Body:on-dark-2},Action:accent-bright}
Tone=Error 64 → Tone=Error:brand e:Overlay{Tile:alert{Icon},Text{Title:on-dark,Body:on-dark-2},Action:accent-bright}
# SU/Segment
State=Default 44 → State=Defa{Label:ink-2,Count{Number:ink-3}}
State=Selected 44 → State=Sele:surface e:Raised{Label:ink,Count:accent-tint{Number:accent}}
# SU/Needs you
Kind=Approve 130 → Kind=Appro:surface/line1{Top{Tile:warn-tint,Titles},Actions{Deny:surface/line-strong1,Approve:brand}}
Kind=Open 96 → Kind=Open,:surface/line1{Top{Tile:alert-tint,Titles,Chevron}}
# SU/Chip
State=Dropdown 44 → State=Drop:surface/line-strong1{Label:ink,Icon{Glyph:ink-2}}
State=Active 44 → State=Acti:accent-tint{Label:accent,Icon{Glyph:accent}}
State=Option 44 → State=Opti:surface/line-strong1{Label:ink,Count:ink-3}
State=Selected 44 → State=Sele:brand{Icon{Glyph:on-dark},Label:on-dark,Count:on-dark-2}
# SU/Input
State=Default 106 → State=Defa{Label:ink-2,Field:surface/line-strong1{Value:ink-3},Helper:ink-3}
State=Focused 106 → State=Focu{Label:ink-2,Field:surface/accent1.5 e:Focus{Value:ink,Caret:accent,Spacer},Helper:ink-3}
State=Filled 106 → State=Fill{Label:ink-2,Field:surface/line-strong1{Value:ink},Helper:ink-3}
State=Error 106 → State=Erro{Label:ink-2,Field:surface/alert1.5{Value:ink,Icon},Helper:alert}
# SU/OTP cell
State=Empty 58 → State=Empt:surface/line-strong1
State=Filled 58 → State=Fill:surface/line-strong1{Digit:ink}
State=Focused 58 → State=Focu:surface/accent2 e:Focus{Caret:accent}
State=Error 58 → State=Erro:alert-tint/alert1.5{Digit:alert}
State=Verified 58 → State=Veri:ok-tint/ok1.5{Digit:ok}
# SU/Avatar
Size=S, Style=Tint 28 → Size=S, St:accent-tint{Initials:accent}
Size=S, Style=Solid 28 → Size=S, St:brand{Initials:on-dark}
Size=M, Style=Tint 40 → Size=M, St:accent-tint{Initials:accent}
Size=M, Style=Solid 40 → Size=M, St:brand{Initials:on-dark}
Size=L, Style=Tint 64 → Size=L, St:accent-tint{Initials:accent}
Size=L, Style=Solid 64 → Size=L, St:brand{Initials:on-dark}
# SU/Switch
State=On 28 → State=On, :accent{Knob:surface e:Raised}
State=Off 28 → State=Off,:line-strong{Knob:surface e:Raised}
# SU/List row
Tone=Brand 68 → Tone=Brand{Tile:accent-surface{Icon},Text{Title:ink,Meta:ink-3},Value:ink-2,Chevron{Glyph:ink-3},Divider:line}
Tone=Green 68 → Tone=Green{Tile:ok-tint{Icon},Text{Title:ink,Meta:ink-3},Value:ink-2,Chevron{Glyph:ink-3},Divider:line}
Tone=Neutral 68 → Tone=Neutr{Tile:sunken{Icon},Text{Title:ink,Meta:ink-3},Value:ink-2,Chevron{Glyph:ink-3},Divider:line}
Tone=Red 68 → Tone=Red, {Tile:alert-tint{Icon},Text{Title:ink,Meta:ink-3},Value:ink-2,Chevron{Glyph:ink-3},Divider:line}
Tone=Warn 68 → Tone=Warn,{Tile:warn-tint{Icon},Text{Title:ink,Meta:ink-3},Value:ink-2,Chevron{Glyph:ink-3},Divider:line}
# SU/Activity
Tone=OK 66 → Tone=OK, D{Rail{Tile:ok-tint,Line:line},Text{Top,Meta:ink-3}}
Tone=Accent 66 → Tone=Accen{Rail{Tile:accent-tint,Line:line},Text{Top,Meta:ink-3}}
Tone=Warn 66 → Tone=Warn,{Rail{Tile:warn-tint,Line:line},Text{Top,Meta:ink-3}}
Tone=Neutral 66 → Tone=Neutr{Rail{Tile:sunken,Line:line},Text{Top,Meta:ink-3}}
# SU/Geofence
State=Verified, Surface=Light 70 → State=Veri:surface/line1{Map:accent-surface{Grid:surface,Grid:surface,Grid:surface,Grid:surface,Geofence:ok-tint/ok1.5,You:accent/surface2},Text{Title:ink,Meta:ink-3},Badge:ok-tint{Signal:ok,Label:ok}}
State=Verified, Surface=Dark 68 → State=Veri:brand-2{Map:brand{Grid:brand-line,Grid:brand-line,Grid:brand-line,Grid:brand-line,Geofence:veil/ok-bright1.5,You:accent-bright/brand2},Text{Title:on-dark,Meta:on-dark-2},Badge:brand-2{Signal:ok-bright,Label:ok-bright}}
State=Checking, Surface=Light 70 → State=Chec:surface/line1{Map:accent-surface{Grid:surface,Grid:surface,Grid:surface,Grid:surface,Geofence:sunken/ink-31.5,You:ink-3/surface2},Text{Title:ink,Meta:ink-3},Badge:sunken{Signal:ink-3,Label:ink-2}}
State=Checking, Surface=Dark 68 → State=Chec:brand-2{Map:brand{Grid:brand-line,Grid:brand-line,Grid:brand-line,Grid:brand-line,Geofence:veil/on-dark-21.5,You:on-dark-2/brand2},Text{Title:on-dark,Meta:on-dark-2},Badge:brand-2{Signal:on-dark-2,Label:on-dark-2}}
State=Outside, Surface=Light 70 → State=Outs:surface/line1{Map:accent-surface{Grid:surface,Grid:surface,Grid:surface,Grid:surface,Geofence:alert-tint/alert1.5,You:accent/surface2},Text{Title:ink,Meta:ink-3},Badge:alert-tint{Signal:alert,Label:alert}}
State=Outside, Surface=Dark 68 → State=Outs:brand-2{Map:brand{Grid:brand-line,Grid:brand-line,Grid:brand-line,Grid:brand-line,Geofence:veil/alert-bright1.5,You:accent-bright/brand2},Text{Title:on-dark,Meta:on-dark-2},Badge:brand-2{Signal:alert-bright,Label:alert-bright}}
# SU/Banner
Tone=Offline 84 → Tone=Offli:sunken{Icon{Glyph:ink-2},Titles{Title:ink,Meta:ink-2}}
Tone=Info 64 → Tone=Info,:accent-surface{Icon{Glyph:accent},Titles{Title:ink,Meta:ink-2}}
Tone=Warn 64 → Tone=Warn,:warn-tint{Icon{Glyph:warn},Titles{Title:ink,Meta:ink-2}}
Tone=Alert 64 → Tone=Alert:alert-tint{Icon{Glyph:alert},Titles{Title:ink,Meta:ink-2}}
# SU/Attachment
State=Empty 70 → State=Empt:surface/line-strong1{Tile:accent-surface{Icon/attac},Titles{Title:ink,Meta:ink-3},End icon{Glyph:ink-2}}
State=Attached 70 → State=Atta:surface/line-strong1{Tile:sunken{Icon/docum},Titles{Title:ink,Meta:ink-3},End icon{Glyph:ink-2}}
# SU/Check row
State=On 60 → State=On, {Box:accent{Icon/check},Titles{Title:ink,Meta:ink-3}}
State=Off 60 → State=Off,{Box:surface/line-strong2,Titles{Title:ink,Meta:ink-3}}
# SU/To-do row
State=Open 72 → State=Open{Box:surface/line-strong2,Titles{Title:ink,Meta:ink-3},Priority{Code:accent,Label:ink-2},Divider:line}
State=Overdue 72 → State=Over{Box:surface/line-strong2,Titles{Title:ink,Meta:alert},Priority{Code:accent,Label:ink-2},Divider:line}
State=Done 72 → State=Done{Box:ok{Icon/check},Titles{Title:ink-3,Meta:ink-3},Priority{Code:accent,Label:ink-2},Divider:line}
```

## Text styles (name|family|weight|size|line height|letter spacing %)

```
Display XL|Archivo|SemiBold|80|80|-3P
Display|Archivo|Bold|40|44|-2P
Title L|Archivo|Bold|28|34|-1.5P
Title|Archivo|Bold|20|26|-1P
Headline|Archivo|SemiBold|16|22|-0.3P
Body|Archivo|Regular|15|22|0P
Body S|Archivo|Regular|14|20|0P
Label|Archivo|SemiBold|14|18|0P
Button|Archivo|SemiBold|16|20|0P
Numeric L|Archivo|SemiBold|32|36|-2P
Numeric M|Archivo|SemiBold|22|26|-1P
Mono|IBM Plex Mono|Medium|13|18|0P
Mono M|IBM Plex Mono|Medium|14|20|0P
Code|IBM Plex Mono|SemiBold|36|40|-2P
Heading|Archivo|Bold|18|24|-0.5P
Body M|Archivo|Medium|15|22|0P
Caption|Archivo|Medium|13|18|0P
Badge|Archivo|SemiBold|13|16|1P
AR/Title L|Noto Sans Arabic|Bold|28|40|0P
AR/Title|Noto Sans Arabic|Bold|20|30|0P
AR/Heading|Noto Sans Arabic|Bold|18|28|0P
AR/Headline|Noto Sans Arabic|SemiBold|16|26|0P
AR/Body|Noto Sans Arabic|Regular|15|26|0P
AR/Body M|Noto Sans Arabic|Medium|15|26|0P
AR/Body S|Noto Sans Arabic|Regular|14|22|0P
AR/Label|Noto Sans Arabic|SemiBold|14|22|0P
AR/Caption|Noto Sans Arabic|Medium|13|20|0P
AR/Badge|Noto Sans Arabic|SemiBold|13|20|0P
AR/Button|Noto Sans Arabic|SemiBold|16|24|0P
AR/Numeric L|Noto Sans Arabic|SemiBold|32|44|0P
AR/Numeric M|Noto Sans Arabic|SemiBold|22|32|0P
AR/Display|Noto Sans Arabic|Bold|40|54|0P
```
