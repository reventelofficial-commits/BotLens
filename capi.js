// Meta Conversions API: sends the same events the browser Pixel sends, from the server.
// Each event carries the event ID that public/track.js gave the Pixel event, so Meta
// counts it once even when both arrive.
//
// Only events from real browsers reach here (server.js drops known crawlers first).
// The access token stays on the server: it is never sent to the admin page.

const site = require('./site');

const GRAPH = `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || 'v23.0'}`;

async function send({ event, eventId, url, ip, ua, fbp, fbc, label }) {
  const { pixels, capiToken, capiTest } = site.get().tracking;
  if (!capiToken || !pixels.length) return;

  const body = {
    data: [{
      event_name: event,
      event_time: Math.floor(Date.now() / 1000),
      event_id: eventId,
      action_source: 'website',
      event_source_url: url,
      user_data: {
        client_ip_address: ip,
        client_user_agent: ua,
        ...(fbp && { fbp }),
        ...(fbc && { fbc }),
      },
      ...(label && { custom_data: { content_name: label } }),
    }],
    ...(capiTest && { test_event_code: capiTest }),
  };

  const results = await Promise.all(pixels.map(async (pixel) => {
    try {
      const res = await fetch(`${GRAPH}/${pixel}/events?access_token=${encodeURIComponent(capiToken)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      });
      const json = await res.json().catch(() => ({}));
      return res.ok ? null : `${pixel}: ${json.error?.message || res.status}`;
    } catch (err) {
      return `${pixel}: ${err.message}`;
    }
  }));

  const errors = results.filter(Boolean);
  site.setCapiStatus({ at: new Date().toISOString(), event, ok: !errors.length, error: errors.join('; ').slice(0, 300) });
  if (errors.length) console.error(`${new Date().toISOString()}  capi      ${errors.join('; ')}`);
}

module.exports = { send };
