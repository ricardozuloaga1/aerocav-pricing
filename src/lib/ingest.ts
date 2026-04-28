import { serviceClient } from "./supabase";
import type { SnapshotPayload } from "./schema";

export type IngestResult = {
  snapshot_id: string;
  counts: {
    price_points: number;
    carriers: number;
    surcharges: number;
    opportunities: number;
  };
};

// Writes a parsed snapshot to all four child tables atomically. If any insert
// fails, the snapshot row is deleted so we don't end up with orphans.
// Both /api/upload and /api/snapshots converge here.
export async function ingestSnapshot(
  payload: SnapshotPayload,
  source: "upload" | "api",
  xlsxPath?: string,
): Promise<IngestResult> {
  const sb = serviceClient();

  const { data: snap, error: snapErr } = await sb
    .from("snapshots")
    .insert({
      scraped_at: payload.scraped_at,
      bcv_rate_bs_per_usd: payload.bcv_rate_bs_per_usd,
      source,
      xlsx_path: xlsxPath ?? null,
      notes: payload.notes ?? null,
    })
    .select()
    .single();
  if (snapErr || !snap) throw snapErr ?? new Error("snapshot insert returned no row");

  const snapshot_id = snap.id as string;

  const tag = <T extends object>(rows: T[]) => rows.map((r) => ({ ...r, snapshot_id }));

  try {
    const inserts = await Promise.all([
      payload.price_points.length
        ? sb.from("price_points").insert(tag(payload.price_points))
        : Promise.resolve({ error: null }),
      payload.carriers.length
        ? sb.from("carriers").insert(tag(payload.carriers))
        : Promise.resolve({ error: null }),
      payload.surcharges.length
        ? sb.from("surcharges").insert(tag(payload.surcharges))
        : Promise.resolve({ error: null }),
      payload.opportunities.length
        ? sb.from("opportunities").insert(tag(payload.opportunities))
        : Promise.resolve({ error: null }),
    ]);
    for (const r of inserts) if (r.error) throw r.error;
  } catch (e) {
    // Clean up the orphaned snapshot row before re-throwing.
    await sb.from("snapshots").delete().eq("id", snapshot_id);
    throw e;
  }

  return {
    snapshot_id,
    counts: {
      price_points: payload.price_points.length,
      carriers: payload.carriers.length,
      surcharges: payload.surcharges.length,
      opportunities: payload.opportunities.length,
    },
  };
}
