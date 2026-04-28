import * as XLSX from "xlsx";
import {
  SnapshotPayloadSchema,
  type Carrier,
  type Opportunity,
  type PricePoint,
  type SnapshotPayload,
  type Surcharge,
} from "./schema";

// ─────────────────────────────────────────────────────────────────────────────
// Excel parser for the venezuela-logistics-pricing.xlsx workbook shape.
// Contract enforced by zod; on drift, throws ParserError with sheet+row context.
// ─────────────────────────────────────────────────────────────────────────────

export class ParserError extends Error {
  constructor(public sheet: string, public detail: string) {
    super(`[${sheet}] ${detail}`);
    this.name = "ParserError";
  }
}

function getSheet(wb: XLSX.WorkBook, name: string): unknown[][] {
  const ws = wb.Sheets[name];
  if (!ws) {
    throw new ParserError(name, `sheet missing — expected one named "${name}"`);
  }
  return XLSX.utils.sheet_to_json(ws, { header: 1, defval: null }) as unknown[][];
}

function asString(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s.length === 0 ? null : s;
}

function asNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

// ─── Master Comparison ───────────────────────────────────────────────────────
// Header row: Carrier | Service | Origin | Destination | Zone/Region |
//             Weight (kg) | Price USD | Price Bs | Payment | Delivery |
//             $/kg | Pricing Model | Notes | Source URL
function parseMasterComparison(wb: XLSX.WorkBook): PricePoint[] {
  const rows = getSheet(wb, "Master Comparison");
  if (rows.length < 2) throw new ParserError("Master Comparison", "no data rows");

  const header = rows[0].map((c) => String(c ?? "").trim().toLowerCase());
  const expected = ["carrier", "service", "origin", "destination"];
  for (const col of expected) {
    if (!header.some((h) => h.includes(col))) {
      throw new ParserError("Master Comparison", `missing column "${col}"`);
    }
  }

  const out: PricePoint[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r[0]) continue;
    // Weight column: numeric like 5 or string like "0.5 ft³ vol" — keep both.
    const rawWeight = r[5];
    const weight_kg = asNumber(rawWeight);
    const weight_label = weight_kg === null ? asString(rawWeight) : null;
    out.push({
      carrier: asString(r[0])!,
      service: asString(r[1]),
      origin: asString(r[2]),
      destination: asString(r[3]),
      zone: asString(r[4]),
      weight_kg,
      weight_label,
      price_usd: asNumber(r[6]),
      price_bs: asNumber(r[7]),
      payment: asString(r[8]),
      delivery: asString(r[9]),
      usd_per_kg: asNumber(r[10]),
      pricing_model: asString(r[11]),
      notes: asString(r[12]),
      source_url: asString(r[13]),
    });
  }
  return out;
}

// ─── Carrier Map ─────────────────────────────────────────────────────────────
// Carrier | Site | Tier | Pricing model | Strength | Weak spot | Status
function parseCarrierMap(wb: XLSX.WorkBook): Carrier[] {
  const rows = getSheet(wb, "Carrier Map");
  if (rows.length < 2) throw new ParserError("Carrier Map", "no data rows");
  const out: Carrier[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r[0]) continue;
    out.push({
      name: asString(r[0])!,
      site: asString(r[1]),
      tier: asString(r[2]),
      pricing_model: asString(r[3]),
      strength: asString(r[4]),
      weak_spot: asString(r[5]),
      status: asString(r[6]),
    });
  }
  return out;
}

// ─── Surcharges & Rules ──────────────────────────────────────────────────────
// Carrier | IVA | FPO | Insurance | Fuel surcharge | COD premium | Domicilio premium | Other
function parseSurcharges(wb: XLSX.WorkBook): Surcharge[] {
  const rows = getSheet(wb, "Surcharges & Rules");
  if (rows.length < 2) throw new ParserError("Surcharges & Rules", "no data rows");
  const out: Surcharge[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r[0]) continue;
    out.push({
      carrier: asString(r[0])!,
      iva: asString(r[1]),
      fpo: asString(r[2]),
      insurance: asString(r[3]),
      fuel_surcharge: asString(r[4]),
      cod_premium: asString(r[5]),
      domicilio_premium: asString(r[6]),
      other: asString(r[7]),
    });
  }
  return out;
}

// ─── Strategic Insights ──────────────────────────────────────────────────────
// Header row in this sheet sits at row index 2 (rows 0-1 are titles).
// Opportunity | What's broken in the market | How Aerocav can win | Priority
function parseOpportunities(wb: XLSX.WorkBook): Opportunity[] {
  const rows = getSheet(wb, "Strategic Insights");
  const out: Opportunity[] = [];
  // Find the header row dynamically — first row whose first cell equals "Opportunity"
  let headerIdx = -1;
  for (let i = 0; i < rows.length; i++) {
    const cell = asString(rows[i]?.[0]);
    if (cell?.toLowerCase() === "opportunity") {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx < 0) throw new ParserError("Strategic Insights", "could not find header row starting with 'Opportunity'");
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r[0]) continue;
    const opp = asString(r[0]);
    // Stop at the trailing "Pricing posture recommendation:" notes
    if (!opp || opp.toLowerCase().includes("pricing posture")) break;
    out.push({
      opportunity: opp,
      market_problem: asString(r[1]),
      aerocav_play: asString(r[2]),
      priority: asString(r[3]),
    });
  }
  return out;
}

// ─── Overview meta (BCV rate + scrape date) ──────────────────────────────────
// Overview sheet row 1: "Compiled April 2026 · BCV reference rate ≈ Bs 484 / USD"
function parseMeta(wb: XLSX.WorkBook): { scraped_at: string; bcv_rate_bs_per_usd: number } {
  const rows = getSheet(wb, "Overview");
  let scrapedAt = new Date().toISOString();
  let bcv = 0;
  for (const r of rows.slice(0, 5)) {
    const text = (r ?? []).map((c) => String(c ?? "")).join(" ");
    const bcvMatch = text.match(/Bs\s*([\d.,]+)\s*\/\s*USD/i);
    if (bcvMatch) {
      bcv = Number(bcvMatch[1].replace(/,/g, ""));
    }
    const dateMatch = text.match(/Compiled\s+([A-Za-z]+\s+\d{4})/);
    if (dateMatch) {
      const d = new Date(dateMatch[1]);
      if (!isNaN(d.getTime())) scrapedAt = d.toISOString();
    }
  }
  if (!bcv) {
    throw new ParserError("Overview", "could not find BCV rate (expected 'Bs <n> / USD' in first 5 rows)");
  }
  return { scraped_at: scrapedAt, bcv_rate_bs_per_usd: bcv };
}

// ─── Public entrypoint ───────────────────────────────────────────────────────
export function parseWorkbook(buffer: ArrayBuffer): SnapshotPayload {
  const wb = XLSX.read(buffer, { type: "array" });
  const meta = parseMeta(wb);
  const payload: SnapshotPayload = {
    ...meta,
    notes: undefined,
    price_points: parseMasterComparison(wb),
    carriers: parseCarrierMap(wb),
    surcharges: parseSurcharges(wb),
    opportunities: parseOpportunities(wb),
  };
  // Validate the final shape — catches any drift in nullability or types.
  return SnapshotPayloadSchema.parse(payload);
}
