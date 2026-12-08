const express = require('express');
const db = require('../config/db');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/admin/logs  -> login attempts, newest first (admin only)
router.get('/logs', requireRole('admin'), async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM LoginAttempts ORDER BY attempted_at DESC LIMIT 200'
    );
    res.json(rows);
  } catch (err) {
    console.error('Admin log error:', err.message);
    res.status(500).json({ error: 'Could not load logs' });
  }
});

module.exports = router;