// db.js — single shared better-sqlite3 connection for the app.
require('dotenv').config();
const Database = require('better-sqlite3');

const DB_PATH = process.env.DB_PATH || 'data.db';

const db = new Database(DB_PATH);

// WAL mode lets reads and writes happen concurrently without blocking
// each other — important as soon as more than one request hits the
// server at the same time (e.g. two team members demoing at once).
db.pragma('journal_mode = WAL');

// Generic `items` table — rename/extend per-hackathon, this is just a
// starting point so there's something to read/write on day one.
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available',
    version INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

// `version` exists so concurrent requests can safely "claim" the same
// row without a lock: each update checks the version it last read, so
// only one of two racing requests can win (see claim.js).
module.exports = db;
