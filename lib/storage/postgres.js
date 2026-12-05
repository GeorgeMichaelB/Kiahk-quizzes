'use strict';
/*
 * Postgres storage, used when DATABASE_URL (or POSTGRES_URL) is set — for example a free Neon
 * database connected to the project on Vercel.
 *
 * Safety: the database itself refuses to change or delete submitted answers, uploaded pictures
 * and restore points (a trigger raises an error on UPDATE, DELETE or TRUNCATE), so they cannot be
 * erased by mistake, not even by a bug in the app.
 */
const crypto = require('crypto');
const { Pool } = require('pg');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS kiahk_kv (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS kiahk_responses (
  seq bigserial PRIMARY KEY,
  id text NOT NULL,
  week int NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS kiahk_uploads (
  name text PRIMARY KEY,
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS kiahk_backups (
  day text PRIMARY KEY,
  data text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS kiahk_restore_points (
  seq bigserial PRIMARY KEY,
  data text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE OR REPLACE FUNCTION kiahk_keep_forever() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Kiahk Quizzes: % on % is blocked so the data cannot be erased by mistake', TG_OP, TG_TABLE_NAME;
END $$;
CREATE OR REPLACE TRIGGER kiahk_responses_keep BEFORE UPDATE OR DELETE ON kiahk_responses FOR EACH ROW EXECUTE FUNCTION kiahk_keep_forever();
CREATE OR REPLACE TRIGGER kiahk_responses_keep_all BEFORE TRUNCATE ON kiahk_responses FOR EACH STATEMENT EXECUTE FUNCTION kiahk_keep_forever();
CREATE OR REPLACE TRIGGER kiahk_uploads_keep BEFORE UPDATE OR DELETE ON kiahk_uploads FOR EACH ROW EXECUTE FUNCTION kiahk_keep_forever();
CREATE OR REPLACE TRIGGER kiahk_uploads_keep_all BEFORE TRUNCATE ON kiahk_uploads FOR EACH STATEMENT EXECUTE FUNCTION kiahk_keep_forever();
CREATE OR REPLACE TRIGGER kiahk_restore_points_keep BEFORE UPDATE OR DELETE ON kiahk_restore_points FOR EACH ROW EXECUTE FUNCTION kiahk_keep_forever();
CREATE OR REPLACE TRIGGER kiahk_restore_points_keep_all BEFORE TRUNCATE ON kiahk_restore_points FOR EACH STATEMENT EXECUTE FUNCTION kiahk_keep_forever();
`;

module.exports = function createPostgresStorage(connectionString) {
  const pool = new Pool({ connectionString, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 20_000 });
  pool.on('error', (err) => console.error('Database connection error:', err.message));

  async function transaction(work) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  let ready = null;
  function init() {
    if (!ready) {
      ready = transaction(async (c) => {
        await c.query('SELECT pg_advisory_xact_lock(7272025)'); // one instance creates the tables at a time
        await c.query(SCHEMA);
      }).catch((err) => {
        ready = null; // try again on the next request
        throw err;
      });
    }
    return ready;
  }
  const query = async (text, params) => {
    await init();
    return pool.query(text, params);
  };

  return {
    kind: 'postgres',
    where: 'Postgres database',
    init,

    async readContent() {
      const r = await query("SELECT value FROM kiahk_kv WHERE key = 'content'");
      return r.rows[0] ? r.rows[0].value : null;
    },
    // Row lock, so two saves at the same moment can never overwrite each other.
    async updateContent(fn) {
      await init();
      return transaction(async (c) => {
        const r = await c.query("SELECT value FROM kiahk_kv WHERE key = 'content' FOR UPDATE");
        const next = fn(r.rows[0] ? r.rows[0].value : null);
        await c.query(
          `INSERT INTO kiahk_kv (key, value, updated_at) VALUES ('content', $1, now())
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
          [JSON.stringify(next)],
        );
        return next;
      });
    },

    async appendResponse(record) {
      await query('INSERT INTO kiahk_responses (id, week, data) VALUES ($1, $2, $3)', [
        record.id,
        record.week,
        JSON.stringify(record),
      ]);
    },
    async readResponses() {
      const r = await query('SELECT data FROM kiahk_responses ORDER BY seq');
      return r.rows.map((row) => row.data);
    },

    async saveUpload(name, buf) {
      await query('INSERT INTO kiahk_uploads (name, data) VALUES ($1, $2)', [name, buf]);
    },
    async readUpload(name) {
      const r = await query('SELECT data FROM kiahk_uploads WHERE name = $1', [name]);
      return r.rows[0] ? r.rows[0].data : null;
    },

    async getSecret() {
      await query("INSERT INTO kiahk_kv (key, value) VALUES ('session_secret', $1) ON CONFLICT (key) DO NOTHING", [
        JSON.stringify(crypto.randomBytes(32).toString('hex')),
      ]);
      const r = await query("SELECT value FROM kiahk_kv WHERE key = 'session_secret'");
      return r.rows[0].value;
    },

    async writeBackup(day, text) {
      await query(
        `INSERT INTO kiahk_backups (day, data, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (day) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [day, text],
      );
    },
    async readBackup(day) {
      const r = await query('SELECT data FROM kiahk_backups WHERE day = $1', [day]);
      return r.rows[0] ? r.rows[0].data : null;
    },
    async backupUpdatedAt(day) {
      const r = await query('SELECT updated_at FROM kiahk_backups WHERE day = $1', [day]);
      return r.rows[0] ? r.rows[0].updated_at : null;
    },
    async listBackups() {
      const r = await query('SELECT day, octet_length(data) AS size, updated_at FROM kiahk_backups ORDER BY day DESC');
      return r.rows.map((row) => ({ day: row.day, size: Number(row.size), updatedAt: row.updated_at.toISOString() }));
    },
    async pruneBackups(keep) {
      await query('DELETE FROM kiahk_backups WHERE day NOT IN (SELECT day FROM kiahk_backups ORDER BY day DESC LIMIT $1)', [
        keep,
      ]);
    },
    async writeRestorePoint(text) {
      await query('INSERT INTO kiahk_restore_points (data) VALUES ($1)', [text]);
    },
  };
};
