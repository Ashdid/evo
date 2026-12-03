# EvO Progress Checklist

Software Engineering Lab, Uttara University, Batch 61 (E). Final delivery: December 2026.

**How to use this file:** `[x]` means done and tested, `[ ]` means not done yet. Each member updates **only their own section** and commits it from their own account (message like `docs: update progress`). Tick a box only when the task is merged into `main` and its tests passed.

Last updated: 2 December 2026 (from the Member 1 and Member 3 reports)

---

## Overall plan (from the proposal)

| Increment | Content | Status |
|---|---|---|
| 1 | Authentication, event creation, shareable link | Done |
| 2 | RSVP with plus-one, host dashboard, venue info, announcements, VIP details | In progress (RSVP, invite code and dashboard done; VIP, venue info and announcements left) |
| 3 | QR check-in with statistics, CSV export, Event Extras (basic), final testing, report, demo | Not started |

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
- [ ] Login attempt limit (5 wrong tries)
- [ ] Session timeout
- [ ] Role checks (`requireLogin`, `requireRole`)
- [ ] Admin security log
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

**To do**
- [ ] Pass the invite code from the event link to the RSVP page, so guests do not type it twice (one-line change in `event.js`)
- [ ] Replace the temporary host with the logged-in user (login and sessions are merged, ready now)
- [ ] Venue info page (location, directions, Wi-Fi)
- [ ] Announcements
- [ ] Edit event
- [ ] Delete event
- [ ] Event schedule page and countdown
- [ ] Write Event Management test results in a document

---

## Member 3: RSVP and Guest Management (Mariya Anjum Rifa)

- [x] Laptop setup
- [x] RSVP route: Yes / No / Maybe, plus-one count, duplicate block
- [x] RSVP page (with invite code box)
- [x] Invite code check on the RSVP route for private events
- [x] Host dashboard route (Yes / No / Maybe counts and headcount)
- [x] Host dashboard page
- [ ] VIP guest details (title, table number, notes)
- [ ] Dashboard search and filter
- [ ] Guest list CSV export
- [ ] Replace the temporary guest and host ids with the logged-in user (login is merged, ready now)
- [ ] Missing tests run and screenshots collected (TC-RSVP-13, TC-RSVP-15, dashboard page tests)

---

## Member 4: QR Check-in (MD Biplob Islam)

No report received yet.

- [ ] Unique QR code for each confirmed guest
- [ ] Check-in validation at the entrance
- [ ] Reject invalid or already used codes
- [ ] Entry log
- [ ] Check-in statistics (arrived vs. RSVP'd)
- [ ] Event Extras (basic): custom info section and FAQ on the event page
- [ ] Write QR check-in test results in a document

---

## Whole team: testing and documentation

- [x] Project proposal submitted, with 4 UML diagrams
- [x] Increment 1 progress report
- [ ] Weekly progress reports for later increments
- [ ] Test cases and results written by every member
- [ ] Every member has real commits in their own name on GitHub
- [ ] Final UML diagrams (use case, activity, class, sequence) in the final report
- [ ] Final report (hard copy)
- [ ] Presentation
- [ ] Live demo (checked end to end: register, create event, RSVP, QR check-in)

---

## Decisions needed from the leader

- [ ] Member 1's next task: she suggests role checks first (other modules need them), then the login attempt limit and session timeout
- [ ] Lock time after 5 wrong password tries (not fixed in the proposal, Member 1 suggests 15 minutes)
- [ ] Dashboard search and filter and CSV export: give to the optional fifth member, or keep with Member 3?
- [ ] Old branch `member_1`: keep or delete?

---

## Optional fifth member (if he joins)

The proposal lets him take small, independent tasks. If he is absent, the module owner does them.

- [ ] Announcements and schedule page (from Member 2)
- [ ] Guest list CSV export, dashboard search and filter (from Member 3)
- [ ] Check-in statistics (from Member 4)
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
