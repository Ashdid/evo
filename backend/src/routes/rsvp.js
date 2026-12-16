const express = require('express');
const db = require('../config/db');

const crypto = require('crypto');
const QRCode = require('qrcode');

const router = express.Router();



const VALID_STATUS = ['yes', 'no', 'maybe'];

// give a "yes" RSVP its QR code (made once) and return the QR image as a data URL
async function ensureQr(rsvpId) {
  let token;
  const [rows] = await db.query('SELECT code_token FROM QRCodes WHERE rsvp_id = ?', [rsvpId]);
  if (rows.length > 0) {
    token = rows[0].code_token;
  } else {
    token = crypto.randomBytes(16).toString('hex'); // 32 hex characters
    await db.query(
      'INSERT INTO QRCodes (rsvp_id, code_token, is_used) VALUES (?, ?, 0)',
      [rsvpId, token]
    );
  }
  return QRCode.toDataURL(token);
}

// the answer is no longer "yes": remove the QR so a saved copy stops working
// (a QR that was already used is kept, because that guest has already entered)
async function removeQr(rsvpId) {
  await db.query('DELETE FROM QRCodes WHERE rsvp_id = ? AND is_used = 0', [rsvpId]);
}

// returns an error text, or null when the answer is fine
function checkAnswer(status, plusOnes) {
  if (!VALID_STATUS.includes(status)) return 'status must be yes, no or maybe';
  if (!Number.isInteger(plusOnes) || plusOnes < 0 || plusOnes > 5) {
    return 'plus_one_count must be a whole number from 0 to 5';
  }
  return null;
}

// save a new answer and return the QR image (null for no or maybe)
async function changeAnswer(rsvpId, status, plusOnes) {
  await db.query('UPDATE RSVPs SET status = ?, plus_one_count = ? WHERE id = ?', [status, plusOnes, rsvpId]);
  if (status === 'yes') return ensureQr(rsvpId);
  await removeQr(rsvpId);
  return null;
}

// find the RSVP that belongs to a secret ticket code
async function findTicket(code) {
  if (!/^[0-9a-f]{32}$/.test(code)) return null;
  const [rows] = await db.query(
    `SELECT g.name, r.id AS rsvp_id, r.status, r.plus_one_count,
            e.title, e.event_date, e.venue_name, e.share_slug, q.is_used
     FROM Guests g
     JOIN RSVPs r ON r.guest_id = g.id
     JOIN Events e ON e.id = g.event_id
     LEFT JOIN QRCodes q ON q.rsvp_id = r.id
     WHERE g.ticket_code = ?`,
    [code]
  );
  return rows[0] || null;
}

const DEAD_TICKET = 'This ticket link does not work. If you have an account, log in and open My RSVPs.';

// GET /api/rsvp/ticket/:code  -> what the ticket page shows
router.get('/ticket/:code', async (req, res) => {
  try {
    const ticket = await findTicket(req.params.code);
    if (!ticket) return res.status(404).json({ error: DEAD_TICKET });
    const { rsvp_id, is_used, ...shown } = ticket;
    const qr = ticket.status === 'yes' ? await ensureQr(rsvp_id) : null;
    res.json({ ...shown, used: Boolean(is_used), qr });
  } catch (err) {
    console.error('Ticket error:', err.message);
    res.status(500).json({ error: 'Could not load the ticket' });
  }
});

// PUT /api/rsvp/ticket/:code  -> change the answer with the secret link
router.put('/ticket/:code', async (req, res) => {
  const { status, plus_one_count } = req.body;
  const plusOnes = plus_one_count === undefined ? 0 : Number(plus_one_count);
  const problem = checkAnswer(status, plusOnes);
  if (problem) return res.status(400).json({ error: problem });
  try {
    const ticket = await findTicket(req.params.code);
    if (!ticket) return res.status(404).json({ error: DEAD_TICKET });
    const qr = await changeAnswer(ticket.rsvp_id, status, plusOnes);
    res.json({ status, plus_one_count: plusOnes, qr });
  } catch (err) {
    console.error('Ticket change error:', err.message);
    res.status(500).json({ error: 'Could not change your answer' });
  }
});

// POST /api/rsvp/:slug  -> a guest RSVPs to an event (name + email, login optional)
// an existing email is refused here, unless its owner is logged in
router.post('/:slug', async (req, res) => {
  const { name, email, status, plus_one_count, invite_code } = req.body;
  const plusOnes = plus_one_count === undefined ? 0 : Number(plus_one_count);
  const guestName = typeof name === 'string' ? name.trim() : '';
  const guestEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!guestName || guestName.length > 100) {
    return res.status(400).json({ error: 'name is required (up to 100 characters)' });
  }
  if (!guestEmail || guestEmail.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
    return res.status(400).json({ error: 'a valid email is required' });
  }
  if (!VALID_STATUS.includes(status)) {
    return res.status(400).json({ error: 'status must be yes, no or maybe' });
  }
  // the limit of 5 is our own choice, agree on it with the team
  if (!Number.isInteger(plusOnes) || plusOnes < 0 || plusOnes > 5) {
    return res.status(400).json({ error: 'plus_one_count must be a whole number from 0 to 5' });
  }

  try {
    const [events] = await db.query(
      'SELECT id, host_id, is_private, invite_code FROM Events WHERE share_slug = ?',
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

    const userId = req.session.userId || null;

    // the host does not RSVP to their own event while logged in
    if (userId !== null && userId === event.host_id) {
      return res.status(400).json({ error: 'You are the host of this event, so you do not need to RSVP' });
    }

    // find this guest by email for this event
    const [guests] = await db.query(
      'SELECT id, user_id, ticket_code FROM Guests WHERE event_id = ? AND email = ?',
      [event.id, guestEmail]
    );

    if (guests.length > 0) {
      const guest = guests[0];
      const byAccount = userId !== null && guest.user_id === userId;
      if (!byAccount) {
        if (userId !== null && guest.user_id !== null) {
          return res.status(403).json({ error: 'This RSVP belongs to another account' });
        }
        return res.status(409).json({
          error: 'This email already has an RSVP. Use your ticket link or log in to change it.'
        });
      }
      const [existing] = await db.query('SELECT id FROM RSVPs WHERE guest_id = ?', [guest.id]);
      await db.query('UPDATE Guests SET name = ? WHERE id = ?', [guestName, guest.id]);
      const qr = await changeAnswer(existing[0].id, status, plusOnes);
      return res.json({
        id: existing[0].id, status, plus_one_count: plusOnes, updated: true, qr,
        ticket: null
      });
    }

    // new guest: link to the account when logged in (one row per account per event),
    // otherwise give a secret ticket code
    let ownerId = userId;
    if (ownerId !== null) {
      const [mine] = await db.query('SELECT id FROM Guests WHERE event_id = ? AND user_id = ?', [event.id, ownerId]);
      if (mine.length > 0) ownerId = null;
    }
    const ticket = ownerId === null ? crypto.randomBytes(16).toString('hex') : null;
    const [created] = await db.query(
      'INSERT INTO Guests (event_id, user_id, name, email, ticket_code) VALUES (?, ?, ?, ?, ?)',
      [event.id, ownerId, guestName, guestEmail, ticket]
    );
    const [result] = await db.query(
      'INSERT INTO RSVPs (guest_id, status, plus_one_count) VALUES (?, ?, ?)',
      [created.insertId, status, plusOnes]
    );
    const qr = status === 'yes' ? await ensureQr(result.insertId) : null;

    res.status(201).json({ id: result.insertId, status, plus_one_count: plusOnes, updated: false, qr, ticket });
  } catch (err) {
    console.error('RSVP error:', err.message);
    res.status(500).json({ error: 'Could not save RSVP' });
  }
});

// GET /api/rsvp/event/:eventId/dashboard  -> guest counts for the host
router.get('/event/:eventId/dashboard', async (req, res) => {
   // only a logged-in user may continue
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Please log in first' });
  }
  try {
    const [events] = await db.query(
      'SELECT id, host_id FROM Events WHERE id = ?',
      [req.params.eventId]
    );
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    // only the host of this event may see the numbers
       if (events[0].host_id !== req.session.userId) {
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

    // arrived = QR codes already scanned (is_used = 1) for this event
    const [arrivedRows] = await db.query(
      `SELECT COUNT(*) AS arrived
       FROM QRCodes q
       JOIN RSVPs r ON r.id = q.rsvp_id
       JOIN Guests g ON g.id = r.guest_id
       WHERE g.event_id = ? AND q.is_used = 1`,
      [req.params.eventId]
    );
    const arrived = Number(arrivedRows[0].arrived);

    // VIP guests of this event, to show on the dashboard
    const [vipGuests] = await db.query(
      `SELECT id, name, email, vip_title, table_number, vip_notes
       FROM Guests WHERE event_id = ? AND is_vip = 1`,
      [req.params.eventId]
    );

    res.json({ event_id: events[0].id, ...counts, headcount, arrived, rsvped: counts.yes, vip_guests: vipGuests });
  } catch (err) {
    res.status(500).json({ error: 'Could not load dashboard' });
  }
});

// PUT /api/rsvp/event/:eventId/guests/:guestId/vip  -> host sets VIP details for one guest
router.put('/event/:eventId/guests/:guestId/vip', async (req, res) => {
  // only a logged-in user may continue
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Please log in first' });
  }

  const { is_vip, vip_title, table_number, vip_notes } = req.body;
  const title = typeof vip_title === 'string' ? vip_title.trim() : '';
  const notes = typeof vip_notes === 'string' ? vip_notes.trim() : '';

  if (title.length > 100) {
    return res.status(400).json({ error: 'vip_title can have up to 100 characters' });
  }
  if (notes.length > 500) {
    return res.status(400).json({ error: 'vip_notes can have up to 500 characters' });
  }
  // table number is optional: empty means "no table yet"
  let tableNumber = null;
  if (table_number !== undefined && table_number !== null && table_number !== '') {
    tableNumber = Number(table_number);
    if (!Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > 999) {
      return res.status(400).json({ error: 'table_number must be a whole number from 1 to 999' });
    }
  }
  const vip = is_vip === false ? 0 : 1;

  try {
    const [events] = await db.query(
      'SELECT id, host_id FROM Events WHERE id = ?',
      [req.params.eventId]
    );
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    // only the host of this event may change VIP details
    if (events[0].host_id !== req.session.userId) {
      return res.status(403).json({ error: 'Only the host can do this' });
    }

    // the guest must belong to THIS event
    const [guests] = await db.query(
      'SELECT id FROM Guests WHERE id = ? AND event_id = ?',
      [req.params.guestId, req.params.eventId]
    );
    if (guests.length === 0) {
      return res.status(404).json({ error: 'Guest not found' });
    }

    await db.query(
      'UPDATE Guests SET is_vip = ?, vip_title = ?, table_number = ?, vip_notes = ? WHERE id = ?',
      [vip, title || null, tableNumber, notes || null, guests[0].id]
    );

    res.json({
      guest_id: guests[0].id,
      is_vip: vip,
      vip_title: title || null,
      table_number: tableNumber,
      vip_notes: notes || null
    });
  } catch (err) {
    console.error('VIP error:', err.message);
    res.status(500).json({ error: 'Could not save VIP details' });
  }
});

// GET /api/rsvp/event/:eventId/guests?status=yes&search=ali  -> guest list for the host
router.get('/event/:eventId/guests', async (req, res) => {
  // only a logged-in user may continue
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Please log in first' });
  }

  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  if (status && !VALID_STATUS.includes(status)) {
    return res.status(400).json({ error: 'status must be yes, no or maybe' });
  }
  if (search.length > 100) {
    return res.status(400).json({ error: 'search can have up to 100 characters' });
  }

  try {
    const [events] = await db.query(
      'SELECT id, host_id FROM Events WHERE id = ?',
      [req.params.eventId]
    );
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    // only the host of this event may see the guest list
    if (events[0].host_id !== req.session.userId) {
      return res.status(403).json({ error: 'Only the host can see this' });
    }

    // build the query: the filters are added only when the host used them
    let sql = `SELECT g.id, g.name, g.email, r.status, r.plus_one_count,
                      g.is_vip, g.vip_title, g.table_number, g.vip_notes
               FROM Guests g
               JOIN RSVPs r ON r.guest_id = g.id
               WHERE g.event_id = ?`;
    const values = [req.params.eventId];

    if (status) {
      sql += ' AND r.status = ?';
      values.push(status);
    }
    if (search) {
      // a typed % or _ must not act as a wildcard, so we put a backslash before it
      const safeSearch = search.replace(/[\\%_]/g, '\\$&');
      sql += ' AND (g.name LIKE ? OR g.email LIKE ?)';
      values.push('%' + safeSearch + '%', '%' + safeSearch + '%');
    }
    sql += ' ORDER BY g.name';

    const [guests] = await db.query(sql, values);
    res.json({ event_id: events[0].id, guests });
  } catch (err) {
    console.error('Guest list error:', err.message);
    res.status(500).json({ error: 'Could not load guests' });
  }
});

// make one value safe to put in a CSV file
function csvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  // Excel runs text that starts with = + - or @ as a formula, so we put a ' before it
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  // wrap in quotes, and double any quote inside (so commas in a note stay in one cell)
  return '"' + text.replace(/"/g, '""') + '"';
}

// GET /api/rsvp/event/:eventId/export.csv  -> host downloads the guest list
router.get('/event/:eventId/export.csv', async (req, res) => {
  // only a logged-in user may continue
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Please log in first' });
  }

  try {
    const [events] = await db.query(
      'SELECT id, host_id FROM Events WHERE id = ?',
      [req.params.eventId]
    );
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    // only the host of this event may download the list
    if (events[0].host_id !== req.session.userId) {
      return res.status(403).json({ error: 'Only the host can see this' });
    }

    const [guests] = await db.query(
      `SELECT g.name, g.email, r.status, r.plus_one_count,
              g.is_vip, g.vip_title, g.table_number, g.vip_notes
       FROM Guests g
       JOIN RSVPs r ON r.guest_id = g.id
       WHERE g.event_id = ?
       ORDER BY g.name`,
      [req.params.eventId]
    );

    const lines = [['Name', 'Email', 'Answer', 'Plus-ones', 'VIP', 'VIP title', 'Table', 'VIP notes'].map(csvCell).join(',')];
    guests.forEach((g) => {
      lines.push([
        g.name, g.email, g.status, g.plus_one_count,
        g.is_vip ? 'Yes' : 'No', g.vip_title, g.table_number, g.vip_notes
      ].map(csvCell).join(','));
    });

    // \\uFEFF at the start tells Excel the file is UTF-8, so names show correctly
    const csv = '\uFEFF' + lines.join('\r\n') + '\r\n';
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="guest-list-event-' + events[0].id + '.csv"');
    res.send(csv);
  } catch (err) {
    console.error('CSV export error:', err.message);
    res.status(500).json({ error: 'Could not export guests' });
  }
});

module.exports = router;
// also used by /api/me
router.checkAnswer = checkAnswer;
router.changeAnswer = changeAnswer;
router.ensureQr = ensureQr;
