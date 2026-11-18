/**
 * Dashboard template. Server-rendered HTML + Chart.js (from cdnjs) for the time chart.
 */
const { esc, jsonForScript } = require('../lib/html');

function renderDashboard({ categories, filters, ranges, knownPaths, summary, pages, recent, chart }) {
  const summaryByType = Object.fromEntries(summary.map((s) => [s.bot_type, s]));
  const total = summary.reduce((n, s) => n + s.visits, 0);

  const qs = (overrides) => {
    const p = new URLSearchParams({ ...filters, ...overrides });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    const s = p.toString();
    return s ? `?${s}` : '';
  };

  const badge = (type) =>
    `<span class="badge" style="--c:${esc(categories[type]?.color || '#888')}">${esc(categories[type]?.label || type)}</span>`;

  const verificationCell = (v) => {
    if (!v.verification) return '<span class="muted">-</span>';
    const cls = { verified: 'ok', fake: 'bad', error: 'warn' }[v.verification] || '';
    const title = v.verified_host ? ` title="${esc(v.verified_host)}"` : '';
    return `<span class="pill ${cls}"${title}>${esc(v.verification)}</span>`;
  };

  // --- Summary cards: one per category, including zero counts ----------------
  const cards = Object.entries(categories)
    .map(([type, cat]) => {
      const s = summaryByType[type];
      const fakeNote = s?.fake ? `<div class="bad-text">${s.fake} fake (failed rDNS)</div>` : '';
      return `
      <a class="card${filters.botType === type ? ' active' : ''}" href="${esc(qs({ bot_type: filters.botType === type ? '' : type }))}" style="--c:${esc(cat.color)}">
        <div class="card-label">${esc(cat.label)}</div>
        <div class="card-num">${s ? s.visits : 0}</div>
        <div class="muted">${s ? `${s.pages} page${s.pages === 1 ? '' : 's'} &middot; last ${esc(fmtTime(s.last_seen))}` : 'no visits'}</div>
        ${fakeNote}
      </a>`;
    })
    .join('');

  // --- Pages visited by each bot type ----------------------------------------
  const pageRows = pages
    .map((p) => `
      <tr>
        <td>${badge(p.bot_type)}</td>
        <td><a href="${esc(qs({ path: p.path }))}"><code>${esc(p.path)}</code></a></td>
        <td class="num">${p.visits}</td>
        <td class="nowrap">${esc(fmtTime(p.last_seen))}</td>
      </tr>`)
    .join('');

  // --- Recent visits table ----------------------------------------------------
  const recentRows = recent
    .map((v) => `
      <tr>
        <td class="nowrap">${esc(fmtTime(v.ts))}</td>
        <td>${badge(v.bot_type)}<div class="muted small">${esc(v.bot_name)}</div></td>
        <td><code>${esc(v.path)}</code>${v.query ? `<div class="muted small">?${esc(v.query)}</div>` : ''}</td>
        <td class="num">${esc(v.status)}</td>
        <td>${verificationCell(v)}</td>
        <td class="nowrap"><code>${esc(v.ip)}</code></td>
        <td class="ua" title="${esc(v.user_agent)}">${esc(v.user_agent)}</td>
        <td class="ua" title="${esc(v.referrer)}">${esc(v.referrer) || '<span class="muted">-</span>'}</td>
      </tr>`)
    .join('');

  const option = (value, label, selected) =>
    `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>BotLens - Crawler Dashboard</title>
  <style>
    :root { --bg:#f6f7fb; --fg:#1d2033; --muted:#6b7090; --line:#e3e5ef; --card:#fff; --ok:#1e8e3e; --bad:#d93025; --warn:#e37400; }
    * { box-sizing: border-box; }
    body { margin:0; font: 14px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background:var(--bg); color:var(--fg); }
    header { padding: 20px 24px; border-bottom: 1px solid var(--line); background: var(--card); display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; }
    header h1 { margin:0; font-size: 1.25rem; }
    main { padding: 20px 24px; max-width: 1400px; margin: 0 auto; }
    @media (max-width: 640px) { header, main { padding-left:16px; padding-right:16px; } }
    h2 { font-size: 1rem; margin: 28px 0 10px; }
    .muted { color: var(--muted); } .small { font-size: 12px; } .nowrap { white-space: nowrap; }
    form.filters { display:flex; gap:10px; flex-wrap:wrap; align-items:end; }
    form.filters label { display:flex; flex-direction:column; font-size:12px; color:var(--muted); gap:2px; }
    select, button { font: inherit; padding: 6px 10px; border:1px solid var(--line); border-radius: 6px; background:#fff; }
    button { background: var(--fg); color:#fff; border-color: var(--fg); cursor:pointer; }
    .cards { display:grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
    .card { display:block; background:var(--card); border:1px solid var(--line); border-left: 4px solid var(--c); border-radius: 8px; padding: 12px 14px; color:inherit; text-decoration:none; }
    .card.active { outline: 2px solid var(--c); }
    .card-label { font-weight: 600; } .card-num { font-size: 1.8rem; font-weight: 700; }
    .bad-text { color: var(--bad); font-size: 12px; font-weight: 600; }
    .panel { background: var(--card); border: 1px solid var(--line); border-radius: 8px; padding: 14px; }
    .chart-wrap { position: relative; height: 300px; }
    .table-wrap { overflow-x: auto; background: var(--card); border: 1px solid var(--line); border-radius: 8px; }
    table { border-collapse: collapse; width: 100%; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
    th { font-size: 12px; color: var(--muted); font-weight: 600; background: #fafbfe; position: sticky; top: 0; }
    td.num { text-align: right; font-variant-numeric: tabular-nums; }
    td.ua { max-width: 340px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
    code { font-size: 12px; }
    .badge { display:inline-block; padding: 1px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; color: #fff; background: var(--c); white-space: nowrap; }
    .pill { font-size: 12px; font-weight: 600; } .pill.ok { color: var(--ok); } .pill.bad { color: var(--bad); } .pill.warn { color: var(--warn); }
    .grid2 { display:grid; grid-template-columns: 1fr; gap: 0 20px; }
    .empty { padding: 24px; text-align: center; color: var(--muted); }
  </style>
</head>
<body>
  <header>
    <h1>BotLens &middot; crawler dashboard</h1>
    <form class="filters" method="get">
      <label>Bot type
        <select name="bot_type">${option('', 'All', filters.botType)}${Object.entries(categories).map(([k, c]) => option(k, c.label, filters.botType)).join('')}</select>
      </label>
      <label>Path
        <select name="path">${option('', 'All', filters.path)}${knownPaths.map((p) => option(p, p, filters.path)).join('')}</select>
      </label>
      <label>Range
        <select name="range">${Object.entries(ranges).map(([k, r]) => option(k, r.label, filters.range)).join('')}</select>
      </label>
      <button type="submit">Apply</button>
      <a href="?" class="muted small">Reset</a>
    </form>
  </header>
  <main>
    <h2>Visits by bot type <span class="muted">(${total} total, ${esc(ranges[filters.range].label.toLowerCase())}, times in UTC)</span></h2>
    <div class="cards">${cards}</div>

    <h2>Visits over time</h2>
    <div class="panel"><div class="chart-wrap"><canvas id="chart" aria-label="Visits over time per bot type"></canvas></div></div>

    <h2>Pages visited per bot type</h2>
    <div class="table-wrap">
      ${pageRows ? `<table><thead><tr><th>Bot type</th><th>Path</th><th>Visits</th><th>Last seen</th></tr></thead><tbody>${pageRows}</tbody></table>` : '<div class="empty">No visits yet - see README for curl commands.</div>'}
    </div>

    <h2>Recent visits <span class="muted">(latest ${recent.length})</span></h2>
    <div class="table-wrap">
      ${recentRows ? `<table><thead><tr><th>Time (UTC)</th><th>Bot</th><th>Path</th><th>Status</th><th>rDNS</th><th>IP</th><th>User agent</th><th>Referrer</th></tr></thead><tbody>${recentRows}</tbody></table>` : '<div class="empty">No visits match these filters.</div>'}
    </div>
  </main>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js"></script>
  <script>
    const chartData = ${jsonForScript(chart)};
    if (window.Chart) {
      new Chart(document.getElementById('chart'), {
        type: 'line',
        data: {
          labels: chartData.labels.map((l) => l.replace('T', ' ')),
          datasets: chartData.datasets.map((d) => ({ ...d, tension: 0.25, pointRadius: 2, borderWidth: 2 })),
        },
        options: {
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
          plugins: { legend: { position: 'bottom' } },
        },
      });
    }
  </script>
</body>
</html>`;
}

/** "2026-11-18T16:45:12.345Z" -> "2026-11-18 16:45:12" */
function fmtTime(iso) {
  return iso ? iso.replace('T', ' ').slice(0, 19) : '';
}

module.exports = { renderDashboard };
