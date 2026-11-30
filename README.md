# BotLens

Product page (Halo Vision mock-up) with an admin back office. Each visitor type
is served its own HTML file:

| Visitor | Detected by User-Agent | File served |
|---|---|---|
| Facebook crawler | `facebookexternalhit`, `Facebot`, `meta-externalagent` | `views/facebook.html` |
| Google crawler | `Googlebot`, `Google-InspectionTool`, `AdsBot-Google`, ... | `views/google.html` |
| Everyone else | — | `views/browser.html` |

- `detect.js` matches the User-Agent; `server.js` reads and sends the matching file.
- The three `.html` files are **generated** by `build.js` from `data/content.json`
  (edited in `/admin`) using one shared layout, `views/page.js`. They are rebuilt
  when the server starts and on every admin save, so hand edits get overwritten.
- Keeping one layout means everyone gets the same content and button placement,
  which avoids cloaking problems with Google search and Meta ad review.

## Run

```sh
cp .env.example .env   # then set ADMIN_PASSWORD in .env
npm start
```

Settings are read from `.env` (not committed). Variables set in the real
environment, e.g. on a hosting provider, take priority over `.env`.

- Site: http://localhost:3000
- Admin (back office): http://localhost:3000/admin (product page editor: /admin/product) — user `admin`, password = `ADMIN_PASSWORD`

Without `ADMIN_PASSWORD` the site still runs, but `/admin` is turned off.
Change the username with `ADMIN_USER=...` in `.env`.

## Page builder

`/admin` (Thai / English) works like a single-site link-in-bio / sale page tool:

- **3 page slots**, one live at `/`. Each slot is a sale page (sections: logo, button pair,
  headline, text, image/GIF button, button, slider, grid/carousel, numbers, reviews, main button),
  a LINE page, a link hub, custom HTML (`{{button}}` inserts the main button) or the Halo Vision
  product page. "Make live" switches what `/` serves.
- **Editor** with a live phone preview, 12 themes, own colours/background image, share title,
  description and image, image upload (PNG/JPG/WebP/GIF, 4 MB).
- **Main button** shared by all pages.
- **Meta Pixel** (up to 10 IDs) and **Conversions API** with shared event IDs, so Meta counts each
  event once. Every button picks its own event.
- **Stats**: visits (once per 30 min per browser), unique visitors, visits from Facebook,
  clicks per button, 7/30-day totals, and how many bots were kept out. Bots never reach the stats
  or Meta.

Data lives in `data/site.json`. The CAPI token is in `data/secrets.json` and stats in
`data/stats.json`; both are git-ignored.

## Product page admin

Edit every text on the page (headline, features, demo, specs, price, colours,
FAQ, Facebook preview), add/remove/reorder items, and click **Save** (or Cmd+S).
Changes go live immediately. The right side previews the page.

Login uses HTTP Basic Auth, which sends the password with every request, so put
the site behind HTTPS before using it on the internet.

## Test

```sh
curl -A "facebookexternalhit/1.1" localhost:3000
curl -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" localhost:3000
curl localhost:3000
```

All three return the same HTML. The `X-Visitor-Type` header (and the server log)
shows who was detected.

## Notes

- Don't reintroduce different content per visitor type. Showing Google or Meta's
  ad reviewer something different from users is cloaking and breaks both
  Google's spam policies and Meta's advertising standards.
- User-Agents can be faked. To confirm a real Googlebot, do a reverse DNS lookup
  on the IP (must end in `googlebot.com` / `google.com`), then a forward lookup.
- Set the real website URL and Facebook image in `/admin`.
