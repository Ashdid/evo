# EvO Progress Checklist

Software Engineering Lab, Uttara University, Batch 61 (E). Presentation and demo: **Thursday 17 December 2026**.

**How to use this file:** `[x]` means merged into `main`. `[ ]` means not done. A tick does **not** mean a written test result exists: results are tracked under "testing and documentation".

Last updated: 15 December 2026 (by Member 2, all sections, because Members 1 and 3 were unavailable)

---

## Overall plan

| Increment | Content | Status |
|---|---|---|
| 1 | Authentication, event creation, shareable link | Done |
| 2 | RSVP with plus-one, host dashboard, venue info, announcements, VIP details | Done |
| 3 | QR check-in with statistics, entry log, Event Extras (basic), final testing, report, demo | Code done; testing, report and demo left |

## Key dates

| Day | Goal |
|---|---|
| Wed 16 Dec | Freeze features. Run tests, take screenshots, final report, UML, one full demo run |
| Thu 17 Dec | Rehearse and present |

---

## After faculty feedback (week of 15 December, Member 2)

- [x] Past dates blocked on create and edit
- [x] One account per email; Host / Guest / Staff depend on the event
- [x] Role page and role switcher
- [x] Host adds check-in staff by email; staff area and per-event check-in screen
- [x] RSVP ownership: ticket page, My RSVPs, existing email refused without login
- [x] Home page polish and bolder layout

---

## Member 4's work: divided by the faculty's decision

Member 4 has not provided a GitHub account and no work has been received. The faculty told Members 1, 2 and 3 to divide his work and complete the project. His tasks now sit in their sections, marked "(took over from Member 4)".

**QR agreement (shared tables)**
- **Member 3** creates a row in `QRCodes` when an RSVP with status "yes" is saved: `rsvp_id` = the new RSVP id, `code_token` = random 32 hex characters, `is_used` = 0. If a guest changes the answer away from "yes", the QR must be removed or disabled. "No" and "Maybe" get no QR. The QR image contains only the token text.
- **Member 1** checks a scanned token: not found or wrong event gives `invalid`, already used gives `already_used`, otherwise set `is_used` = 1 and `used_at` = now, and the result is `allowed`. Every scan writes one row in `CheckInLogs` (`event_id`, `qr_code_id` empty if invalid, `staff_id`, `result`).
- **Member 2** shows the entry log to the host (reads `CheckInLogs`). Done.
- **Statistics:** arrived = `QRCodes` with `is_used` = 1 for that event, compared with the Yes RSVPs.

---

## Team setup (leader)

- [x] GitHub repository, folder structure, `.gitignore`, `.env.example`
- [x] README with setup steps and team rules
- [x] MySQL database with all tables (`database/schema.sql`)
- [x] Express server and database connection (`/api/health`)
- [x] Handoff guides for new members
- [x] Database update guide for teammates (`database-update-guide.md`)


---

## Member 1: Authentication (Karniz Fatema Neela)

- [x] Laptop setup
- [x] User registration with bcrypt password hashing
- [x] Login with password check and login attempt log
- [x] Register and login pages (frontend)
- [x] Sessions: login saves `req.session.userId` and `role`, logout, `/api/auth/me`
- [x] Role checks (`requireLogin`, `requireRole`)
- [x] QR check-in: validate a code, reject invalid or reused codes, write the entry log row (took over from Member 4)
- [x] Staff check-in page (staff type or paste the code) (took over from Member 4)
- [x] Login attempt limit (5 wrong tries)
- [x] Session timeout
- [x] Admin security log (API route only, no admin screen)

---

## Member 2: Event Management (Ashfaq Habib Zadid)

**Done**
- [x] Create event, public or private setting, unique shareable link
- [x] Open an event using its link, with the create-event page and event page
- [x] Event creation uses the logged-in user as host
- [x] Invite code for private events (random or typed by the host), and the invite code box for guests
- [x] Host manage page: share link, invite code, and edit form
- [x] Venue info (location, directions, Wi-Fi): host adds it on the manage page, shown on the event page
- [x] Edit event (manage page)
- [x] Delete event (manage page)
- [x] Announcements: host posts them on the manage page, shown on the event page
- [x] Countdown to the event start on the event page
- [x] RSVP form at the bottom of the event page: name and email, no login needed (integration with Member 3's route)
- [x] A guest could change their RSVP with the same email (later replaced by the ownership rules)
- [x] Event Extras (basic): custom info and FAQ blocks, switched on or off by the host (took over from Member 4)
- [x] Entry log for the host: page and route that list the scans from `CheckInLogs` (took over from Member 4). Check-in is merged, so scans appear here


---

## Member 3: RSVP and Guest Management (Mariya Anjum Rifa)

- [x] Laptop setup
- [x] RSVP route: Yes / No / Maybe, plus-one count
- [x] Invite code check on the RSVP route for private events
- [x] Host dashboard route (Yes / No / Maybe counts and headcount)
- [x] Host dashboard page
- [x] RSVP route changed to name and email, and a second answer updates the first (done by the leader as integration; Member 3 pulled and read it). The old `rsvp.html` page is no longer used
- [x] Dashboard route uses the logged-in user instead of the temporary host id (401 if not logged in, 403 if not the host)
- [x] QR code created when an RSVP "yes" is saved, removed if the answer changes away from "yes", and shown to the guest on the event page (took over from Member 4)
- [x] Check-in statistics on the dashboard: arrived vs. RSVP'd (took over from Member 4)
- [x] VIP guest details (title, table number, notes): host-only route, VIP guests shown on the dashboard, and a VIP form on the dashboard guest list (an "Edit VIP" button on each guest)
- [x] Dashboard guest list with search (name or email) and filter (Yes / No / Maybe)
- [x] Guest list CSV export: host-only download link on the dashboard (name, email, answer, plus-ones, VIP details)
- [x] Dashboard sends a logged-out visitor to the login page (with `?next=` set to the dashboard address) and links to the event manage page


---

## Member 4: QR Check-in (MD Biplob Islam)

No GitHub account and no work received. The faculty told Members 1, 2 and 3 to divide his work (see above). His tasks are listed in their sections.

---

## Future work (not part of this version)

Live chat, kids' games, real SMS or email sending, native mobile app, photo gallery, more Event Extras block types (such as polls), a dedicated event schedule page (a host can show a schedule today as a custom info block), a built-in camera scanner, and email verification for RSVPs.

---

## Decisions we made

- Frontend is plain HTML, CSS and JavaScript (no React).
- Event Extras is custom info and FAQ only. Poll is future work.
- API testing is done with Thunder Client in VS Code, because Postman's agent would not install.
- Plus-one limit is 5.
- Private events need an invite code (6 to 20 letters and numbers, case-sensitive).
- Sessions are used for login (not JWT), as in the proposal.
- The faculty told Members 1, 2 and 3 to divide Member 4's work. The split and the QR table agreement are above.
- Guests can RSVP with no login and get a secret ticket link. An existing email is refused unless its owner is logged in.
- One account per email; roles belong to events. Emails are not verified (known limit).
- Hosts create an event with a short form and then edit details (venue, extras, announcements) on a manage page.
- The countdown is done. A dedicated event schedule page is future work.