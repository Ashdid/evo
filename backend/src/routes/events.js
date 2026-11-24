const express = require('express');
const crypto = require('crypto');
const db = require('../config/db');

const router = express.Router();

// Temporary: replace with the logged-in user when login is ready
const TEMP_HOST_ID = 1;

// POST /api/events  -> create a new event
router.post('/', async (req, res) => {
  const { title, description, event_date, is_private } = req.body;

  if (!title || !event_date) {
    return res.status(400).json({ error: 'title and event_date are required' });
  }

  // random text for the share link, like "a3f9c21b"
  const share_slug = crypto.randomBytes(4).toString('hex');

  try {
    const [result] = await db.query(
      `INSERT INTO Events (host_id, title, description, event_date, is_private, share_slug)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [TEMP_HOST_ID, title, description || null, event_date, is_private ? 1 : 0, share_slug]
    );
    res.status(201).json({ id: result.insertId, share_slug, link: `/e/${share_slug}` });
  } catch (err) {
    res.status(500).json({ error: 'Could not create event' });
  }
});

module.exports = router;