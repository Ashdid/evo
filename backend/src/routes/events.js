const express = require('express');
const crypto = require('crypto');
const db = require('../config/db');

const router = express.Router();

// An event date must not be in the past. The page already greys out past days,
// but the server checks too, so nobody can get around the page (for example with Thunder Client).
// The date arrives as "2026-12-20 18:00:00" in the host's local time (same laptop, same clock).
const GRACE_MS = 5 * 60 * 1000; // 5 minutes, so a date picked as "now" is still accepted
function dateProblem(event_date) {
  const t = new Date(String(event_date).replace(' ', 'T')).getTime();
  if (Number.isNaN(t)) return 'event_date is not a valid date';
  if (t < Date.now() - GRACE_MS) return 'Event date must be today or later, not in the past';
  return null;
}

// POST /api/events  -> create a new event
router.post('/', async (req, res) => {
  const { title, description, event_date, is_private, invite_code: custom_code, venue_name, address, directions, wifi_info } = req.body;

  // the host is the logged-in user (session from Member 1's login)
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in to create an event' });
  }

  if (!title || !event_date) {
    return res.status(400).json({ error: 'title and event_date are required' });
  }

  const dateError = dateProblem(event_date);
  if (dateError) {
    return res.status(400).json({ error: dateError });
  }

  if ((venue_name && venue_name.length > 150) || (address && address.length > 255) || (wifi_info && wifi_info.length > 150)) {
    return res.status(400).json({ error: 'venue name, address or wifi info is too long' });
  }

  const share_slug = crypto.randomBytes(4).toString('hex');
  // only private events get an invite code, public events leave it empty
  let invite_code = null;
  if (is_private) {
    if (custom_code) {
      // the host chose their own code: letters and numbers only, 6 to 20 characters
      if (!/^[A-Za-z0-9]{6,20}$/.test(custom_code)) {
        return res.status(400).json({ error: 'invite code must be 6 to 20 letters and numbers' });
      }
      invite_code = custom_code;
    } else {
      invite_code = crypto.randomBytes(4).toString('hex'); // random code
    }
  }

  try {
    const [result] = await db.query(
      `INSERT INTO Events (host_id, title, description, event_date, venue_name, address, directions, wifi_info, is_private, invite_code, share_slug)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [hostId, title, description || null, event_date, venue_name || null, address || null, directions || null, wifi_info || null, is_private ? 1 : 0, invite_code, share_slug]
    );
    res.status(201).json({ id: result.insertId, share_slug, link: `/e/${share_slug}`, invite_code });
  } catch (err) {
    console.error('Create event error:', err.message);
    res.status(500).json({ error: 'Could not create event' });
  }
});

// GET /api/events/:slug  -> open an event using its share link
// list the events of the logged-in host (for the My Events page)
// this must stay ABOVE '/:slug', or Express would read "mine" as an event code
router.get('/mine', async (req, res) => {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in' });
  }
  try {
    const [rows] = await db.query(
      'SELECT id, title, event_date, is_private, share_slug FROM Events WHERE host_id = ? ORDER BY event_date DESC',
      [hostId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load your events' });
  }
});

router.get('/:slug', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, host_id, title, description, event_date, venue_name, address,
              directions, wifi_info, is_private, invite_code
       FROM Events WHERE share_slug = ?`,
      [req.params.slug]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // take the invite code out, so it is never sent to the guest
    const { invite_code, host_id, ...event } = rows[0];
    // tell the page if the logged-in person is the host (the host id itself is never sent)
    const isHost = Boolean(req.session.userId) && req.session.userId === host_id;

    if (event.is_private) {
      const supplied = req.query.invite_code;
      if (!supplied || supplied !== invite_code) {
        return res.status(403).json({ error: 'This event is private' });
      }
    }

      // the blocks the host turned on (custom info and FAQ); a block that is off is never sent
    const [extras] = await db.query(
      'SELECT id, block_type, title, content FROM EventExtras WHERE event_id = ? AND is_enabled = 1 ORDER BY id',
      [event.id]
    );
       // announcements, newest first
    const [announcements] = await db.query(
      'SELECT id, message, created_at FROM Announcements WHERE event_id = ? ORDER BY created_at DESC, id DESC',
      [event.id]
    );
    res.json({ ...event, is_host: isHost, extras, announcements });

  } catch (err) {
    res.status(500).json({ error: 'Could not load event' });
  }
});
// GET /api/events/:id/manage  -> the host opens their own event to edit it
router.get('/:id/manage', async (req, res) => {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in' });
  }

  try {
    const [rows] = await db.query(
      `SELECT id, title, description, event_date,
              DATE_FORMAT(event_date, '%Y-%m-%dT%H:%i') AS event_date_input,
              venue_name, address, directions, wifi_info,
              is_private, invite_code, share_slug
       FROM Events WHERE id = ? AND host_id = ?`,
      [req.params.id, hostId]
    );

    // not found, or the event belongs to another host
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error('Manage event error:', err.message);
    res.status(500).json({ error: 'Could not load event' });
  }
});

// PUT /api/events/:id  -> the host updates their own event
router.put('/:id', async (req, res) => {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in' });
  }

  const { title, description, event_date, venue_name, address, directions, wifi_info } = req.body;

  if (!title || !event_date) {
    return res.status(400).json({ error: 'title and event_date are required' });
  }

  if ((venue_name && venue_name.length > 150) || (address && address.length > 255) || (wifi_info && wifi_info.length > 150)) {
    return res.status(400).json({ error: 'venue name, address or wifi info is too long' });
  }

  try {
    // first check the event exists and belongs to this host
    const [rows] = await db.query(
      "SELECT id, DATE_FORMAT(event_date, '%Y-%m-%d %H:%i:%s') AS old_date FROM Events WHERE id = ? AND host_id = ?",
      [req.params.id, hostId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // an unchanged date is always fine (the event may have started already); a NEW date must not be in the past
    if (event_date.slice(0, 16) !== rows[0].old_date.slice(0, 16)) {
      const dateError = dateProblem(event_date);
      if (dateError) {
        return res.status(400).json({ error: dateError });
      }
    }

    await db.query(
      `UPDATE Events
       SET title = ?, description = ?, event_date = ?, venue_name = ?, address = ?, directions = ?, wifi_info = ?
       WHERE id = ? AND host_id = ?`,
      [title, description || null, event_date, venue_name || null, address || null, directions || null, wifi_info || null, req.params.id, hostId]
    );

    res.json({ message: 'Event updated' });
  } catch (err) {
    console.error('Update event error:', err.message);
    res.status(500).json({ error: 'Could not update event' });
  }
});
// ---- Check-in staff: the host adds the emails of people who may check guests in for THIS event ----
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_STAFF = 20;

// Is this event owned by the logged-in host? Returns the host id, or sends the error and returns null.
async function ownEvent(req, res) {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    res.status(401).json({ error: 'Please log in' });
    return null;
  }
  const [rows] = await db.query('SELECT id FROM Events WHERE id = ? AND host_id = ?', [req.params.id, hostId]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Event not found' });
    return null;
  }
  return hostId;
}

// GET /api/events/:id/staff  -> the staff emails of this event (host only)
router.get('/:id/staff', async (req, res) => {
  try {
    if (!(await ownEvent(req, res))) return;
    const [rows] = await db.query(
      `SELECT es.id, es.email, es.added_at, u.name
       FROM EventStaff es
       LEFT JOIN Users u ON u.email = es.email
       WHERE es.event_id = ?
       ORDER BY es.added_at, es.id`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    console.error('List staff error:', err.message);
    res.status(500).json({ error: 'Could not load staff' });
  }
});

// POST /api/events/:id/staff  -> add an email as check-in staff (host only)
router.post('/:id/staff', async (req, res) => {
  try {
    const hostId = await ownEvent(req, res);
    if (!hostId) return;

    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!EMAIL_PATTERN.test(email) || email.length > 150) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    // the host can already check in, so adding the host's own email is pointless
    const [self] = await db.query('SELECT id FROM Users WHERE id = ? AND email = ?', [hostId, email]);
    if (self.length > 0) {
      return res.status(400).json({ error: 'You are the host of this event, so you can already check guests in' });
    }

    const [count] = await db.query('SELECT COUNT(*) AS total FROM EventStaff WHERE event_id = ?', [req.params.id]);
    if (count[0].total >= MAX_STAFF) {
      return res.status(400).json({ error: 'You can add at most ' + MAX_STAFF + ' staff to one event' });
    }

    try {
      const [result] = await db.query('INSERT INTO EventStaff (event_id, email) VALUES (?, ?)', [req.params.id, email]);
      res.status(201).json({ id: result.insertId, email });
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'This email is already staff for this event' });
      }
      throw err;
    }
  } catch (err) {
    console.error('Add staff error:', err.message);
    res.status(500).json({ error: 'Could not add staff' });
  }
});

// DELETE /api/events/:id/staff/:staffId  -> remove one staff email (host only)
router.delete('/:id/staff/:staffId', async (req, res) => {
  try {
    if (!(await ownEvent(req, res))) return;
    const [result] = await db.query('DELETE FROM EventStaff WHERE id = ? AND event_id = ?', [req.params.staffId, req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Staff entry not found' });
    }
    res.json({ message: 'Removed' });
  } catch (err) {
    console.error('Remove staff error:', err.message);
    res.status(500).json({ error: 'Could not remove staff' });
  }
});

// GET /api/events/:id/entry-log  -> who was scanned at the entrance (host only)
router.get('/:id/entry-log', async (req, res) => {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in' });
  }

  try {
    // the event must belong to the logged-in host
    const [events] = await db.query(
      'SELECT id, title FROM Events WHERE id = ? AND host_id = ?',
      [req.params.id, hostId]
    );
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // LEFT JOIN keeps invalid scans too (they have no QR code, so no guest)
    const [rows] = await db.query(
      `SELECT c.id, c.result, c.scanned_at,
              COALESCE(g.name, gu.name) AS guest_name,
              s.name AS staff_name
       FROM CheckInLogs c
       LEFT JOIN QRCodes q ON q.id = c.qr_code_id
       LEFT JOIN RSVPs r ON r.id = q.rsvp_id
       LEFT JOIN Guests g ON g.id = r.guest_id
       LEFT JOIN Users gu ON gu.id = g.user_id
       LEFT JOIN Users s ON s.id = c.staff_id
       WHERE c.event_id = ?
       ORDER BY c.scanned_at DESC, c.id DESC`,
      [req.params.id]
    );

    res.json({ event_title: events[0].title, entries: rows });
  } catch (err) {
    console.error('Entry log error:', err.message);
    res.status(500).json({ error: 'Could not load entry log' });
  }
});
// DELETE /api/events/:id  -> the host deletes their own event
// (guests, RSVPs, extras and announcements are deleted with it by the database)
router.delete('/:id', async (req, res) => {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in' });
  }

  try {
    const [rows] = await db.query('SELECT id FROM Events WHERE id = ? AND host_id = ?', [req.params.id, hostId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    await db.query('DELETE FROM Events WHERE id = ? AND host_id = ?', [req.params.id, hostId]);
    res.json({ message: 'Event deleted' });
  } catch (err) {
    console.error('Delete event error:', err.message);
    res.status(500).json({ error: 'Could not delete event' });
  }
});

module.exports = router;