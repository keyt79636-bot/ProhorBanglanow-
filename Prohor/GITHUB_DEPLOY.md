# GitHub Deployment Guide — প্রহর (Prohor)

This guide explains how to push your **Prohor** website to GitHub and automatically deploy it live with hourly updates and a custom domain.

Your local repository at `G:\Prohor\Prohor` is configured for:
- **Remote (`origin`)**: `https://github.com/keyt79636-bot/Prohor.git`
- **Default branch**: `main`

---

## Step 1: Push Your Latest Website Files to GitHub

### Option A: Using Git Command Line (PowerShell / Terminal)

If Git is installed on your system:

```powershell
cd G:\Prohor\Prohor
git status
git add .
git commit -m "Update Prohor masthead, headliners, and README"
git push -u origin main
```

> **Note:** If PowerShell says `git is not recognized`, install [Git for Windows](https://git-scm.com/download/win) or use **GitHub Desktop** (Option B).

### Option B: Using GitHub Desktop (No Terminal Required)

1. Download and open **GitHub Desktop**.
2. Click **File → Add Local Repository...** and choose `G:\Prohor\Prohor`.
3. Review the changed files in the left sidebar (`public/index.html`, `public/styles.css`, `README.md`, `GITHUB_DEPLOY.md`, etc.).
4. Enter a commit message (for example: `Deploy Prohor website`) and click **Commit to main**.
5. Click **Push origin** at the top bar to upload everything to `https://github.com/keyt79636-bot/Prohor`.

---

## Step 2: Turn On Automatic Hourly News & Market Updates (GitHub Actions)

This project includes `.github/workflows/hourly-sync.yml`, which runs every hour (`0 * * * *`), executes `npm run build`, and commits fresh `public/data/news-feed.json` and `public/data/news-feed.js` snapshots to `main`.

To allow the workflow to push updates back to your repository:

1. Open your repository on GitHub: `https://github.com/keyt79636-bot/Prohor`.
2. Go to **Settings → Actions → General**.
3. Scroll down to **Workflow permissions**.
4. Select **Read and write permissions**.
5. Click **Save**.
6. Go to the **Actions** tab → select **Hourly Kolkata News & Markets Sync** → click **Run workflow** once to test it immediately.

Because Cloudflare Pages, Vercel, and Netlify rebuild whenever a commit is pushed to `main`, this hourly commit can also keep your deployed static snapshots fresh automatically.

---

## Step 3: Choose a GitHub Deployment Target

Pick **one** of the platforms below and connect it to your `Prohor` GitHub repository:

### Option 1: Cloudflare Pages (Recommended — Free Edge Functions + Unlimited Bandwidth)

1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Go to **Workers & Pages → Create → Pages → Connect to Git**.
3. Authorize GitHub and select **`Prohor`**.
4. Use these build settings:
   - **Production branch**: `main`
   - **Build command**: `npm run build`
   - **Build output directory**: `public`
   - **Root directory**: *(leave empty)*
5. Click **Save and Deploy**.
6. Cloudflare Pages automatically uses `wrangler.toml` and deploys `functions/api/*.js` as live serverless endpoints (`/api/news`, `/api/markets`, `/api/refresh`, `/api/health`, `/api/posts`).
7. **Custom Domain**: Go to **Custom domains → Set up a custom domain** inside your Cloudflare Pages project.

---

### Option 2: Vercel (Zero-Config GitHub Integration)

1. Log in to [Vercel](https://vercel.com/) with GitHub.
2. Click **Add New... → Project** and import **`Prohor`**.
3. Verify the settings (auto-detected from `vercel.json`):
   - **Framework Preset**: `Other`
   - **Build Command**: `npm run build`
   - **Output Directory**: `public`
4. Click **Deploy**.
5. Vercel automatically serves `public/` and routes `/api/*` to `api/*.js`.
6. **Custom Domain**: Open **Project Settings → Domains** and attach your domain.

---

### Option 3: Netlify (GitHub Integration)

1. Log in to [Netlify](https://app.netlify.com/) with GitHub.
2. Click **Add new site → Import an existing project → GitHub** and select **`Prohor`**.
3. `netlify.toml` pre-configures everything:
   - **Base directory**: *(leave empty)*
   - **Build command**: `npm run build`
   - **Publish directory**: `public`
   - **Functions directory**: `netlify/functions`
4. Click **Deploy site**.
5. **Custom Domain**: Go to **Domain management → Add a domain** in Netlify.

---

### Option 4: Firebase Hosting + Cloud Functions (Optional CLI / GitHub Flow)

Firebase requires a Blaze (pay-as-you-go) plan for outbound network calls inside Cloud Functions (`firebase-functions/`):

1. Copy `.firebaserc.example` to `.firebaserc` and replace `<YOUR_FIREBASE_PROJECT_ID>` with your Firebase project ID (do **not** commit secrets if you keep `.firebaserc` local — it is listed in `.gitignore`).
2. Run locally:
   ```powershell
   npm install -g firebase-tools
   firebase login
   npm run functions:install
   firebase deploy
   ```
3. To auto-deploy on every GitHub push, run `firebase init hosting:github` locally to generate a Firebase Hosting GitHub Action workflow.

---

### Option 5: GitHub Pages (Static Hosting Inside GitHub Only)

If you want to host directly on `https://<username>.github.io/<repo>/` without an external host:

1. Because GitHub Pages serves only static files (it does not execute Node.js `/api/*` backend routes), the site loads cleanly from `public/data/headliners.js` + `public/data/news-feed.js`, while `.github/workflows/hourly-sync.yml` updates those files hourly and browser fetches refresh weather/forex/crypto directly.
2. To publish `public/` via GitHub Pages:
   - Create a workflow file `.github/workflows/pages.yml` using `actions/upload-pages-artifact` with `path: "public"` and `actions/deploy-pages`, OR configure your preferred static deploy action targeting `public/`.
   - In GitHub **Settings → Pages**, set **Source** to **GitHub Actions**.

---

## Step 4: Updating Content & Headliners After Launch

- **Hourly news & market prices**: Updated automatically every hour by `.github/workflows/hourly-sync.yml` (and live in real time on Cloudflare/Vercel/Netlify `/api/*` backends).
- **Ordered Headliner Slider (`#lead`)**: Update your source text file and run:
  ```powershell
  node scripts/import-headliners.js "path\to\your-headliners.txt"
  git add public/data/headliners.json public/data/headliners.js
  git commit -m "Update ordered headliners"
  git push
  ```

---

## Troubleshooting

- **GitHub Action fails to push (`Permission denied` / `403`)**: Re-check **Step 2** — **Workflow permissions** must be set to **Read and write permissions**.
- **`npm run build` fails in CI due to external RSS timeout**: `scripts/build-snapshot.js` intentionally catches errors and preserves the existing `public/data/news-feed.json` snapshot so deployments never break.
- **API routes return 404 on static-only hosts**: Make sure your **Output / Publish directory** is set to `public` AND the provider's functions directory (`functions/` for Cloudflare, `api/` for Vercel, `netlify/functions/` for Netlify) is deployed from the repo root.
