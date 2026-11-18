/**
 * /admin/bots dashboard (password protected, see middleware/adminAuth.js).
 *
 * Query params (all optional):
 *   bot_type  - one of the category keys in config/bot-signatures.js
 *   path      - exact request path, e.g. /landing
 *   range     - 24h (hourly buckets) | 7d | 30d (daily buckets). Default 7d.
 */
const express = require('express');
const db = require('../db');
const { categories } = require('../lib/classify');
const { renderDashboard } = require('../views/dashboard');

const RANGES = {
  '24h': { label: 'Last 24 hours', unit: 'hour', count: 24, sqlFormat: '%Y-%m-%dT%H:00' },
  '7d':  { label: 'Last 7 days',   unit: 'day',  count: 7,  sqlFormat: '%Y-%m-%d' },
  '30d': { label: 'Last 30 days',  unit: 'day',  count: 30, sqlFormat: '%Y-%m-%d' },
};

function adminRouter() {
  const router = express.Router();

  router.get('/', (req, res) => {
    // Validate filters against known values; ignore anything else.
    const botType = categories[req.query.bot_type] ? req.query.bot_type : '';
    const knownPaths = db.distinctPaths();
    const path = knownPaths.includes(req.query.path) ? req.query.path : '';
    const rangeKey = RANGES[req.query.range] ? req.query.range : '7d';
    const range = RANGES[rangeKey];

    const buckets = makeBuckets(range);
    const filters = { botType, path, since: buckets.since };

    res.type('html').send(
      renderDashboard({
        categories,
        filters: { botType, path, range: rangeKey },
        ranges: RANGES,
        knownPaths,
        summary: db.summaryByBotType(filters),
        pages: db.pagesByBotType(filters),
        recent: db.recentVisits(filters, 200),
        chart: buildChartData(db.timeseries(filters, range.sqlFormat), buckets.labels),
      })
    );
  });

  return router;
}

/**
 * Builds the full list of time-bucket labels (UTC) so empty hours/days show as 0
 * rather than disappearing from the chart. Labels match the SQL strftime format.
 */
function makeBuckets({ unit, count }) {
  const now = new Date();
  const labels = [];
  const stepMs = unit === 'hour' ? 3600e3 : 86400e3;
  for (let i = count - 1; i >= 0; i--) {
    const iso = new Date(now.getTime() - i * stepMs).toISOString();
    labels.push(unit === 'hour' ? `${iso.slice(0, 13)}:00` : iso.slice(0, 10));
  }
  // Start of the first bucket, as an ISO string comparable with the `ts` column.
  const since = unit === 'hour' ? `${labels[0]}:00.000Z` : `${labels[0]}T00:00:00.000Z`;
  return { labels, since };
}

/** Pivot SQL rows [{bucket, bot_type, visits}] into Chart.js datasets per bot type. */
function buildChartData(rows, labels) {
  const series = {};
  for (const row of rows) {
    series[row.bot_type] ??= Object.fromEntries(labels.map((l) => [l, 0]));
    if (row.bucket in series[row.bot_type]) series[row.bot_type][row.bucket] = row.visits;
  }
  const datasets = Object.keys(categories)
    .filter((type) => series[type])
    .map((type) => ({
      label: categories[type].label,
      data: labels.map((l) => series[type][l]),
      borderColor: categories[type].color,
      backgroundColor: categories[type].color,
    }));
  return { labels, datasets };
}

module.exports = adminRouter;
