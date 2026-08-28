// seed.js — resets `items` to a known set of sample rows for demos.
const db = require('./db');

const SAMPLE_NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo'];

// Wrapped in a transaction so a failed insert can't leave the table
// half-cleared, half-seeded.
const seed = db.transaction((names) => {
  db.prepare('DELETE FROM items').run();

  const insert = db.prepare('INSERT INTO items (name) VALUES (?)');
  for (const name of names) {
    insert.run(name);
  }
});

seed(SAMPLE_NAMES);

const { count } = db.prepare('SELECT COUNT(*) AS count FROM items').get();
console.log(`Seeded ${count} items.`);
