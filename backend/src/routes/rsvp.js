const express = require('express');
const db = require('../config/db');

const router = express.Router();

// Temporary: replace with the logged-in user (req.session.userId) when login is ready
const TEMP_GUEST_ID = 2;
// Temporary: replace with the logged-in host (req.session.userId) when login is wired in
const TEMP_HOST_ID = 1;

const VALID_STATUS = ['yes', 'no', 'maybe'];

// POST /api/rsvp/:slug  -> a guest RSVPs to an event
router.post('/:slug', async (req, res) => {
  const { status, plus_one_count, invite_code } = req.body;
  const plusOnes = plus_one_count === undefined ? 0 : Number(plus_one_count);

  if (!VALID_STATUS.includes(status)) {
    return res.status(400).json({ error: 'status must be yes, no or maybe' });
  }
  // the limit of 5 is our own choice, agree on it with the team
  if (!Number.isInteger(plusOnes) || plusOnes < 0 || plusOnes > 5) {
    return res.status(400).json({ error: 'plus_one_count must be a whole number from 0 to 5' });
  }

  try {
    const [events] = await db.query(
      'SELECT id, is_private, invite_code FROM Events WHERE share_slug = ?',
      [req.params.slug]
    );
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    const event = events[0];
    if (event.is_private) {
  // the guest must send the same code the host saved (case-sensitive)
  if (!invite_code || invite_code !== event.invite_code) {
    return res.status(403).json({ error: 'Wrong or missing invite code' });
  }
}

    // find this guest's row for this event, or create it
    let guestId;
    const [guests] = await db.query(
      'SELECT id FROM Guests WHERE event_id = ? AND user_id = ?',
      [event.id, TEMP_GUEST_ID]
    );
    if (guests.length > 0) {
      guestId = guests[0].id;
    } else {
      const [created] = await db.query(
        'INSERT INTO Guests (event_id, user_id) VALUES (?, ?)',
        [event.id, TEMP_GUEST_ID]
      );
      guestId = created.insertId;
    }

    // one RSVP per guest: reject a second one
    const [existing] = await db.query('SELECT id FROM RSVPs WHERE guest_id = ?', [guestId]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'You have already RSVPed to this event' });
    }

    const [result] = await db.query(
      'INSERT INTO RSVPs (guest_id, status, plus_one_count) VALUES (?, ?, ?)',
      [guestId, status, plusOnes]
    );

    // later (Increment 3): if status is 'yes', Member 4's code creates the QR code here

    res.status(201).json({ id: result.insertId, status, plus_one_count: plusOnes });
  } catch (err) {
    res.status(500).json({ error: 'Could not save RSVP' });
  }
});
// GET /api/rsvp/event/:eventId/dashboard  -> guest counts for the host
router.get('/event/:eventId/dashboard', async (req, res) => {
  try {
    const [events] = await db.query(
      'SELECT id, host_id FROM Events WHERE id = ?',
      [req.params.eventId]
    );
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    // only the host of this event may see the numbers
    if (events[0].host_id !== TEMP_HOST_ID) {
      return res.status(403).json({ error: 'Only the host can see this' });
    }

    const [rows] = await db.query(
      `SELECT r.status,
              COUNT(*) AS guests,
              SUM(r.plus_one_count) AS plus_ones
       FROM RSVPs r
       JOIN Guests g ON g.id = r.guest_id
       WHERE g.event_id = ?
       GROUP BY r.status`,
      [req.params.eventId]
    );

    const counts = { yes: 0, no: 0, maybe: 0 };
    let headcount = 0;
    for (const row of rows) {
      counts[row.status] = row.guests;
      if (row.status === 'yes') {
        headcount = row.guests + Number(row.plus_ones);
      }
    }

    res.json({ event_id: events[0].id, ...counts, headcount });
  } catch (err) {
    res.status(500).json({ error: 'Could not load dashboard' });
  }
});

module.exports = router;