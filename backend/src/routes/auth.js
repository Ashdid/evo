const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../config/db');

const router = express.Router();

// users can pick these roles; admin can never be chosen at registration
const ALLOWED_ROLES = ['host', 'guest', 'staff'];

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'password must be at least 8 characters' });
  }

  const userRole = ALLOWED_ROLES.includes(role) ? role : 'guest';

  try {
    const [existing] = await db.query('SELECT id FROM Users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // turn the password into a hash, so the real password is never stored
    const password_hash = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      'INSERT INTO Users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, password_hash, userRole]
    );

    res.status(201).json({ id: result.insertId, name, email, role: userRole });
  } catch (err) {
    res.status(500).json({ error: 'Could not register user' });
  }
});

module.exports = router;