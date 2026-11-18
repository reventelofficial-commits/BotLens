# BotLens

A small prototype that shows how to **detect and log crawlers** (Facebook, Googlebot, Google AdsBot, Bingbot and others) on a landing page **while serving every visitor the same content**.

- `/landing` is a product landing page with Open Graph, Twitter Card and JSON-LD `Product` markup.
- Middleware reads each request's User-Agent, labels the visitor, and can check Google and Bing claims with reverse DNS.
- Every request is written to a local SQLite database.
- `/admin/bots` is a password-protected dashboard with filters, per-bot summaries, pages visited by each bot, and a chart of visits over time.

> **Detection is for analytics only.** The landing page template never receives the bot classification, so it cannot serve crawlers something different. Showing bots different content than users ("cloaking") breaks Google and Facebook policies.

## Quick start

Requires **Node.js 22.13 or newer**. The app uses the built-in `node:sqlite` module, so nothing native needs to compile.

```bash
cp .env.example .env      # then set ADMIN_PASSWORD
npm install
npm start
```

- Landing page: http://localhost:3000/landing
- Dashboard: http://localhost:3000/admin/bots (any username, password from `ADMIN_PASSWORD`)

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the server and restarts it when files change (`node --watch`) |
| `npm test` | Runs unit tests for the User-Agent classifier |
| `npm run generate:image` | Recreates the placeholder `public/images/product.png` |

## Configuration (`.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `PUBLIC_BASE_URL` | `http://localhost:3000` | Absolute base URL for `og:url`, `og:image` and canonical. **Set this to the public URL when you deploy.** |
| `ADMIN_PASSWORD` | *(empty)* | Dashboard password. If it is empty, the dashboard is turned off. |
| `VERIFY_BOTS` | `true` | Runs reverse-DNS checks on Googlebot, AdsBot and Bingbot claims |
| `TRUST_PROXY` | `false` | Set to `true` behind a proxy or CDN so the real client IP is read from `X-Forwarded-For` |
| `EXPOSE_BOT_HEADER` | `true` | Adds an `X-Bot-Classification` response header for debugging. This changes headers only, never the body. |
| `DATABASE_PATH` | `./data/botlens.sqlite` | Location of the SQLite file |

## How it works

```
request
  │
  ├─ botDetection    src/middleware/botDetection.js   UA → req.bot = { type, name, ... }
  ├─ requestLogger   src/middleware/requestLogger.js  on 'finish': rDNS check (optional) → INSERT
  │
  ├─ GET /landing    src/routes/landing.js            same HTML for everyone
  ├─ /images/*       public/                          static files (also logged: shows og:image fetches)
  └─ /admin/bots     src/routes/admin.js              Basic Auth → dashboard
```

| File | Role |
| --- | --- |
| `config/bot-signatures.js` | **List of bot signatures.** Edit this file to add or change bots. |
| `src/lib/classify.js` | Pure function that turns a User-Agent string into a classification |
| `src/lib/verifyBot.js` | Reverse-DNS verification, with caching |
| `src/db.js` | SQLite schema and queries |
| `src/views/*.js` | HTML templates written as plain template literals (no template engine) |

### Classification

Signatures are checked **in order** and the first match wins:

| `bot_type` | Matches |
| --- | --- |
| `facebook` | `facebookexternalhit`, `Facebot` |
| `google_adsbot` | `AdsBot-Google-Mobile`, `AdsBot-Google` (checked before Googlebot) |
| `googlebot` | `Googlebot` (desktop and smartphone), `Googlebot-Image`, `-Video`, `-News`, `Google-InspectionTool` (Rich Results Test / URL Inspection), `GoogleOther` |
| `bingbot` | `bingbot` |
| `other_bot` | Twitterbot, LinkedInBot, Slackbot, GPTBot, ClaudeBot, curl and others, plus any UA containing words like `bot`, `crawl` or `spider`, and empty UAs |
| `human` | Everything else |

### Fake bot verification

Anyone can send `User-Agent: Googlebot`. With `VERIFY_BOTS=true`, the logger follows [Google's verification steps](https://developers.google.com/search/docs/crawling-indexing/verifying-googlebot):

1. Reverse DNS on the IP, for example `66.249.66.1` → `crawl-66-249-66-1.googlebot.com`.
2. Check that the hostname ends in `googlebot.com`, `google.com` or `googleusercontent.com`. Bingbot uses `search.msn.com`.
3. Forward DNS on that hostname and check that it resolves back to the same IP.

The result is stored in the `verification` column as `verified`, `fake` or `error`, and shown in the dashboard's **rDNS** column. The check runs **after** the response has been sent, so it never slows the page down. Results are cached for 6 hours for each IP.

> Requests from your own machine will always show as **fake**, because `127.0.0.1` has no Google PTR record. That is the expected result and shows the check working.

Facebook does not publish reverse-DNS hostnames. To verify Facebook, check the IP against Meta's ranges (ASN AS32934). This prototype does not do that.

### What gets logged

Each row in the `visits` table holds: `ts` (UTC ISO timestamp), `path`, `query`, `bot_type`, `bot_name`, `user_agent`, `ip`, `referrer`, `status`, `verification` and `verified_host`. Requests to `/admin/*` are not logged.

To query it directly:

```bash
sqlite3 data/botlens.sqlite "SELECT bot_type, COUNT(*) FROM visits GROUP BY bot_type;"
```

## Testing locally with curl

Start the server, then run any of the commands below. Each one fakes a crawler's User-Agent. Use `-i` to see the `X-Bot-Classification` header.

```bash
BASE=http://localhost:3000

# Facebook link-preview crawler
curl -i -A "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)" "$BASE/landing"
curl -i -A "Facebot" "$BASE/landing"

# Facebook also fetches the og:image; this request is logged too
curl -s -o /dev/null -A "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)" "$BASE/images/product.png"

# Googlebot (desktop)
curl -i -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" "$BASE/landing"

# Googlebot (smartphone)
curl -i -A "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" "$BASE/landing"

# Google AdsBot (desktop)
curl -i -A "AdsBot-Google (+http://www.google.com/adsbot.html)" "$BASE/landing?gclid=test123"

# Google AdsBot (mobile)
curl -i -A "Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1 (compatible; AdsBot-Google-Mobile; +http://www.google.com/mobile/adsbot.html)" "$BASE/landing"

# Bingbot
curl -i -A "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)" "$BASE/landing"

# Other known bots
curl -i -A "Twitterbot/1.0" "$BASE/landing"
curl -i -A "LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)" "$BASE/landing"

# Unknown crawler (caught by the generic pattern)
curl -i -A "Mozilla/5.0 (compatible; SomeNewCrawler/1.0; +https://example.com/crawler)" "$BASE/landing"

# Human browser, with a referrer and UTM parameters
curl -i -A "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" \
     -e "https://www.facebook.com/" "$BASE/landing?utm_source=facebook&utm_medium=social"

# A 404, so you can see the status code in the log
curl -i -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" "$BASE/does-not-exist"
```

**Prove the content is identical.** Every line below should print the same hash:

```bash
for ua in "facebookexternalhit/1.1" "Googlebot/2.1" "AdsBot-Google" "bingbot/2.0" \
          "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"; do
  curl -s -A "$ua" "$BASE/landing" | shasum
done
```

Then open http://localhost:3000/admin/bots to see the logged visits. From the command line:

```bash
curl -u admin:YOUR_PASSWORD "$BASE/admin/bots?bot_type=googlebot&path=/landing&range=24h"
```

## Checking the meta tags on a deployed version

These tools fetch your page from the public internet, so they need a deployed URL (or a tunnel such as `ngrok http 3000`) and the matching `PUBLIC_BASE_URL`. Each fetch will also appear in your dashboard as a real, `verified` crawler visit.

- **Facebook Sharing Debugger:** https://developers.facebook.com/tools/debug/
  Shows the `og:*` tags Facebook read and the preview card. Click **Scrape Again** to refresh Facebook's cache.
- **Google Rich Results Test:** https://search.google.com/test/rich-results
  Checks the JSON-LD `Product` markup.
- Schema Markup Validator (general schema.org check): https://validator.schema.org/
- LinkedIn Post Inspector: https://www.linkedin.com/post-inspector/

## Prototype limitations

- The dashboard uses HTTP Basic Auth with a single password. Use it only over HTTPS, and replace it with real authentication before production.
- SQLite with one write per request works well up to moderate traffic. At higher volume, batch the writes or send logs to an analytics pipeline.
- User-Agent matching is easy to spoof. Treat reverse-DNS `verified` as the trustworthy signal for Google and Bing.
- The product image is a generated placeholder. Replace `public/images/product.png` with a real 1200×630 image.
