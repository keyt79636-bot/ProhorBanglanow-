# প্রহর (Prohor) — সাংবাদিকতা · সত্যের পথে সময়ের সাথে

Live hourly-updating **Kolkata & Bengali News Portal** paired with a real-time **Financial & Markets Desk** featuring **Equifax (`EFX`)**, **Stock Liquidation Pressure**, **Gold / Silver / Crude Oil**, **Currency Exchange Rates**, and **Crypto Exchange Levels**.

Pre-configured for **GitHub** + **Cloudflare Pages**, **Vercel**, **Netlify**, **Firebase Hosting + Cloud Functions**, and **Node.js**.

---

## Key Features

- **Ordered Headliner Slider (`#lead`)**: Animated top showcase presenting curated reports sequentially (`public/data/headliners.json` & `public/data/headliners.js`) with auto-advance and manual navigation.
- **Hourly Live News Sync**: Aggregates Kolkata and multi-category Bengali news feeds hourly (`server.js`, `/api/news`, `/api/refresh`, and `.github/workflows/hourly-sync.yml`).
- **Live Markets & Equifax Desk**:
  - **Equifax (`EFX`)** price, change, day range, support/resistance, and liquidation zone.
  - **Stock Liquidation Pressure** across indices and major tickers.
  - **Bullion & Energy**: 24K/22K Gold (10g + spot USD/oz), Silver (1kg + spot USD/oz), and WTI Crude Oil.
  - **Forex & Crypto Exchange Levels**: USD/EUR/GBP/AED/JPY to INR rates and crypto support/resistance/liquidation levels.
- **Reader Customization**: Vintage Matte + multiple editorial themes, font scaling, breaking ticker, saved articles (`সংরক্ষিত`), and community post submission.

---

## Repository Structure

```text
Prohor/
├── public/                     # Static frontend deployed to CDN / Pages
│   ├── index.html              # Main portal layout
│   ├── styles.css              # Editorial theme styles & animations
│   ├── app.js                  # Frontend logic, hourly refresh, markets & slider
│   ├── _headers                # Static cache-control headers (Cloudflare / Netlify)
│   └── data/
│       ├── headliners.json     # Ordered curated headliner stories
│       ├── headliners.js       # Browser global fallback (__PROHOR_HEADLINERS__)
│       ├── news-feed.json      # Hourly news + live markets JSON snapshot
│       └── news-feed.js        # Browser global fallback (__PROHOR_LIVE_DATA__)
├── api/                        # Vercel Serverless Functions (/api/*)
├── functions/                  # Cloudflare Pages Functions (/api/*) + _lib/aggregator.js
├── netlify/functions/          # Netlify Functions (/.netlify/functions/* -> /api/*)
├── firebase-functions/         # Firebase Cloud Functions (Gen 2) + hourlySync cron
├── lib/aggregator.js           # Shared Node.js news & markets aggregator
├── scripts/
│   ├── build-snapshot.js       # Generates public/data/news-feed.json & .js
│   ├── import-headliners.js    # Imports ordered headliners into public/data/headliners.*
│   └── update-news.ps1         # Windows PowerShell helper script
├── .github/workflows/
│   └── hourly-sync.yml         # GitHub Action: refreshes & commits snapshots every hour
├── server.js                   # Local / standalone Node.js HTTP server (port 8090)
├── package.json                # Scripts: start, build, sync, deploy:*
├── wrangler.toml               # Cloudflare Pages configuration
├── vercel.json                 # Vercel rewrites & headers
├── netlify.toml                # Netlify build, redirects & headers
├── firebase.json               # Firebase Hosting + Functions config
├── firestore.rules             # Firestore security rules
├── README.md                   # Project overview & quick start
└── GITHUB_DEPLOY.md            # Step-by-step GitHub deployment guide
```

---

## Quick Start (Local Development)

Requires **Node.js 18+** (`node -v`).

```bash
# 1. Start the local Node.js server (runs on http://localhost:8090)
npm start

# 2. Manually rebuild the news & live markets snapshot into public/data/
npm run build
```

On Windows, you can also double-click `Start-Prohor.bat` or run `start-prohor.ps1`.

---

## Deploying via GitHub

See **[GITHUB_DEPLOY.md](./GITHUB_DEPLOY.md)** for complete step-by-step instructions. Quick summary:

1. **Push your code to GitHub** (`https://github.com/keyt79636-bot/Prohor.git` on branch `main`):
   ```bash
   git add .
   git commit -m "Update Prohor website"
   git push -u origin main
   ```
2. **Enable Hourly GitHub Actions**:
   - Open your GitHub repository → **Settings → Actions → General → Workflow permissions**.
   - Select **Read and write permissions** and save so `.github/workflows/hourly-sync.yml` can commit hourly snapshots automatically (`cron: "0 * * * *"`).
3. **Connect GitHub to a Hosting Provider** (recommended for full `/api/*` backend + custom domains):
   - **Cloudflare Pages**: Connect GitHub → Build command: `npm run build` → Output directory: `public` (uses `functions/api/*.js` automatically).
   - **Vercel**: Import GitHub repo → `vercel.json` configures `public` + `api/*.js` automatically.
   - **Netlify**: Import GitHub repo → `netlify.toml` configures `public` + `netlify/functions/` automatically.
   - **Firebase**: Copy `.firebaserc.example` to `.firebaserc`, set your project ID, run `npm run functions:install`, then `firebase deploy` (or deploy via GitHub Actions).
   - **GitHub Pages (Static Only)**: Publish the `public/` folder using GitHub Actions (static snapshots + browser-side weather/forex/crypto refresh; serverless `/api/*` endpoints require Cloudflare, Vercel, Netlify, or Firebase).

---

## Available `npm` Scripts

| Command | Purpose |
| :--- | :--- |
| `npm start` | Runs standalone Node.js server (`server.js`) at `http://localhost:8090` |
| `npm run build` | Refreshes `public/data/news-feed.json` and `public/data/news-feed.js` |
| `npm run sync` | Alias for `npm run build` |
| `npm run functions:install` | Installs dependencies in `firebase-functions/` |
| `npm run deploy:cloudflare` | Builds snapshot and deploys `public/` to Cloudflare Pages via Wrangler |
| `npm run deploy:netlify` | Builds snapshot and deploys to Netlify production |
| `npm run deploy:vercel` | Deploys to Vercel production |
| `npm run deploy:firebase` | Installs Firebase Functions dependencies and runs `firebase deploy` |

## License

MIT
