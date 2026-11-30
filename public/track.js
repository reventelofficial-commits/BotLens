// Runs on every public page (all page types).
// - Fires the Pixel PageView and each button's event with an event ID, and sends the same
//   event to /t so the server can count it and forward it to the Conversions API.
//   Meta uses the shared event ID to count the Pixel and server copies once.
// - Small page behaviour: random reviews, auto-scrolling sliders.
// In the admin preview (data-preview) nothing is tracked.
(() => {
  const preview = document.body.dataset.preview === '1';

  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

  function track(event, label) {
    if (preview) return;
    const eventID = newId();
    if (window.fbq) window.fbq('track', event, label ? { content_name: label } : {}, { eventID });
    const payload = JSON.stringify({ event, label, eventId: eventID, url: location.href, ref: document.referrer });
    // sendBeacon survives the page navigating away when a button is tapped.
    if (!(navigator.sendBeacon && navigator.sendBeacon('/t', payload))) {
      fetch('/t', { method: 'POST', body: payload, keepalive: true, credentials: 'same-origin' }).catch(() => {});
    }
  }

  track('PageView');

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-ev]');
    if (el) track(el.dataset.ev, el.dataset.label);
  });

  // Reviews: show a random N per visit (data-show="0" shows all).
  document.querySelectorAll('.reviews[data-show]').forEach((box) => {
    const n = Number(box.dataset.show);
    const items = [...box.querySelectorAll('.review')];
    if (!n || n >= items.length) return;
    const keep = new Set(items.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, n));
    items.forEach((el, i) => { el.hidden = !keep.has(i); });
  });

  // Sliders: move to the next image every 3.5 s unless the visitor prefers less motion.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('[data-slider]').forEach((el) => {
      if (el.children.length < 2) return;
      setInterval(() => {
        const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
        el.scrollTo({ left: atEnd ? 0 : el.scrollLeft + el.clientWidth, behavior: 'smooth' });
      }, 3500);
    });
  }
})();
