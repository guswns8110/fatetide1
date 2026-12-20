# FateTide (`https://fatetide.fun`)

Global English entertainment, gaming original guides, patch notes, official news wire, redeem codes, OTT/TV episode countdowns, and PC game deals hub.

## Production Deployment (GitHub + Vercel + Cloudflare DNS)
1. Push this repository to GitHub (the single-file `data/droppulse.sqlite` snapshot and `public/images/articles/*` are committed cleanly).
2. Import the GitHub repo in **Vercel**:
   - Framework Preset: `Next.js`
   - Node.js Version: `24.x` (automatically selected via `package.json` `"engines"`)
   - Environment Variable: `SITE_URL=https://fatetide.fun`
3. In **Vercel → Project Settings → Domains**, add `fatetide.fun` and `www.fatetide.fun`.
4. In **Cloudflare DNS** for `fatetide.fun`, add the `A` / `CNAME` records Vercel displays (turn Proxy off initially as gray cloud while SSL provisions, or use Full Strict).

## Daily Auto-Publishing (Zero Extra API Cost)
1. `npm.cmd run pipeline:export-pending -- --limit=2`
2. Generate bespoke 16:9 artwork into `public/images/articles/` and write fact-verified long-form JSON to `data/agent-briefs.json`.
3. `npm.cmd run pipeline:import-briefs` (automatically runs `db:checkpoint` to flush SQLite WAL into `data/droppulse.sqlite`).
4. `git add data/droppulse.sqlite public/images/articles && git commit -m "chore: daily FateTide publish" && git push` → Vercel automatically rebuilds and updates `https://fatetide.fun`.
