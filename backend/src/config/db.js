const mysql = require('mysql2/promise');
require('dotenv').config();

// A "pool" keeps a few connections open and reuses them
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
});

module.exports = pool;