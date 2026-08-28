// claim.js — compare-and-swap "claim" of a row.

// Why: if two requests both read the same row and then both try to
// claim it, a plain UPDATE would let both succeed. Checking id AND
// version AND status in the WHERE clause means only the request whose
// version still matches the current row wins — the loser's WHERE
// matches zero rows instead of overwriting the winner's change.
function claim(db, table, id, expectedVersion) {
  // `table` is interpolated because SQLite can't parameterize identifiers —
  // only ever pass a hardcoded table name here, never raw user input.
  const stmt = db.prepare(
    `UPDATE ${table}
     SET status = 'claimed', version = version + 1
     WHERE id = ? AND version = ? AND status = 'available'`
  );

  const result = stmt.run(id, expectedVersion);

  return result.changes === 1;
}

module.exports = { claim };
