/**
 * SQLite storage using Node's built-in `node:sqlite` module (Node >= 22.13),
 * so there is no native dependency to compile.
 */
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const dbPath = path.resolve(process.env.DATABASE_PATH || './data/botlens.sqlite');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new DatabaseSync(dbPath);
db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS visits (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    ts            TEXT    NOT NULL,          -- ISO-8601 UTC timestamp
    path          TEXT    NOT NULL,
    query         TEXT,                      -- raw query string without "?"
    bot_type      TEXT    NOT NULL,          -- category key, e.g. "googlebot"
    bot_name      TEXT,                      -- specific signature, e.g. "AdsBot-Google-Mobile"
    user_agent    TEXT,
    ip            TEXT,
    referrer      TEXT,
    status        INTEGER,                   -- HTTP response status
    verification  TEXT,                      -- verified | fake | error | NULL (not checked)
    verified_host TEXT                       -- reverse-DNS hostname, if any
  );
  CREATE INDEX IF NOT EXISTS idx_visits_ts       ON visits(ts);
  CREATE INDEX IF NOT EXISTS idx_visits_bot_type ON visits(bot_type);
  CREATE INDEX IF NOT EXISTS idx_visits_path     ON visits(path);
`);

const insertStmt = db.prepare(`
  INSERT INTO visits (ts, path, query, bot_type, bot_name, user_agent, ip, referrer, status, verification, verified_host)
  VALUES (:ts, :path, :query, :bot_type, :bot_name, :user_agent, :ip, :referrer, :status, :verification, :verified_host)
`);

function insertVisit(v) {
  insertStmt.run({
    ts: v.ts,
    path: v.path,
    query: v.query ?? null,
    bot_type: v.bot_type,
    bot_name: v.bot_name ?? null,
    user_agent: v.user_agent ?? null,
    ip: v.ip ?? null,
    referrer: v.referrer ?? null,
    status: v.status ?? null,
    verification: v.verification ?? null,
    verified_host: v.verified_host ?? null,
  });
}

/** Builds a WHERE clause from the dashboard filters. Always parameterised. */
function buildWhere({ botType, path: pathFilter, since } = {}) {
  const clauses = [];
  const params = {};
  if (botType) { clauses.push('bot_type = :botType'); params.botType = botType; }
  if (pathFilter) { clauses.push('path = :path'); params.path = pathFilter; }
  if (since) { clauses.push('ts >= :since'); params.since = since; }
  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
}

function recentVisits(filters, limit = 200) {
  const { where, params } = buildWhere(filters);
  return db.prepare(`SELECT * FROM visits ${where} ORDER BY id DESC LIMIT :limit`).all({ ...params, limit });
}

function summaryByBotType(filters) {
  const { where, params } = buildWhere(filters);
  return db.prepare(`
    SELECT bot_type,
           COUNT(*)                                           AS visits,
           COUNT(DISTINCT path)                               AS pages,
           SUM(CASE WHEN verification = 'fake' THEN 1 ELSE 0 END)     AS fake,
           SUM(CASE WHEN verification = 'verified' THEN 1 ELSE 0 END) AS verified,
           MAX(ts)                                            AS last_seen
    FROM visits ${where}
    GROUP BY bot_type
    ORDER BY visits DESC
  `).all(params);
}

function pagesByBotType(filters) {
  const { where, params } = buildWhere(filters);
  return db.prepare(`
    SELECT bot_type, path, COUNT(*) AS visits, MAX(ts) AS last_seen
    FROM visits ${where}
    GROUP BY bot_type, path
    ORDER BY bot_type, visits DESC
  `).all(params);
}

/** Counts per bucket per bot type. `bucketFormat` is a strftime pattern. */
function timeseries(filters, bucketFormat) {
  const { where, params } = buildWhere(filters);
  return db.prepare(`
    SELECT strftime(:fmt, ts) AS bucket, bot_type, COUNT(*) AS visits
    FROM visits ${where}
    GROUP BY bucket, bot_type
    ORDER BY bucket
  `).all({ ...params, fmt: bucketFormat });
}

function distinctPaths() {
  return db.prepare('SELECT DISTINCT path FROM visits ORDER BY path').all().map((r) => r.path);
}

module.exports = { db, insertVisit, recentVisits, summaryByBotType, pagesByBotType, timeseries, distinctPaths };
