const express = require('express');
const db = require('../config/db');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// write one row in the entry log for every scan
async function writeLog(eventId, qrCodeId, staffId, result) {
  await db.query(
    'INSERT INTO CheckInLogs (event_id, qr_code_id, staff_id, result) VALUES (?, ?, ?, ?)',
    [eventId, qrCodeId, staffId, result]
  );
}

// POST /api/checkin  -> staff scans (or types) a code at the entrance
router.post('/', requireLogin, async (req, res) => {
  const eventId = Number(req.body.event_id);
  const token = typeof req.body.code_token === 'string' ? req.body.code_token.trim() : '';
  const staffId = req.session.userId;

  if (!Number.isInteger(eventId) || eventId <= 0 || !token) {
    return res.status(400).json({ error: 'event_id and code_token are required' });
  }

  try {
    // the event must exist
    const [events] = await db.query('SELECT id, host_id FROM Events WHERE id = ?', [eventId]);
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // who may check guests in for THIS event: its host, an admin, or an email the host added as staff
    const isHost = events[0].host_id === staffId;
    const isAdmin = req.session.role === 'admin';
    let isStaff = false;
    if (!isHost && !isAdmin) {
      const [added] = await db.query(
        'SELECT es.id FROM EventStaff es JOIN Users u ON u.email = es.email WHERE es.event_id = ? AND u.id = ?',
        [eventId, staffId]
      );
      isStaff = added.length > 0;
    }
    if (!isHost && !isAdmin && !isStaff) {
      return res.status(403).json({ error: 'You are not allowed to check in guests for this event' });
    }

    // find the code, but only if it belongs to a guest of THIS event
    const [rows] = await db.query(
      `SELECT q.id, q.is_used, q.used_at, r.plus_one_count,
              COALESCE(g.name, u.name) AS guest_name
       FROM QRCodes q
       JOIN RSVPs r ON r.id = q.rsvp_id
       JOIN Guests g ON g.id = r.guest_id
       LEFT JOIN Users u ON u.id = g.user_id
       WHERE q.code_token = ? AND g.event_id = ?`,
      [token, eventId]
    );

    // 1) not found, or wrong event -> invalid
    if (rows.length === 0) {
      await writeLog(eventId, null, staffId, 'invalid');
      return res.status(404).json({ result: 'invalid', error: 'Invalid code' });
    }

    const qr = rows[0];

    // 2) already used -> reject
    if (qr.is_used === 1) {
      await writeLog(eventId, qr.id, staffId, 'already_used');
      return res.status(409).json({ result: 'already_used', error: 'Code already used', used_at: qr.used_at });
    }

    // 3) valid and unused -> mark it used (only if nobody else did it a moment ago)
    const [update] = await db.query(
      'UPDATE QRCodes SET is_used = 1, used_at = NOW() WHERE id = ? AND is_used = 0',
      [qr.id]
    );
    if (update.affectedRows === 0) {
      await writeLog(eventId, qr.id, staffId, 'already_used');
      return res.status(409).json({ result: 'already_used', error: 'Code already used' });
    }

    await writeLog(eventId, qr.id, staffId, 'allowed');
    res.status(200).json({
      result: 'allowed',
      guest_name: qr.guest_name,
      plus_one_count: qr.plus_one_count
    });
  } catch (err) {
    console.error('Check-in error:', err.message);
    res.status(500).json({ error: 'Could not check in' });
  }
});

module.exports = router;