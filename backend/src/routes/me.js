const express = require('express');
const db = require('../config/db');
const { requireLogin } = require('../middleware/auth');

const { checkAnswer, changeAnswer, ensureQr } = require('./rsvp');

const router = express.Router();
router.use(requireLogin); // everything here is about the logged-in person

// Events this person can check guests in for: events they host, and events where
// a host added their email as staff. (Used inside a WHERE for the table Events e.)
const CAN_CHECK_IN = `(e.host_id = ? OR e.id IN (
  SELECT es.event_id FROM EventStaff es JOIN Users me ON me.email = es.email WHERE me.id = ?))`;

// GET /api/me/summary  -> the three numbers on the role page
router.get('/summary', async (req, res) => {
  const uid = req.session.userId;
  try {
    const [[hosted]] = await db.query('SELECT COUNT(*) AS n FROM Events WHERE host_id = ?', [uid]);
    const [[rsvps]] = await db.query('SELECT COUNT(*) AS n FROM Guests WHERE user_id = ?', [uid]);
    const [[staff]] = await db.query(`SELECT COUNT(*) AS n FROM Events e WHERE ${CAN_CHECK_IN}`, [uid, uid]);
    res.json({ hosted: hosted.n, rsvps: rsvps.n, staff: staff.n });
  } catch (err) {
    console.error('Summary error:', err.message);
    res.status(500).json({ error: 'Could not load your roles' });
  }
});

// GET /api/me/rsvps  -> the events this person RSVP'd to while logged in (or after linking their email)
router.get('/rsvps', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT g.id AS guest_id, r.id AS rsvp_id, e.id AS event_id, e.title, e.event_date, e.venue_name, e.share_slug,
              r.status, r.plus_one_count
       FROM Guests g
       JOIN Events e ON e.id = g.event_id
       LEFT JOIN RSVPs r ON r.guest_id = g.id
       WHERE g.user_id = ?
       ORDER BY e.event_date DESC`,
      [req.session.userId]
    );
    for (const row of rows) {
      row.qr = row.status === 'yes' ? await ensureQr(row.rsvp_id) : null;
    }
    res.json(rows);
  } catch (err) {
    console.error('My RSVPs error:', err.message);
    res.status(500).json({ error: 'Could not load your RSVPs' });
  }
});

// PUT /api/me/rsvps/:guestId  -> change my own answer while logged in
router.put('/rsvps/:guestId', async (req, res) => {
  const { status, plus_one_count } = req.body;
  const plusOnes = plus_one_count === undefined ? 0 : Number(plus_one_count);
  const problem = checkAnswer(status, plusOnes);
  if (problem) return res.status(400).json({ error: problem });
  try {
    const [rows] = await db.query(
      'SELECT g.user_id, r.id AS rsvp_id FROM Guests g JOIN RSVPs r ON r.guest_id = g.id WHERE g.id = ?',
      [req.params.guestId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'RSVP not found' });
    if (rows[0].user_id !== req.session.userId) {
      return res.status(403).json({ error: 'This RSVP belongs to another account' });
    }
    const qr = await changeAnswer(rows[0].rsvp_id, status, plusOnes);
    res.json({ status, plus_one_count: plusOnes, qr });
  } catch (err) {
    console.error('Change RSVP error:', err.message);
    res.status(500).json({ error: 'Could not change your answer' });
  }
});

// GET /api/me/staff-events  -> events I can check guests in for
router.get('/staff-events', async (req, res) => {
  const uid = req.session.userId;
  try {
    const [rows] = await db.query(
      `SELECT e.id, e.title, e.event_date, e.venue_name, e.share_slug, u.name AS host_name,
              (e.host_id = ?) AS is_host
       FROM Events e
       JOIN Users u ON u.id = e.host_id
       WHERE ${CAN_CHECK_IN}
       ORDER BY e.event_date DESC`,
      [uid, uid, uid]
    );
    res.json(rows);
  } catch (err) {
    console.error('Staff events error:', err.message);
    res.status(500).json({ error: 'Could not load your check-in events' });
  }
});

// GET /api/me/staff-events/:id  -> what the check-in screen shows for ONE event:
// title, counters and the last scans. Guest emails are never sent, only names.
router.get('/staff-events/:id', async (req, res) => {
  const uid = req.session.userId;
  const eventId = Number(req.params.id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ error: 'Bad event id' });
  }
  try {
    const [events] = await db.query(
      `SELECT e.id, e.title, e.event_date, e.venue_name, e.host_id, u.name AS host_name
       FROM Events e JOIN Users u ON u.id = e.host_id WHERE e.id = ?`,
      [eventId]
    );
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    const event = events[0];

    // same rule as the check-in route: the host, an admin, or staff added by the host
    let allowed = event.host_id === uid || req.session.role === 'admin';
    if (!allowed) {
      const [added] = await db.query(
        'SELECT es.id FROM EventStaff es JOIN Users u ON u.email = es.email WHERE es.event_id = ? AND u.id = ?',
        [eventId, uid]
      );
      allowed = added.length > 0;
    }
    if (!allowed) {
      return res.status(403).json({ error: 'You are not allowed to check in guests for this event' });
    }

    const [[yes]] = await db.query(
      `SELECT COUNT(*) AS n FROM RSVPs r JOIN Guests g ON g.id = r.guest_id
       WHERE g.event_id = ? AND r.status = 'yes'`, [eventId]);
    const [[arrived]] = await db.query(
      `SELECT COUNT(*) AS n FROM QRCodes q JOIN RSVPs r ON r.id = q.rsvp_id JOIN Guests g ON g.id = r.guest_id
       WHERE g.event_id = ? AND q.is_used = 1`, [eventId]);
    const [recent] = await db.query(
      `SELECT l.scanned_at, l.result, COALESCE(g.name, gu.name) AS guest_name
       FROM CheckInLogs l
       LEFT JOIN QRCodes q ON q.id = l.qr_code_id
       LEFT JOIN RSVPs r ON r.id = q.rsvp_id
       LEFT JOIN Guests g ON g.id = r.guest_id
       LEFT JOIN Users gu ON gu.id = g.user_id
       WHERE l.event_id = ?
       ORDER BY l.id DESC LIMIT 10`,
      [eventId]
    );

    res.json({
      id: event.id, title: event.title, event_date: event.event_date,
      venue_name: event.venue_name, host_name: event.host_name,
      yes_total: yes.n, arrived: arrived.n, recent
    });
  } catch (err) {
    console.error('Check-in screen error:', err.message);
    res.status(500).json({ error: 'Could not load the event' });
  }
});

module.exports = router;