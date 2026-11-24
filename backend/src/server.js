require('dotenv').config();
const express = require('express');
const path = require('path');
const db = require('./config/db');

const app = express();
app.use(express.json())
app.use('/api/events', require('./routes/events'));
app.use(express.static(path.join(__dirname, '../../frontend')));

app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', database: 'not connected' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`EvO running on http://localhost:${PORT}`));