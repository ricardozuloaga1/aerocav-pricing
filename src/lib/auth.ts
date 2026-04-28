import crypto from "node:crypto";
import { serviceClient } from "./supabase";

// API-key auth for the direct-from-scraper /api/snapshots endpoint.
// Keys are stored as sha256 hashes; the plaintext is shown once at creation.

export function hashKey(plaintext: string): string {
  return crypto.createHash("sha256").update(plaintext).digest("hex");
}

export async function verifyApiKey(authHeader: string | null): Promise<{
  ok: boolean;
  keyId?: string;
  reason?: string;
}> {
  if (!authHeader) return { ok: false, reason: "missing Authorization header" };
  const m = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!m) return { ok: false, reason: "expected 'Bearer <key>' format" };

  const sb = serviceClient();
  const keyHash = hashKey(m[1]);
  const { data, error } = await sb
    .from("api_keys")
    .select("id, revoked_at")
    .eq("key_hash", keyHash)
    .maybeSingle();
  if (error) return { ok: false, reason: "key lookup failed" };
  if (!data) return { ok: false, reason: "unknown key" };
  if (data.revoked_at) return { ok: false, reason: "key revoked" };

  // Best-effort last-used timestamp; ignore errors so they don't block ingest.
  void sb.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  return { ok: true, keyId: data.id };
}
