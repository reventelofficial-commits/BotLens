# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```sh
cp .env.example .env     # set ADMIN_PASSWORD; without it /admin returns 503
npm start                # node server.js on PORT (default 3000)
npm run dev              # node --watch server.js
node test.js             # User-Agent and bot detection cases, PASS/FAIL per case, exit code 1 on failure
```

No dependencies, no build step, no linter. Node >= 20.12 is required for `process.loadEnvFile()`. Real environment variables take priority over `.env`.

Manual checks:

```sh
curl -A "facebookexternalhit/1.1" -I localhost:3000   # X-Visitor-Type: facebook
curl localhost:3000/?as=google                       # force a visitor type without spoofing the UA
```

## Architecture

Zero-dependency Node `http` server for one site owned by one person: a page builder (three page slots, one live at `/`) plus the original Halo Vision product page, with a password-protected back office. There are no user accounts or slugs.

**Data:** `data/site.json` (slots, live slot, shared main button, Pixel IDs) is validated by `clean()` in `site.js`. The Conversions API token is kept apart in `data/secrets.json` (git-ignored, never sent to the browser). `data/content.json` (product page text) goes through `content.js`. `data/stats.json` (git-ignored) holds daily counts from `stats.js`. Starter content per page type, in Thai and English, is in `templates.js`.

**Rendering:** `build.js` renders the live slot once per visitor type into `views/{browser,google,facebook}.html` (atomic tmp + rename), on start and on every save or activation. Slot type `product` renders `views/page.js` from `content.json`; `sale`, `line`, `links` and `html` render `views/builder.js` (themes in `views/themes.js`, styles in `public/builder.css`). `views/tracking.js` is the shared Pixel snippet. **The `views/*.html` files are generated**; hand edits are overwritten.

**Tracking:** `public/track.js` runs on every public page. It fires Pixel `PageView` and each button's event (`data-ev`, `data-label`) with an event ID, and posts the same event to `POST /t`. The server counts visits (once per 30 minutes via the `bl_s` cookie, unique via `bl_v`), counts clicks per label, and forwards the event to the Conversions API (`capi.js`) with the same event ID so Meta de-duplicates. Requests from known bots (`isBot()` in `detect.js`) are counted only as bots and never sent to Meta. Admin previews set `data-preview` and are not tracked.

**Routes (`server.js`):** `/` sends the pre-built file for the detected visitor type (`detect.js`, or `?as=`). `/admin` (SPA in `views/dashboard.html` + `public/dash.js`, Thai/English), `/admin/product` (old product editor, `views/admin.html` + `public/admin.js`), `/admin/preview` and `/api/*` are behind HTTP Basic Auth with timing-safe comparison. State-changing API calls must be `application/json` (uploads `image/*`), which blocks cross-site form posts. Everything else is static from `public/`; uploads go to `public/uploads/` (type checked by magic bytes, 4 MB max).

**Adding a field:** add it to `clean()`/`cleanSlot()`/`cleanSection()` in `site.js` (otherwise it is silently dropped), render it in `views/builder.js`, add an input in `public/dash.js` (and both `I18N` languages), and to `templates.js` if starters should have it. Product page fields still follow the old path: `SCHEMA` in `public/admin.js`, `clean()` in `content.js`, `views/page.js`.

**Escaping:** every interpolated value in `views/*.js` goes through `esc()`; JSON-LD through `jsonForScript()`. Values in `style` attributes or `<script>` are restricted at validation time: colours are hex only, Pixel IDs digits only, links must start with `https://`, `http://`, `tel:`, `mailto:` or `line://`, and image URLs used in CSS are checked again by `cssUrl()`. The `html` page type is raw HTML from the owner and is inserted as-is.

## Constraints

- All three visitor types must receive the same content and button placement. Serving different content to Google or Meta's ad reviewer is cloaking and breaks both platforms' policies. Visitor type may only affect things like the `data-visitor` attribute, never the visible content.
- UA detection can be spoofed. It is fine for choosing what to render, not for security. Verifying a real Googlebot needs reverse DNS followed by a forward lookup.
- Basic Auth sends the password with every request, so the site needs HTTPS when it is public.
