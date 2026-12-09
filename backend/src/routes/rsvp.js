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

// POST /api/rsvp/:slug  -> a guest RSVPs to an event (name + email, no login)
// the same email can send it again to change the answer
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

    // find this guest by email for this event, or create the guest
    let guestId;
    const [guests] = await db.query(
      'SELECT id FROM Guests WHERE event_id = ? AND email = ?',
      [event.id, guestEmail]
    );
    if (guests.length > 0) {
      guestId = guests[0].id;
      await db.query('UPDATE Guests SET name = ? WHERE id = ?', [guestName, guestId]);
    } else {
      const [created] = await db.query(
        'INSERT INTO Guests (event_id, user_id, name, email) VALUES (?, NULL, ?, ?)',
        [event.id, guestName, guestEmail]
      );
      guestId = created.insertId;
    }

    // one RSVP per guest: a second answer updates the first one
    const [existing] = await db.query('SELECT id FROM RSVPs WHERE guest_id = ?', [guestId]);
    if (existing.length > 0) {
      await db.query(
        'UPDATE RSVPs SET status = ?, plus_one_count = ? WHERE id = ?',
        [status, plusOnes, existing[0].id]
      );
            let qr = null;
      if (status === 'yes') {
        qr = await ensureQr(existing[0].id);
      } else {
        await removeQr(existing[0].id);
      }
      return res.json({ id: existing[0].id, status, plus_one_count: plusOnes, updated: true, qr });
    }

    const [result] = await db.query(
      'INSERT INTO RSVPs (guest_id, status, plus_one_count) VALUES (?, ?, ?)',
      [guestId, status, plusOnes]
    );

      let qr = null;
    if (status === 'yes') {
      qr = await ensureQr(result.insertId);
    }

    res.status(201).json({ id: result.insertId, status, plus_one_count: plusOnes, updated: false, qr });
    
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