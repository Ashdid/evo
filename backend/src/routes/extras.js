const express = require('express');
const db = require('../config/db');

const router = express.Router();

const BLOCK_TYPES = ['custom_info', 'faq'];

// GET /api/extras/event/:eventId  -> all blocks of my event (host only)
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
      'SELECT id, block_type, title, content, is_enabled FROM EventExtras WHERE event_id = ? ORDER BY id',
      [req.params.eventId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Extras list error:', err.message);
    res.status(500).json({ error: 'Could not load extras' });
  }
});

// POST /api/extras/event/:eventId  -> add a block (host only)
router.post('/event/:eventId', async (req, res) => {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in' });
  }

  const { block_type } = req.body;
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';

  if (!BLOCK_TYPES.includes(block_type)) {
    return res.status(400).json({ error: 'block_type must be custom_info or faq' });
  }
  if (!title || title.length > 150 || !content) {
    return res.status(400).json({ error: 'title (up to 150 characters) and content are required' });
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
      'INSERT INTO EventExtras (event_id, block_type, title, content) VALUES (?, ?, ?, ?)',
      [req.params.eventId, block_type, title, content]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    console.error('Extras add error:', err.message);
    res.status(500).json({ error: 'Could not add block' });
  }
});

// PUT /api/extras/:extraId  -> change a block: title, content, on or off (host only)
router.put('/:extraId', async (req, res) => {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in' });
  }

  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  const isEnabled = req.body.is_enabled ? 1 : 0;

  if (!title || title.length > 150 || !content) {
    return res.status(400).json({ error: 'title (up to 150 characters) and content are required' });
  }

  try {
    // the block must belong to an event of this host
    const [rows] = await db.query(
      `SELECT x.id FROM EventExtras x
       JOIN Events e ON e.id = x.event_id
       WHERE x.id = ? AND e.host_id = ?`,
      [req.params.extraId, hostId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Block not found' });
    }

    await db.query(
      'UPDATE EventExtras SET title = ?, content = ?, is_enabled = ? WHERE id = ?',
      [title, content, isEnabled, req.params.extraId]
    );
    res.json({ message: 'Block updated' });
  } catch (err) {
    console.error('Extras update error:', err.message);
    res.status(500).json({ error: 'Could not update block' });
  }
});

// DELETE /api/extras/:extraId  -> remove a block (host only)
router.delete('/:extraId', async (req, res) => {
  const hostId = req.session && req.session.userId;
  if (!hostId) {
    return res.status(401).json({ error: 'Please log in' });
  }

  try {
    const [rows] = await db.query(
      `SELECT x.id FROM EventExtras x
       JOIN Events e ON e.id = x.event_id
       WHERE x.id = ? AND e.host_id = ?`,
      [req.params.extraId, hostId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Block not found' });
    }

    await db.query('DELETE FROM EventExtras WHERE id = ?', [req.params.extraId]);
    res.json({ message: 'Block deleted' });
  } catch (err) {
    console.error('Extras delete error:', err.message);
    res.status(500).json({ error: 'Could not delete block' });
  }
});

module.exports = router;