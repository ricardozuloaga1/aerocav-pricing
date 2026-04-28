import { NextResponse } from "next/server";
import { SnapshotPayloadSchema } from "@/lib/schema";
import { ingestSnapshot } from "@/lib/ingest";
import { verifyApiKey } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 60;

// POST /api/snapshots — direct JSON ingest from the Claude Code scraper.
// Auth: Bearer token (managed in api_keys table). See README for issuing keys.
export async function POST(req: Request) {
  const auth = await verifyApiKey(req.headers.get("authorization"));
  if (!auth.ok) {
    return NextResponse.json({ error: "unauthorized", reason: auth.reason }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = SnapshotPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "schema_error", issues: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const result = await ingestSnapshot(parsed.data, "api");
    return NextResponse.json({
      ok: true,
      snapshot_id: result.snapshot_id,
      counts: result.counts,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    return NextResponse.json({ error: "server_error", detail: msg }, { status: 500 });
  }
}
