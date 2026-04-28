import { NextResponse } from "next/server";
import { parseWorkbook, ParserError } from "@/lib/parser";
import { ingestSnapshot } from "@/lib/ingest";
import { serviceClient } from "@/lib/supabase";

export const runtime = "nodejs";
export const maxDuration = 60;

// POST /api/upload — multipart form-data with a single "file" field (.xlsx)
// 1. Reads the file
// 2. Archives it to Supabase Storage (audit trail)
// 3. Parses it with the typed contract
// 4. Writes a new snapshot
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "no file field in form-data" }, { status: 400 });
    }
    const buffer = await file.arrayBuffer();

    // 1. Archive original to storage (best-effort — non-fatal if bucket missing)
    let xlsxPath: string | undefined;
    try {
      const sb = serviceClient();
      const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "uploads";
      const path = `${new Date().toISOString().slice(0, 10)}/${Date.now()}-${file.name}`;
      const { error } = await sb.storage.from(bucket).upload(path, buffer, {
        contentType: file.type || "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        upsert: false,
      });
      if (!error) xlsxPath = `${bucket}/${path}`;
    } catch {
      // ignore — keep ingest moving even if archival fails
    }

    // 2. Parse + 3. Ingest
    const payload = parseWorkbook(buffer);
    const result = await ingestSnapshot(payload, "upload", xlsxPath);

    return NextResponse.json({
      ok: true,
      snapshot_id: result.snapshot_id,
      counts: result.counts,
      bcv_rate_bs_per_usd: payload.bcv_rate_bs_per_usd,
      scraped_at: payload.scraped_at,
      xlsx_archived: Boolean(xlsxPath),
    });
  } catch (e) {
    if (e instanceof ParserError) {
      return NextResponse.json({ error: "parser_error", sheet: e.sheet, detail: e.detail }, { status: 422 });
    }
    const msg = e instanceof Error ? e.message : "unknown error";
    return NextResponse.json({ error: "server_error", detail: msg }, { status: 500 });
  }
}
