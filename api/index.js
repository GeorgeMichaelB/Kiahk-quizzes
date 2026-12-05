'use strict';
// Vercel runs the API as a serverless function from this file (see vercel.json).
// Data is kept in the Postgres database connected to the project (DATABASE_URL / POSTGRES_URL).
const { createApp } = require('../lib/app');

module.exports = createApp();
