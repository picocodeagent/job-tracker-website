# Job Application Tracker

A private dashboard that auto-syncs Akanksha's job applications from Gmail.

- **Dashboard** — static HTML / CSS / JS (no build step). `index.html`, `styles.css`, `app.js`, `data.js`.
- **Auto-refresh** — `.github/workflows/refresh-gmail.yml` runs daily, regenerates `data.js`, pushes back to `main`.
- **Hosting** — Cloudflare Pages serves the static site; Cloudflare Access gates it to two Gmail addresses.

---

## Local preview

```bash
python3 -m http.server 4494
# open http://localhost:4494
```

---

## One-time setup

### 1. Gmail OAuth (so the GitHub Action can read Akanksha's inbox)

1. Go to [Google Cloud Console](https://console.cloud.google.com), create a project (e.g. `job-tracker`).
2. **APIs & Services → Library** → enable **Gmail API**.
3. **OAuth consent screen** → External → app name `Job Tracker`, support email = Akanksha's Gmail, add scope `gmail.readonly`. Under **Test users**, add Akanksha's Gmail.
4. **Credentials → Create OAuth client ID → Desktop app**. Save the Client ID and Client Secret.
5. From this repo, run the bootstrap script locally:

   ```bash
   cd scripts
   npm install
   GMAIL_CLIENT_ID=...  GMAIL_CLIENT_SECRET=...  node oauth-bootstrap.js
   ```

   Sign in as **akanksha.singh4446@gmail.com**, paste the code, and copy the printed refresh token.

6. In the GitHub repo: **Settings → Secrets and variables → Actions** → add three repository secrets:
   - `GMAIL_CLIENT_ID`
   - `GMAIL_CLIENT_SECRET`
   - `GMAIL_REFRESH_TOKEN`

7. Trigger the workflow manually once: **Actions → Refresh Gmail data → Run workflow**. Confirm it pushes a fresh `data.js`.

### 2. Cloudflare Pages + Access (host + gate)

1. [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Connect to Git**. Pick this repo, branch `main`.
   - **Framework preset**: None.
   - **Build command**: *(leave empty)*.
   - **Build output directory**: `/`.
2. Deploy. You'll get a URL like `job-tracker-website.pages.dev`.
3. **Zero Trust → Access → Applications → Add an application → Self-hosted**.
   - Application domain: `job-tracker-website.pages.dev` (or your custom domain).
   - **Add policy**: Action `Allow`, Include = **Emails** → list:
     - `akanksha.singh4446@gmail.com`
     - `saurabh.verma.tronix08@gmail.com`
   - Identity provider: **Google** (free, built-in — no extra setup needed for Gmail addresses).
4. Save. Visiting the site now requires a Google sign-in matching one of the two addresses.

> Cloudflare Access is free for up to 50 users. It works identically on mobile and desktop browsers — sign in once per device per cookie window.

### 3. Custom domain (optional)

In Cloudflare Pages → **Custom domains** → add e.g. `jobs.example.com`. Update the Access application domain to match.

---

## How the auto-refresh works

`.github/workflows/refresh-gmail.yml` runs daily at 07:00 UTC (and on-demand via the Actions tab):

1. Checks out the repo.
2. Runs `scripts/fetch-gmail.js`, which uses the stored refresh token to fetch:
   - Akanksha's outgoing **self-notes** (the structured `Self-note: Applied - ...` emails she writes herself).
   - ATS confirmations from Greenhouse / Workday / Ashby / SmartRecruiters / LinkedIn / etc.
   - Rejection emails — matched back to existing applications and the status flipped to `rejected`.
3. Writes the merged result to `data.js`.
4. If `data.js` changed, commits and pushes — which triggers a new Cloudflare Pages deploy automatically.

To run the fetcher locally for testing:

```bash
cd scripts
npm install
GMAIL_CLIENT_ID=... GMAIL_CLIENT_SECRET=... GMAIL_REFRESH_TOKEN=... node fetch-gmail.js
```

---

## File map

| File | Purpose |
| --- | --- |
| `index.html` | Single-page dashboard markup |
| `styles.css` | Theme variables (dark + light), layout, animations |
| `app.js` | Stats, charts (Chart.js via CDN), filters, drawer, theme toggle |
| `data.js` | The applications array — overwritten by the GitHub Action |
| `scripts/fetch-gmail.js` | Daily Gmail → `data.js` job |
| `scripts/oauth-bootstrap.js` | One-time refresh-token minter (local use only) |
| `scripts/package.json` | `googleapis` dep for the fetcher |
| `.github/workflows/refresh-gmail.yml` | Daily cron + commit |
