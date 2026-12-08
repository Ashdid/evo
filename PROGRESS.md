# EvO Progress Checklist

Software Engineering Lab, Uttara University, Batch 61 (E). Final demo: **Thursday 10 December 2026**.

**How to use this file:** `[x]` means done and tested, `[ ]` means not done yet. Each member updates **only their own section** and commits it from their own account (message like `docs: update progress`). Tick a box only when the task is merged into `main` and its tests passed.

Last updated: 8 December 2026 (Member 3 section)

---

## Overall plan

| Increment | Content | Status |
|---|---|---|
| 1 | Authentication, event creation, shareable link | Done |
| 2 | RSVP with plus-one, host dashboard, venue info, announcements, VIP details | Nearly done (VIP details left) |
| 3 | QR check-in with statistics, entry log, Event Extras (basic), final testing, report, demo | In progress (Event Extras and entry log page done; QR creation, QR check-in and statistics left, shared by Members 1, 2 and 3) |

## Key dates

| Day | Goal |
|---|---|
| Sat 5 to Mon 7 Dec | Core work merged: role checks, QR creation, QR check-in, staff check-in page |
| Tue 8 Dec | **Freeze new features.** Bug fixes only. Everyone runs their tests and takes screenshots |
| Wed 9 Dec | Final report, UML diagrams, presentation, one full demo run |
| Thu 10 Dec | Final demo |

If time runs short, cut in this order: admin security log, search and filter, CSV export. Cut items are shown as "not completed" or future work, never as finished.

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
- [ ] Check the old branch `member_1` and delete it if it is not needed

---

## Member 1: Authentication (Karniz Fatema Neela)

- [x] Laptop setup
- [x] User registration with bcrypt password hashing
- [x] Login with password check and login attempt log
- [x] Register and login pages (frontend)
- [x] Sessions: login saves `req.session.userId` and `role`, logout, `/api/auth/me`
- [ ] Role checks (`requireLogin`, `requireRole`)
- [ ] QR check-in: validate a code, reject invalid or reused codes, write the entry log row (took over from Member 4)
- [ ] Staff check-in page (staff type or paste the code) (took over from Member 4)
- [ ] Login attempt limit (5 wrong tries)
- [ ] Session timeout
- [ ] Admin security log (cut first if time runs short)
- [x] First test results committed (TC-AUTH-01 to 10, `docs/test-cases/auth-tests.md`)
- [ ] Later test results (TC-AUTH-11 to 13, TC-UI-01 to 08) added for the final report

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
- [x] A guest can change their RSVP with the same email (faculty feedback)
- [x] Event Extras (basic): custom info and FAQ blocks, switched on or off by the host (took over from Member 4)
- [x] Entry log for the host: page and route that list the scans from `CheckInLogs` (took over from Member 4). It fills up when Member 1's check-in is merged

**To do**
- [ ] Write Event Management test results in a document
- [ ] Final UML diagrams (use case, activity, class, sequence) for the final report
- [ ] Final report, presentation, and demo rehearsal (with the team)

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
- [ ] Test results written in `docs/test-cases/` and screenshots collected (TC-RSVP-13 and 15 were never run)

---

## Member 4: QR Check-in (MD Biplob Islam)

No GitHub account and no work received. The faculty told Members 1, 2 and 3 to divide his work (see above). His tasks are listed in their sections.

---

## Whole team: testing and documentation

- [x] Project proposal submitted, with 4 UML diagrams
- [x] Increment 1 progress report
- [x] Increment 2 progress report
- [ ] Weekly progress reports for later increments
- [ ] Test cases and results written by every member
- [ ] Every member has real commits in their own name on GitHub
- [ ] Final UML diagrams (use case, activity, class, sequence) in the final report
- [ ] Final report (hard copy)
- [ ] Presentation
- [ ] Live demo (checked end to end: create event, RSVP, QR check-in)

---

## Decisions needed from the leader

- [ ] Lock time after 5 wrong password tries (not fixed in the proposal, Member 1 suggests 15 minutes)
- [ ] Old branch `member_1`: keep or delete?

---

## Optional fifth member (if he joins)

The proposal lets him take small, independent tasks. If he is absent, the module owner does them.

- [ ] Guest list CSV export, dashboard search and filter (from Member 3)
- [ ] Collecting test results for the testing report

---

## Future work (not part of this version)

Live chat, kids' games, real SMS or email sending, native mobile app, photo gallery, more Event Extras block types (such as polls), a dedicated event schedule page (a host can show a schedule today as a custom info block), optional guest accounts linked by email with a "My RSVPs" page, and email verification for RSVPs.

---

## Decisions we made

- Frontend is plain HTML, CSS and JavaScript (no React).
- Event Extras is custom info and FAQ only. Poll is future work.
- API testing is done with Thunder Client in VS Code, because Postman's agent would not install.
- Plus-one limit is 5.
- Private events need an invite code (6 to 20 letters and numbers, case-sensitive).
- Sessions are used for login (not JWT), as in the proposal.
- The faculty told Members 1, 2 and 3 to divide Member 4's work. The split and the QR table agreement are above.
- Guests RSVP with name and email, with no login. The same email can change its answer. Guest accounts and "My RSVPs" are future work. Known limit: emails are not verified.
- Hosts create an event with a short form and then edit details (venue, extras, announcements) on a manage page.
- The countdown is done. A dedicated event schedule page is future work.