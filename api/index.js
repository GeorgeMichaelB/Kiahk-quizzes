'use strict';
// Vercel runs the API as a serverless function from this file (see vercel.json).
// Data is kept in the Postgres database connected to the project (DATABASE_URL / POSTGRES_URL).

let handler;
try {
  const { createApp } = require('../lib/app');
  handler = createApp();
} catch (err) {
  // Never crash silently ("FUNCTION_INVOCATION_FAILED"): answer with what went wrong.
  console.error('The API could not start:', err);
  handler = (req, res) => {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: `The server could not start: ${err.code || err.name}: ${String(err.message).slice(0, 300)}` }));
  };
}

process.on('unhandledRejection', (err) => console.error('Unhandled promise rejection:', err));

module.exports = handler;
