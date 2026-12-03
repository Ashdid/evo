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
3. Start the server (inside `backend/`):
   ```bash
   cd backend
   npm install
   npm start
   ```
   You should see `EvO running on http://localhost:3000`. If you see `EADDRINUSE`, run `taskkill /F /IM node.exe` and start again.
4. Open the health check: http://localhost:3000/api/health. It should say `"database":"connected"`.

Database tool: http://localhost/phpmyadmin (database `evo`)

---

## 2. Demo data (fill in after you create the demo events)

The share code and event id are different on every laptop, so write yours here.

| Item | Value |
|---|---|
| Public event share code | ____ |
| Public event id (number) | ____ |
| Private event share code | ____ |
| Private event invite code | ____ |
| Private event id (number) | ____ |

---

## 3. Pages to open, by member

### Member 1: Authentication (Karniz Fatema Neela)

| What it shows | Link |
|---|---|
| Register page | http://localhost:3000/register.html |
| Login page | http://localhost:3000/login.html |
| Who is logged in (after login) | http://localhost:3000/api/auth/me |
| Users table with hashed passwords | phpMyAdmin, `evo`, `Users`, Browse |
| Login attempts table | phpMyAdmin, `evo`, `LoginAttempts`, Browse |

### Member 2: Event Management (Ashfaq Habib Zadid)

| What it shows | Link |
|---|---|
| Create an event (public or private, invite code) | http://localhost:3000/create-event.html |
| Event page (public) | http://localhost:3000/e/`<share code>` |
| Private event without a code (shows the code box) | http://localhost:3000/e/`<share code>` |
| Private event with the code | http://localhost:3000/e/`<share code>`?invite_code=`<invite code>` |
| A link that does not exist (shows "Event not found") | http://localhost:3000/e/abc |
| Events table | phpMyAdmin, `evo`, `Events`, Browse |

### Member 3: RSVP and Guest Management (Mariya Anjum Rifa)

| What it shows | Link |
|---|---|
| RSVP page | http://localhost:3000/rsvp.html?slug=`<share code>` |
| Host dashboard (counts and headcount) | http://localhost:3000/dashboard.html?event=`<event id>` |
| Guests table | phpMyAdmin, `evo`, `Guests`, Browse |
| RSVPs table | phpMyAdmin, `evo`, `RSVPs`, Browse |

Note: the dashboard address uses the event's **number id**, not the share code.

### Member 4: QR Check-in (MD Biplob Islam)

Not built yet. Add the links here when the pages exist.

| What it shows | Link |
|---|---|
| ____ | ____ |

---

## 4. API routes (for Thunder Client demos)

| Member | Method | Address | What it does |
|---|---|---|---|
| Setup | GET | `/api/health` | Server and database check |
| 1 | POST | `/api/auth/register` | Register a user |
| 1 | POST | `/api/auth/login` | Log in |
| 1 | POST | `/api/auth/logout` | Log out |
| 1 | GET | `/api/auth/me` | Who is logged in |
| 2 | POST | `/api/events` | Create an event |
| 2 | GET | `/api/events/:slug` | Open an event by its share code (private needs `?invite_code=`) |
| 3 | POST | `/api/rsvp/:slug` | RSVP to an event |
| 3 | GET | `/api/rsvp/event/:eventId/dashboard` | RSVP counts and headcount |

---

## 5. GitHub links (replace `Ashdid` with the owner of the repo)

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
| 1 | https://github.com/Ashdid |
| 2 | https://github.com/Marifa21 |
| 3 | https://github.com/neelafatema|
| 4 | Didn't provide his Github Account|

---

## 6. Suggested demo order (about 5 minutes per member)

1. **Setup:** health check, then the GitHub repo and `PROGRESS.md`.
2. **Member 1:** register, log in, `/api/auth/me`, then the hashed password in `Users`.
3. **Member 2:** create a public and a private event, open them, try the private link without the code.
4. **Member 3:** RSVP from the event page, show a duplicate RSVP being blocked, then the dashboard.
5. **Member 4:** QR check-in (when it is built).
6. **GitHub:** each member shows their own commits and merged Pull Requests.

Every member should be ready to explain their own code and answer questions about any part of the project.

---

## 7. If something breaks

| Problem | Fix |
|---|---|
| "Connection refused" or page does not load | The server is not running. Run `npm start` inside `backend/`. |
| `/api/health` says "not connected" | MySQL is not started in XAMPP. |
| `Cannot GET` on a page | Old server copy running. Run `taskkill /F /IM node.exe`, then `npm start`. |
| "Could not save RSVP" | The temporary test guest (user id 2) is missing in the database, or you are not logged in. |
| Dashboard shows an error | Use the event's number id, not the share code, and check MySQL is on. |
