require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./config/db');

const app = express();
app.use(express.json());

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is missing in .env');
}

// session ends after 30 minutes without activity
const SESSION_TIMEOUT_MINUTES = 30;

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: SESSION_TIMEOUT_MINUTES * 60 * 1000
  }
}));

app.use(express.static(path.join(__dirname, '../../frontend')));
app.use('/api/rsvp', require('./routes/rsvp'));
app.use('/api/events', require('./routes/events'));
app.use('/api/extras', require('./routes/extras'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/checkin', require('./routes/checkin'));
app.use('/api/me', require('./routes/me'));

// any address like /e/5cf90320 shows the event page
app.get('/e/:slug', (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/event.html'));
});

app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    console.error('DB error:', err.message);
    res.status(500).json({ status: 'error', database: 'not connected' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`EvO running on http://localhost:${PORT}`));