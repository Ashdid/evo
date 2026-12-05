const express = require('express');
const db = require('../config/db');

const router = express.Router();

// GET /api/announcements/event/:eventId  -> all announcements of my event (host only)
router.get('/event/:eventId', async (req, res) => {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in' });
  }

  try {
    const [events] = await db.query(
      'SELECT id FROM Events WHERE id = ? AND host_id = ?',
      [req.params.eventId, hostId]
    );
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const [rows] = await db.query(
      'SELECT id, message, created_at FROM Announcements WHERE event_id = ? ORDER BY created_at DESC, id DESC',
      [req.params.eventId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Announcements list error:', err.message);
    res.status(500).json({ error: 'Could not load announcements' });
  }
});

// POST /api/announcements/event/:eventId  -> post an announcement (host only)
router.post('/event/:eventId', async (req, res) => {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in' });
  }

  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
  if (!message || message.length > 1000) {
    return res.status(400).json({ error: 'message is required (up to 1000 characters)' });
  }

  try {
    const [events] = await db.query(
      'SELECT id FROM Events WHERE id = ? AND host_id = ?',
      [req.params.eventId, hostId]
    );
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const [result] = await db.query(
      'INSERT INTO Announcements (event_id, message) VALUES (?, ?)',
      [req.params.eventId, message]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    console.error('Announcement add error:', err.message);
    res.status(500).json({ error: 'Could not post announcement' });
  }
});

// DELETE /api/announcements/:id  -> remove an announcement (host only)
router.delete('/:id', async (req, res) => {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in' });
  }

  try {
    // the announcement must belong to an event of this host
    const [rows] = await db.query(
      `SELECT a.id FROM Announcements a
       JOIN Events e ON e.id = a.event_id
       WHERE a.id = ? AND e.host_id = ?`,
      [req.params.id, hostId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Announcement not found' });
    }

    await db.query('DELETE FROM Announcements WHERE id = ?', [req.params.id]);
    res.json({ message: 'Announcement deleted' });
  } catch (err) {
    console.error('Announcement delete error:', err.message);
    res.status(500).json({ error: 'Could not delete announcement' });
  }
});

module.exports = router;