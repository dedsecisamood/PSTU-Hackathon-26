// server.js — generic Express API + static file server.
require('dotenv').config();
const path = require('path');
const express = require('express');
const db = require('./db');
const { requireFields } = require('./validate');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/items', (req, res, next) => {
  try {
    const items = db.prepare('SELECT * FROM items ORDER BY id DESC').all();
    res.json(items);
  } catch (error) {
    next(error);
  }
});

app.post('/api/items', (req, res, next) => {
  try {
    requireFields(req.body, ['name']);

    const stmt = db.prepare('INSERT INTO items (name) VALUES (?)');
    const result = stmt.run(req.body.name);

    res.status(201).json({ id: result.lastInsertRowid });
  } catch (error) {
    next(error);
  }
});

// Central error handler — kept last so every route's thrown/forwarded
// error ends up with the same response shape instead of each route
// formatting its own.
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
