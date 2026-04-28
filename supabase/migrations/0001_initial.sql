-- Aerocav Pricing Intel — initial schema
-- Each upload is one immutable snapshot. Dashboard reads the latest snapshot
-- by default; history view (Phase 2) can walk previous snapshots for deltas.

create extension if not exists "pgcrypto";

-- ─────────────────────────────────────────────────────────────────────────────
-- snapshots: one row per weekly scrape
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists snapshots (
  id uuid primary key default gen_random_uuid(),
  scraped_at timestamptz not null,
  uploaded_at timestamptz not null default now(),
  bcv_rate_bs_per_usd numeric not null,
  source text not null check (source in ('upload', 'api')),
  xlsx_path text,
  notes text
);

create index if not exists snapshots_scraped_at_idx on snapshots(scraped_at desc);

-- ─────────────────────────────────────────────────────────────────────────────
-- price_points: the Master Comparison rows (heart of the dashboard)
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists price_points (
  id bigserial primary key,
  snapshot_id uuid not null references snapshots(id) on delete cascade,
  carrier text not null,
  service text,
  origin text,
  destination text,
  zone text,
  weight_kg numeric,
  weight_label text,
  price_usd numeric,
  price_bs numeric,
  payment text,
  delivery text,
  usd_per_kg numeric,
  pricing_model text,
  notes text,
  source_url text
);

create index if not exists price_points_snapshot_idx on price_points(snapshot_id);
create index if not exists price_points_carrier_idx on price_points(snapshot_id, carrier);

-- ─────────────────────────────────────────────────────────────────────────────
-- carriers: from Carrier Map sheet
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists carriers (
  id bigserial primary key,
  snapshot_id uuid not null references snapshots(id) on delete cascade,
  name text not null,
  site text,
  tier text,
  pricing_model text,
  strength text,
  weak_spot text,
  status text
);

create index if not exists carriers_snapshot_idx on carriers(snapshot_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- surcharges: from Surcharges & Rules sheet
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists surcharges (
  id bigserial primary key,
  snapshot_id uuid not null references snapshots(id) on delete cascade,
  carrier text not null,
  iva text,
  fpo text,
  insurance text,
  fuel_surcharge text,
  cod_premium text,
  domicilio_premium text,
  other text
);

create index if not exists surcharges_snapshot_idx on surcharges(snapshot_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- opportunities: from Strategic Insights sheet
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists opportunities (
  id bigserial primary key,
  snapshot_id uuid not null references snapshots(id) on delete cascade,
  opportunity text not null,
  market_problem text,
  aerocav_play text,
  priority text
);

create index if not exists opportunities_snapshot_idx on opportunities(snapshot_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- api_keys: for direct ingest from Claude Code scraper
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists api_keys (
  id uuid primary key default gen_random_uuid(),
  key_hash text not null unique,
  name text not null,
  created_at timestamptz default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

-- ─────────────────────────────────────────────────────────────────────────────
-- view: latest_snapshot — convenience for the dashboard
-- ─────────────────────────────────────────────────────────────────────────────
create or replace view latest_snapshot as
  select * from snapshots order by scraped_at desc limit 1;
