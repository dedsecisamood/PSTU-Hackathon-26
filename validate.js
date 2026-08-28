// validate.js — small guard for required request fields.

// Thrown errors carry .status so the central error handler in server.js
// can respond with the right HTTP code without each route repeating that logic.
function requireFields(body, fields) {
  const missing = fields.filter((field) => body[field] === undefined || body[field] === null || body[field] === '');

  if (missing.length > 0) {
    const error = new Error(`Missing required field(s): ${missing.join(', ')}`);
    error.status = 400;
    throw error;
  }
}

module.exports = { requireFields };
