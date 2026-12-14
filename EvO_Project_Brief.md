# EvO Project Brief

**EvO (Event Organizers): Event Management, RSVP and QR Check-in Platform**
Software Engineering Lab semester project, Uttara University, Batch 61 (E). Presentation: Thursday 17 December 2026.

## What it is
A web app where a host creates an event and shares one link. Guests open the link, see the event info, RSVP and get a personal QR code. At the venue, staff scan the QR code to let guests in. The host sees live guest counts.

**Problem:** invitations by card, Facebook or WhatsApp give no reliable guest count, scatter venue info, and give no control over who enters private events.

## How it works
1. A person registers or logs in (one account per email, no role chosen) and picks a view on the role page: Host, Guest or Staff.
2. As host they create an event (public or private; past dates refused), get a shareable link and add check-in staff by email.
3. A guest opens the link (private events need an invite code), sees venue info and announcements, and RSVPs Yes / No / Maybe with up to 5 plus-ones. No login is needed.
4. A "Yes" creates a unique QR code. A no-login guest also gets a secret ticket link to see the QR and change the answer.
5. At the entrance, staff scan the QR with a phone camera app, or take the code, and type or paste it into the check-in page. Unused: allowed and logged. Invalid or used: rejected. There is no built-in camera scanner.
6. The host dashboard shows RSVP counts, VIP guests, arrived vs. RSVP'd, search and filter, and CSV export.

## Roles (per event, not per account)
- **Host:** the events I created.
- **Guest:** the events I RSVP'd to.
- **Check-in staff:** the events where a host added my email.
- **Admin:** a separate account type; security logs are available through an API route (no admin screen).

## RSVP ownership rules
- An email that already has an RSVP is refused on the event page unless its owner is logged in. Changes go through the ticket link or My RSVPs.
- Registering or logging in links earlier RSVPs with that email to the account and ends the old ticket links.
- One account holds one linked RSVP per event.

## Known limits
Emails are not verified; there is no forgot-password; whoever holds a ticket link holds that ticket; the first scan of a QR wins.

## Modules and owners
| Member | Module | Features |
|---|---|---|
| 1 | Authentication | Register, login, bcrypt password hashing, roles, login attempt limit, session timeout, admin security log |
| 2 | Event Management | Create, edit, delete event, public/private, shareable link, venue info page, announcements, schedule page and countdown |
| 3 | RSVP and Guests | RSVP, duplicate prevention, host dashboard counts, invite code, VIP details (title, table number, notes), plus-one count, CSV export, search and filter |
| 4 | QR Check-in | Unique QR per confirmed guest, validation, reject invalid or reused codes, entry log, check-in statistics |

**5th member (optional, may be irregular):** takes small independent tasks from the modules (announcements and schedule page from M2, CSV export and search/filter from M3, check-in statistics from M4, collecting test results). If he is absent, the original module owner does the task.

**Event Extras (current plan):** Member 4 builds a basic version after QR check-in: host-added custom info section and FAQ on an event's own link. More block types (such as polls) are future work.

## Team status (December)
The faculty told Members 1, 2 and 3 to divide Member 4's work (no work received). The optional fifth member has no commits. Members 1 and 3 were unavailable in the final week, so Member 2 did the remaining work from his own account.

## Out of scope (future work)
Photo gallery with upload and download, live chat, kids' games, real SMS/email sending (notifications are simulated now), native mobile app, more Event Extras blocks.

## Tech stack
Plain HTML, CSS and JavaScript frontend, Node.js with Express backend, MySQL database, bcrypt, a QR code library, Thunder Client for API testing, express-session for login, draw.io for UML, VS Code, Git and GitHub.

**Core tables:** Users, Events, Guests, RSVPs, QRCodes, CheckInLogs, LoginAttempts, EventExtras, Announcements, EventStaff.

## SDLC: Incremental (weekly Agile-style review)
- **Increment 1 (mid Oct to early Nov):** authentication, event creation, shareable link
- **Increment 2 (Nov):** RSVP with plus-one, host dashboard, venue info, announcements, VIP details
- **Increment 3 (late Nov to early Dec):** QR check-in with statistics, CSV export, Event Extras (basic), final testing, report, demo

## Course rules (from the teacher)
- Must have frontend, backend and database.
- Git/GitHub is mandatory. Individual commit histories are checked.
- Progress is checked in every lab, so there must always be something to show.
- Test cases and test results must be written and documented.
- Every member must understand the whole project and may be asked about any part.
- Deliverables: proposal (submitted), final report (hard copy), presentation, live demo.
- A small, complete, well-documented project beats a large unfinished one. Do not add features outside this brief.

## UML (in the proposal)
Use case, activity (guest flow), class (User, Event, Guest, RSVP, QRCode, CheckInLog, EventExtra, LoginAttempt), sequence (RSVP to QR to check-in).
