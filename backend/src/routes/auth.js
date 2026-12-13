const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../config/db');

const router = express.Router();

// login limit: 5 wrong tries locks the login for 15 minutes
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

// RSVPs made without an account belong to an email address. When that email gets an account
// (or logs in), those RSVPs are linked to the account and their secret ticket link stops working.
// A problem here must never stop a login, so errors are only printed.
async function linkGuestsToUser(userId, email) {
  try {
    await db.query(
      'UPDATE IGNORE Guests SET user_id = ?, ticket_code = NULL WHERE email = ? AND user_id IS NULL',
      [userId, email]
    );
  } catch (err) {
    console.error('Could not link RSVPs to the account:', err.message);
  }
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'password must be at least 8 characters' });
  }

  try {
    const [existing] = await db.query('SELECT id FROM Users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.', exists: true });
    }

    // turn the password into a hash, so the real password is never stored
    const password_hash = await bcrypt.hash(password, 10);

    // one account for everything: the role is not chosen here (the database default is 'user', only admins differ)
    const [result] = await db.query(
      'INSERT INTO Users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, password_hash]
    );

    // the new person is logged in straight away
    req.session.userId = result.insertId;
    req.session.role = 'user';
    await linkGuestsToUser(result.insertId, email);

    res.status(201).json({ id: result.insertId, name, email, role: 'user' });
  } catch (err) {
    res.status(500).json({ error: 'Could not register user' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  try {
    const [failed] = await db.query(
    `SELECT COUNT(*) AS failures FROM LoginAttempts
     WHERE email = ? AND success = 0
     AND attempted_at > (NOW() - INTERVAL ${LOCK_MINUTES} MINUTE)`,
    [email]
  );

  if (failed[0].failures >= MAX_FAILED_ATTEMPTS) {
    return res.status(429).json({
      error: 'Too many failed attempts. Please try again later.'
    });
  }
    const [rows] = await db.query(
      'SELECT id, name, email, password_hash, role FROM Users WHERE email = ?',
      [email]
    );
    const user = rows[0];

    // check the password only if the user exists
    let passwordOk = false;
    if (user) {
      passwordOk = await bcrypt.compare(password, user.password_hash);
    }

    // save every attempt, success or fail
    await db.query(
      'INSERT INTO LoginAttempts (email, success, ip_address) VALUES (?, ?, ?)',
      [email, passwordOk ? 1 : 0, req.ip]
    );

    if (!passwordOk) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // remember who is logged in (Member 2 reads these two names)
    req.session.userId = user.id;
    req.session.role = user.role;
    await linkGuestsToUser(user.id, user.email);

    res.status(200).json({ id: user.id, name: user.name, role: user.role });
  } catch (err) {
    res.status(500).json({ error: 'Could not log in' });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.status(200).json({ message: 'Logged out' });
  });
});

// GET /api/auth/me
router.get('/me', async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not logged in' });
  }

  try {
    const [rows] = await db.query(
      'SELECT id, name, email, role FROM Users WHERE id = ?',
      [req.session.userId]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Not logged in' });
    }
    res.status(200).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Could not load user' });
  }
});

module.exports = router;