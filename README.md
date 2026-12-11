# Tarry: a RetainCue clone (reason-based cancel flows)

**Tarry** asks why a customer is cancelling, offers the discount, free billing cycle, pause or support handoff that fits the answer, and records whether billing actually applied it. It is an **educational clone** of [RetainCue](https://www.retaincue.com), which I found on [TrustMRR](https://trustmrr.com/startup/retaincue) (listed from [trustmrr.com](https://trustmrr.com/)).

![Tarry landing page](docs/screenshots/landing.png)

## Live demo
**https://retaincue-clone.vercel.app** (to be imported on Vercel; see [Deploy on Vercel](#deploy-on-vercel))

- `/` : landing page with an interactive hero (offer chips chase your cursor, drag the cancel button into the exit, scroll to close the door)
- `/c/plotline-analytics` : the hosted cancel page; pick a demo customer, give a reason, accept or decline the offer
- `/app` : dashboard with save rate, MRR kept, reasons, a 30-day chart and every session's timeline
- `/app/rules` and `/app/setup` : edit reason → offer rules, switch sandbox / feedback-only mode, set the cooldown, reset the demo

## What the original does
RetainCue is a retention flow for Stripe SaaS: you swap the URL your cancel button points at for a hosted RetainCue page. The page asks for a reason, shows the offer you configured for that reason, applies accepted offers to the real Stripe subscription and stores each outcome (displayed, accepted, processing, applied, failed) separately. Without a Stripe connection it falls back to collecting feedback.

## Educational clone disclaimer
Tarry is my own code, copy, name and design, built for a portfolio. No RetainCue logos, images, text or trademarks are used and it is not affiliated with RetainCue or Stripe. Billing is a **sandbox simulation** that edits subscriptions in SQLite; the demo company "Plotline Analytics", its customers and its 30-day history are **SYNTHETIC**. Prices on the landing page are illustrative.

## Features
- **Hosted cancel page** in 3 steps: confirm → reason (7 structured reasons + their own words) → matching offer with exact next-invoice math, or the feedback path
- **Reason → offer rules**: percentage discount (5-90% for 1-12 cycles), free billing cycles, payment pause (7-180 days), support handoff or none; validated on the server
- **Confirmed outcomes**: each session moves through `started → displayed → accepted → processing → applied | failed`, or `cancelled` / `feedback_only`, with a timestamped event timeline
- **Real subscription changes in the sandbox**: discounts, free cycles and pauses update the customer row; past-due subscriptions and paused yearly plans are rejected by the billing sandbox and recorded as **failed**, never as saves
- **Eligibility**: a cooldown (90 days by default) stops customers from farming offers; feedback-only mode when billing is "disconnected"
- **Dashboard**: save rate, MRR kept, sessions with notes, failed-at-billing count, stacked 30-day pill chart, reasons vs saves, filterable sessions table with timeline drawer
- **Setup**: one-link-swap snippet, mode toggle, cooldown, reset demo data

![Hero interaction](docs/screenshots/hero-interaction.png)
![Hosted cancel page offer](docs/screenshots/cancel-page-offer.png)
![Offer applied with timeline](docs/screenshots/cancel-page-applied.png)
![Dashboard](docs/screenshots/dashboard.png)
![Offer rules](docs/screenshots/offer-rules.png)

<img src="docs/screenshots/mobile.png" alt="Tarry on mobile" width="300">

## Tech stack
React 18 · TypeScript · Vite · React Router · Motion (framer-motion) · Lenis · Node.js 24 · Express · Zod · SQLite (`node:sqlite`, in `/tmp`) · Vitest + Supertest · Vercel

**Design:** Payaswini's design guide: candy colour blocks on cream, big rounded cards and pills, a timq.xyz-style interactive HUD hero with a "Scroll to continue" cue and appear-on-scroll fade/rise/blur, Lenis smooth scroll, and Refero "Friendly startup" + "SaaS landing" style families (clip-path wipes, View Transitions between reasons and steps, hover morphs, marquee, frosted nav that shrinks on scroll). Text effect, tilt card and magnetic buttons follow [motion-primitives.com](https://motion-primitives.com/) patterns (MIT) with my own implementation; the pill nav and segmented reason picker are restyled after patterns seen on [21st.dev](https://21st.dev/); no component code was copied.

## API
| Method | Route | What it does |
|---|---|---|
| GET | `/api/health` | Health check (JSON) |
| GET | `/api/projects/:slug` | Public project config and reasons |
| GET | `/api/projects/:slug/customers` | Demo customers and their subscription state |
| POST | `/api/c/:slug/sessions` | Start a cancel session `{ customerId }` (eligibility check) |
| POST | `/api/sessions/:id/reason` | `{ reason, detail }` → matching offer + price math, or feedback path |
| POST | `/api/sessions/:id/accept` | Apply the offer through the billing sandbox → `applied` or `failed` |
| POST | `/api/sessions/:id/decline` | Continue cancelling (cancel at period end) |
| GET | `/api/sessions/:id` | Session with event timeline |
| GET | `/api/projects/:slug/dashboard` | Totals, reasons, 30-day series, sessions |
| GET/PUT | `/api/projects/:slug/rules` | Read / update reason → offer rules |
| PATCH | `/api/projects/:slug/settings` | `{ mode, cooldownDays }` |
| POST | `/api/demo/reset` | Restore the seeded demo |

## How to run
```bash
npm install
npm run dev        # API on :4310 (PORT) and web on :5310 (WEB_PORT), Vite proxies /api
npm test           # Vitest + Supertest API tests
npm run build      # builds the client only (client/dist)
```
No environment variables are required. Optional: `SQLITE_FILE` (default `/tmp/tarry.db`).

## Deploy on Vercel
Classic layout, no "services" mode: `client/` (Vite) and `server/` (Express) are npm workspaces; `server/src/app.ts` default-exports the Express app with full `/api/...` paths and the root `api/index.ts` re-exports it as one serverless function. Root `vercel.json` sets `framework: null`, `npm install`, `npm run build`, `outputDirectory: client/dist`, rewrites `/api/(.*)` → `/api` and everything else (except real files such as `robots.txt`, `sitemap.xml`, `og-image.png`, icons and `/assets/`) → `/index.html`.

Import settings: project name `retaincue-clone`, Framework Preset **Other** (vercel.json overrides it), Root Directory **empty (./)**, no build/output/install overrides, **no environment variables**.

## Credits
- Original product: [RetainCue](https://www.retaincue.com), listed on [TrustMRR](https://trustmrr.com/startup/retaincue)
- Smooth scroll: [Lenis](https://lenis.dev/) (MIT) · Animation: [Motion](https://motion.dev/) (MIT)
- Fonts: Space Grotesk, Instrument Serif, JetBrains Mono (Google Fonts, OFL)

---
Built by [Payaswini N](https://payaswini-portfolio-seven.vercel.app/) · [GitHub](https://github.com/payaswini126)
