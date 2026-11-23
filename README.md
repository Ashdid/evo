# EvO: Event Organizers, RSVP and QR Check-in Platform

A web app where a host creates an event and shares one link. Guests open the link, see the event info, RSVP and get a personal QR code. At the venue, staff scan the QR code to let guests in.

Course: Software Engineering Lab (CSE0613310), Uttara University
Batch: 61 (E), Fall 26

## Tech stack
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js with Express
- Database: MySQL (XAMPP)

## How to run
1. Install Node.js, XAMPP and Git.
2. Start MySQL in XAMPP.
3. Open phpMyAdmin and run `database/schema.sql`.
4. In the `backend` folder, copy `.env.example` to `.env`.
5. Run `npm install`, then `npm start`.
6. Open http://localhost:3000/api/health. You should see "connected".

## Team rules
1. Never push directly to `main`.
2. Every task gets its own branch, like `member1-register`.
3. Commit only your own work, from your own account.
4. Commit messages start with `feat:`, `fix:`, `docs:` or `test:`.
5. Pull `main` before starting new work.