# EvO Progress Checklist

Software Engineering Lab, Uttara University, Batch 61 (E). Final demo: **Thursday 10 December 2026**.

**How to use this file:** `[x]` means done and tested, `[ ]` means not done yet. Each member updates **only their own section** and commits it from their own account (message like `docs: update progress`). Tick a box only when the task is merged into `main` and its tests passed.

Last updated: 5 December 2026

---

## Overall plan

| Increment | Content | Status |
|---|---|---|
| 1 | Authentication, event creation, shareable link | Done |
| 2 | RSVP with plus-one, host dashboard, venue info, announcements, VIP details | In progress (RSVP, invite code and dashboard done; venue info, announcements and VIP left) |
| 3 | QR check-in with statistics, entry log, Event Extras (basic), final testing, report, demo | Not started (QR work is now shared by Members 1, 2 and 3, see below) |

## Key dates

| Day | Goal |
|---|---|
| Sat 5 to Mon 7 Dec | Core work merged: role checks, QR creation, QR check-in, venue info, entry log |
| Tue 8 Dec | **Freeze new features.** Bug fixes only. Everyone runs their tests and takes screenshots |
| Wed 9 Dec | Final report, UML diagrams, presentation, one full demo run |
| Thu 10 Dec | Final demo |

If time runs short, cut in this order: schedule page and countdown, admin security log, search and filter, CSV export. Cut items are shown as "not completed" or future work, never as finished.

---

## Member 4's work: divided by the faculty's decision

Member 4 has not provided a GitHub account and no work has been received. The faculty told Members 1, 2 and 3 to divide his work and complete the project. His tasks now sit in their sections, marked "(took over from Member 4)".

**QR agreement (shared tables)**
- **Member 3** creates a row in `QRCodes` when an RSVP with status "yes" is saved: `rsvp_id` = the new RSVP id, `code_token` = random 32 hex characters, `is_used` = 0. "No" and "Maybe" get no QR. The QR image contains only the token text.
- **Member 1** checks a scanned token: not found or wrong event gives `invalid`, already used gives `already_used`, otherwise set `is_used` = 1 and `used_at` = now, and the result is `allowed`. Every scan writes one row in `CheckInLogs` (`event_id`, `qr_code_id` empty if invalid, `staff_id`, `result`).
- **Member 2** shows the entry log to the host (reads `CheckInLogs`).
- **Statistics:** arrived = `QRCodes` with `is_used` = 1 for that event, compared with the Yes RSVPs.

---

## Team setup (leader)

- [x] GitHub repository, folder structure, `.gitignore`, `.env.example`
- [x] README with setup steps and team rules
- [x] MySQL database with 8 tables (`database/schema.sql`)
- [x] Express server and database connection (`/api/health`)
- [x] Handoff guides for new members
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
- [x] Create event
- [x] Public or private setting
- [x] Unique shareable link
- [x] Open an event using its link
- [x] Create-event page and event page
- [x] RSVP button on the event page
- [x] Invite code for private events (random), shown to the host
- [x] Invite code box for guests who open a private link
- [x] Extra, beyond the brief: host can type their own invite code or click Generate random
- [x] Event creation uses the logged-in user as host
- [x] Host manage page: share link, invite code, and edit form

**To do**
- [x] Venue info: host adds it on the manage page, shown on the event page
- [ ] Pass the invite code from the event link to the RSVP page, so guests do not type it twice
- [ ] Entry log for the host: list of scans from `CheckInLogs` (took over from Member 4)
- [ ] Event Extras (basic): custom info section and FAQ on the event page (took over from Member 4)
- [ ] Connect the RSVP and dashboard routes to the login (after role checks are merged)
- [ ] Announcements
- [x] Edit event (manage page)
- [ ] Delete event
- [ ] Event schedule page and countdown (cut first if time runs short)
- [ ] Write Event Management test results in a document

---

## Member 3: RSVP and Guest Management (Mariya Anjum Rifa)

- [x] Laptop setup
- [x] RSVP route: Yes / No / Maybe, plus-one count, duplicate block
- [x] RSVP page (with invite code box)
- [x] Invite code check on the RSVP route for private events
- [x] Host dashboard route (Yes / No / Maybe counts and headcount)
- [x] Host dashboard page
- [ ] QR code created when an RSVP "yes" is saved, and shown to the guest (took over from Member 4)
- [ ] Check-in statistics on the dashboard: arrived vs. RSVP'd (took over from Member 4)
- [ ] VIP guest details (title, table number, notes)
- [ ] Replace the temporary guest and host ids with the logged-in user
- [ ] Dashboard search and filter (cut first if time runs short)
- [ ] Guest list CSV export (cut first if time runs short)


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
- [ ] Live demo (checked end to end: register, create event, RSVP, QR check-in)

---

## Decisions needed from the leader

- [ ] Lock time after 5 wrong password tries (not fixed in the proposal, Member 1 suggests 15 minutes)
- [ ] Old branch `member_1`: keep or delete?

---

## Optional fifth member (if he joins)

The proposal lets him take small, independent tasks. If he is absent, the module owner does them.

- [ ] Announcements and schedule page (from Member 2)
- [ ] Guest list CSV export, dashboard search and filter (from Member 3)
- [ ] Collecting test results for the testing report

---

## Future work (not part of this version)

Live chat, kids' games, real SMS or email sending, native mobile app, photo gallery, more Event Extras block types (such as polls).

---

## Decisions we made

- Frontend is plain HTML, CSS and JavaScript (no React).
- Event Extras is custom info and FAQ only. Poll is future work.
- API testing is done with Thunder Client in VS Code, because Postman's agent would not install.
- Plus-one limit is 5.
- Private events need an invite code (6 to 20 letters and numbers, case-sensitive).
- Sessions are used for login (not JWT), as in the proposal.
- The faculty told Members 1, 2 and 3 to divide Member 4's work. The split and the QR table agreement are above.