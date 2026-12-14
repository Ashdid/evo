# EvO Demo Links

All the links we show our faculty, grouped by member. Fill in the blanks (marked with `____`) before the demo.

**Important:** `localhost` links only open on the laptop where the server is running. Everyone demos from their own laptop, or the team picks one laptop and runs everything there.

---

## 1. Before the demo (every laptop)

1. Start **MySQL** and **Apache** in the XAMPP Control Panel.
2. In the main `EVO` folder:
   ```bash
   git checkout main
   git pull
   ```
3. Database up to date? A new database: import `database/schema.sql`. An older one: run the SQL under section 8 once.
4. Start the server (inside `backend/`):
   ```bash
   cd backend
   npm install
   npm start
   ```
   You should see `EvO running on http://localhost:3000`. If you see `EADDRINUSE`, run `taskkill /F /IM node.exe` and start again.
5. Open the health check: http://localhost:3000/api/health. It should say `"database":"connected"`.
6. Always use `localhost`, **not** `127.0.0.1`, or the login will not work.

Database tool: http://localhost/phpmyadmin (database `evo`)

---


## 2. Pages to open, by member

### Member 1: Authentication (Karniz Fatema Neela)

| What it shows | Link |
|---|---|
| Register page | http://localhost:3000/register.html |
| Login page | http://localhost:3000/login.html |
| Who is logged in (after login) | http://localhost:3000/api/auth/me |
| Users table with hashed passwords | phpMyAdmin, `evo`, `Users`, Browse |
| Login attempts table | phpMyAdmin, `evo`, `LoginAttempts`, Browse |
| Staff area, then check-in | http://localhost:3000/staff.html and http://localhost:3000/checkin.html?event=`<event id>` |
| Role page (after login) | http://localhost:3000/choose-role.html |

### Member 2: Event Management (Ashfaq Habib Zadid)

Log in first. Creating and managing an event needs a login.

| What it shows | Link |
|---|---|
| Create an event (short form, public or private, optional invite code) | http://localhost:3000/create-event.html |
| Manage page (share link, invite code, venue, extras, announcements, delete) | http://localhost:3000/manage-event.html?event=`<event id>` |
| Event page (public): venue, extras, announcements, countdown, RSVP form | http://localhost:3000/e/`<share code>` |
| Private event without a code (shows the code box) | http://localhost:3000/e/`<share code>` |
| Private event with the code | http://localhost:3000/e/`<share code>`?invite_code=`<invite code>` |
| A link that does not exist (shows "Event not found") | http://localhost:3000/e/abc |
| Entry log for the host | http://localhost:3000/entry-log.html?event=`<event id>` |
| Events, EventExtras and Announcements tables | phpMyAdmin, `evo`, the table, Browse |

### Member 3: RSVP and Guest Management (Mariya Anjum Rifa)

| What it shows | Link |
|---|---|
| RSVP form (name and email) | At the bottom of the event page: http://localhost:3000/e/`<share code>` |
| Ticket page (no-login guest) | The link shown after the RSVP: `/ticket.html?code=...` |
| My RSVPs (logged in) | http://localhost:3000/my-rsvps.html |
| QR code shown after a "yes" | Same event page, right after sending the RSVP with "Yes" |
| Host dashboard (counts, headcount, arrived vs. RSVP'd, VIP guests, guest list with search and filter, VIP form, CSV download) | http://localhost:3000/dashboard.html?event=`<event id>` |
| Guests table (name, email, VIP columns) | phpMyAdmin, `evo`, `Guests`, Browse |
| RSVPs table | phpMyAdmin, `evo`, `RSVPs`, Browse |
| QR codes table (token, is_used) | phpMyAdmin, `evo`, `QRCodes`, Browse |

Note: the dashboard address uses the event's **number id**, not the share code. If you are not logged in, the dashboard sends you to `login.html`. Log in as the host of that event (using `localhost`) and open the dashboard again. VIP details are saved with the "Edit VIP" button in the guest list.

### QR Check-in (shared by Members 1, 2 and 3, work of Member 4)

| What it shows | Link |
|---|---|
| QR code after a "yes" RSVP | Event page, ticket page or My RSVPs |
| Staff check-in page | http://localhost:3000/checkin.html?event=`<event id>` |
| Entry log with the scans | http://localhost:3000/entry-log.html?event=`<event id>` |
| Arrived vs. RSVP'd | http://localhost:3000/dashboard.html?event=`<event id>` |

---

## 3. API routes (for Thunder Client demos)

| Member | Method | Address | What it does |
|---|---|---|---|
| Setup | GET | `/api/health` | Server and database check |
| 1 | POST | `/api/auth/register` | Register a user |
| 1 | POST | `/api/auth/login` | Log in |
| 1 | POST | `/api/auth/logout` | Log out |
| 1 | GET | `/api/auth/me` | Who is logged in |
| 2 | POST | `/api/events` | Create an event (login needed) |
| 2 | GET | `/api/events/:slug` | Open an event by its share code (private needs `?invite_code=`) |
| 2 | GET | `/api/events/:id/manage` | Host opens their own event to edit it |
| 2 | PUT | `/api/events/:id` | Host updates their event |
| 2 | DELETE | `/api/events/:id` | Host deletes their event |
| 2 | GET | `/api/events/:id/entry-log` | Host sees the scans at the entrance |
| 2 | GET, POST | `/api/extras/event/:eventId` | List or add Event Extras blocks |
| 2 | PUT, DELETE | `/api/extras/:extraId` | Change or delete a block |
| 2 | GET, POST | `/api/announcements/event/:eventId` | List or post announcements |
| 2 | DELETE | `/api/announcements/:id` | Delete an announcement |
| 3 | POST | `/api/rsvp/:slug` | RSVP with name and email (an existing email is refused unless its owner is logged in; a "yes" returns the QR image) |
| 3 | GET | `/api/rsvp/event/:eventId/dashboard` | RSVP counts, headcount, arrived vs. RSVP'd, VIP guests (host login needed) |
| 3 | GET | `/api/rsvp/event/:eventId/guests` | Guest list for the host, with `?status=yes` filter and `?search=` by name or email (login needed) |
| 3 | PUT | `/api/rsvp/event/:eventId/guests/:guestId/vip` | Host sets a guest's VIP title, table number and notes (login needed) |
| 3 | GET | `/api/rsvp/event/:eventId/export.csv` | Host downloads the guest list as a CSV file (login needed) |
| 3 | GET, PUT | `/api/rsvp/ticket/:code` | View or change an RSVP with the ticket code |
| Shared | GET | `/api/me/summary`, `/api/me/rsvps`, `/api/me/staff-events` | Role page, My RSVPs, staff area |
| Shared | PUT | `/api/me/rsvps/:guestId` | Change my own RSVP while logged in |
| 2 | GET, POST | `/api/events/:id/staff` | List or add check-in staff |
| 2 | DELETE | `/api/events/:id/staff/:staffId` | Remove staff |
| 1 | POST | `/api/checkin` | Check a code at the entrance |
| 1 | GET | `/api/admin/logs` | Login attempts (admin only, no screen) |

---

## 4. GitHub links

| What it shows | Link |
|---|---|
| Repository | https://github.com/Ashdid/evo |
| Progress checklist | https://github.com/Ashdid/evo/blob/main/PROGRESS.md |
| All commits | https://github.com/Ashdid/evo/commits/main |
| Each member's own commits | https://github.com/Ashdid/evo/commits/main?author=`<member's GitHub username>` |
| Merged Pull Requests | https://github.com/Ashdid/evo/pulls?q=is%3Apr+is%3Amerged |
| All branches | https://github.com/Ashdid/evo/branches |
| Contributors graph | https://github.com/Ashdid/evo/graphs/contributors |
| Test results | https://github.com/Ashdid/evo/tree/main/docs/test-cases |

Each member's GitHub username:

| Member | GitHub username |
|---|---|
| 1 | https://github.com/neelafatema|
| 2 | https://github.com/Ashdid|
| 3 | https://github.com/Marifa21 |

---

## 5. Suggested demo order (about 12 minutes)

Use a normal window for the host and staff, and a private window for the guest.

1. **Setup:** health check, GitHub repo, `PROGRESS.md`, home page.
2. **Member 1:** register, show the role page, show the hashed password in `Users`.
3. **Member 2:** create a private event (try a past date first). Add venue info, one Extras block, one announcement and one staff email.
4. **Member 3:** in the private window, open the link, enter the invite code, RSVP "Yes", open the ticket page. Send the form again with the same email to show it is refused.
5. **QR check-in:** log in as the staff account, open the staff area, scan the QR with a phone camera app (or copy the code), paste it and check in. Do it again to show "already used".
6. **Host:** entry log, then dashboard (counts, arrived vs. RSVP'd, search, VIP, CSV).
7. **GitHub:** show commits and merged Pull Requests.

Every member should be able to explain any part of the project.

---

## 6. If something breaks

| Problem | Fix |
|---|---|
| "Connection refused" or page does not load | The server is not running. Run `npm start` inside `backend/`. |
| `/api/health` says "not connected" | MySQL is not started in XAMPP. |
| `Cannot GET` on a page | Old server copy running. Run `taskkill /F /IM node.exe`, then `npm start`. |
| "Please log in" | Log in at `login.html` using `localhost`, then try again. A server restart logs everyone out. |
| Event page shows an error or "Could not load event" | The `Announcements` table is missing. Import `database/schema.sql` into a new database. |
| "Could not save RSVP" | The database is old. See section 8. |
| Dashboard sends you to the login page | You are not logged in (or the server was restarted). Log in at `login.html` (using `localhost`) as the host of that event, then open the dashboard again. |
| Dashboard says "Only the host can see this" | You are logged in as someone who is not the host of this event. Log in as the host. |
| Dashboard shows an error | Use the event's number id, not the share code, and check MySQL is on. |

---
