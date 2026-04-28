import { serviceClient } from "./supabase";
import type { Carrier, Opportunity, PricePoint, Surcharge } from "./schema";

export type SnapshotMeta = {
  id: string;
  scraped_at: string;
  uploaded_at: string;
  bcv_rate_bs_per_usd: number;
  source: "upload" | "api";
  notes: string | null;
};

export type FullSnapshot = {
  meta: SnapshotMeta;
  price_points: PricePoint[];
  carriers: Carrier[];
  surcharges: Surcharge[];
  opportunities: Opportunity[];
};

// Server-only: fetches the most recent snapshot with all its child rows.
// Returns null if the DB is empty (first-run state).
export async function getLatestSnapshot(): Promise<FullSnapshot | null> {
  const sb = serviceClient();
  const { data: snap, error: snapErr } = await sb
    .from("snapshots")
    .select("*")
    .order("scraped_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (snapErr) throw snapErr;
  if (!snap) return null;

  const [pp, cr, sg, op] = await Promise.all([
    sb.from("price_points").select("*").eq("snapshot_id", snap.id),
    sb.from("carriers").select("*").eq("snapshot_id", snap.id),
    sb.from("surcharges").select("*").eq("snapshot_id", snap.id),
    sb.from("opportunities").select("*").eq("snapshot_id", snap.id),
  ]);
  if (pp.error) throw pp.error;
  if (cr.error) throw cr.error;
  if (sg.error) throw sg.error;
  if (op.error) throw op.error;

  return {
    meta: snap as SnapshotMeta,
    price_points: (pp.data ?? []) as PricePoint[],
    carriers: (cr.data ?? []) as Carrier[],
    surcharges: (sg.data ?? []) as Surcharge[],
    opportunities: (op.data ?? []) as Opportunity[],
  };
}
