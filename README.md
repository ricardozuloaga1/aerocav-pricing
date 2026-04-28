# Aerocav · Pricing Intel

Internal weekly competitor-pricing dashboard for Aerocav. The scraper (Claude Code +
Chrome MCP) produces a `venezuela-logistics-pricing.xlsx`; this app ingests it, archives
it, and renders the four monitoring screens used by Aerocav leadership every Monday.

```
┌──────────────────┐   xlsx   ┌──────────────────┐
│   Scraper        │ ───────► │  /upload  (UI)   │
│ (Claude Code +   │          │  or              │
│  Chrome MCP)     │ ───JSON─►│  /api/snapshots  │
└──────────────────┘          └────────┬─────────┘
                                       │
                                       ▼
                              ┌──────────────────┐
                              │ Supabase Postgres│
                              │ + Storage (xlsx) │
                              └────────┬─────────┘
                                       │
                                       ▼
                              ┌──────────────────┐
                              │   Dashboard      │
                              │ Overview · Matrix│
                              │ Routes · Carriers│
                              └──────────────────┘
```

## Stack

- **Next.js 15** (App Router, server components reading the latest snapshot directly)
- **Supabase** — Postgres for snapshots + Storage bucket for `.xlsx` audit copies
- **xlsx + zod** — deterministic parser with a typed contract
- **Tailwind v4** — maritime palette from the Paper designs

## First-time setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com).
2. **Run the migration** — open the SQL editor, paste the contents of
   `supabase/migrations/0001_initial.sql`, run it.
3. **Create a Storage bucket** named `uploads` (Storage → New bucket → set as Private).
4. **Copy `.env.example` to `.env.local`** and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from
     Project Settings → API
   - `SUPABASE_SERVICE_ROLE_KEY` from the same page (server-only — never expose
     to the browser)

## Running locally

```bash
npm install
npm run dev
# → http://localhost:3000
```

The dashboard pages will show "no snapshots yet" until you upload the first one.

## Uploading a snapshot

### Option A — Drag and drop in the browser
Visit `/upload` and drop `venezuela-logistics-pricing.xlsx`. Parser runs server-side,
results show inline.

### Option B — Direct from the scraper
Issue an API key (one-time), then have the scraper POST after each weekly run.

**Issue a key** (one-time):

```bash
# Generate a random key
KEY=$(openssl rand -hex 32)
HASH=$(echo -n "$KEY" | shasum -a 256 | awk '{print $1}')
echo "Save this plaintext somewhere safe — it's not retrievable: $KEY"
echo "Run this in the Supabase SQL editor:"
echo "insert into api_keys (key_hash, name) values ('$HASH', 'claude-code-scraper');"
```

**Push from the scraper:**

```bash
export APP_URL=https://aerocav-pricing-intel.vercel.app
export AEROCAV_API_KEY=<paste-plaintext-key>

python scripts/push-snapshot.py /path/to/venezuela-logistics-pricing.xlsx
```

Or, in raw curl:

```bash
curl -X POST "$APP_URL/api/snapshots" \
  -H "Authorization: Bearer $AEROCAV_API_KEY" \
  -H "Content-Type: application/json" \
  -d @snapshot.json
```

## Deploy to Vercel

```bash
npx vercel
```

Set the same env vars as `.env.local` in Vercel → Settings → Environment Variables.
For password-gating the dashboard (no auth in Phase 1), enable Vercel Deployment
Protection → Password.

## Workbook contract

The parser expects these sheets with these column orders:

| Sheet | Columns (in order) |
| --- | --- |
| `Overview` | First 5 rows must contain `Bs <n> / USD` and `Compiled <Month Year>` |
| `Master Comparison` | Carrier, Service, Origin, Destination, Zone/Region, Weight (kg), Price USD, Price Bs, Payment, Delivery, $/kg, Pricing Model, Notes, Source URL |
| `Carrier Map` | Carrier, Site, Tier, Pricing model, Strength, Weak spot, Status |
| `Surcharges & Rules` | Carrier, IVA, FPO, Insurance, Fuel surcharge, COD premium, Domicilio premium, Other |
| `Strategic Insights` | (header row starts with "Opportunity") Opportunity, What's broken, Aerocav play, Priority |

If the scraper drifts and renames a column, the parser fails with a precise
`[<sheet>] <reason>` error message — no silent corruption.

## Phase 2 (not in this build)

- AI validator/anomaly-detector (Haiku call on each ingest — flag week-over-week jumps)
- History view + week-over-week deltas
- Auth on the dashboard (Supabase Auth, multi-user)
- Surcharges & Rules and full Opportunities pages
