import { Shell } from "@/components/Shell";
import { TopBar } from "@/components/TopBar";
import { EmptyState } from "@/components/EmptyState";
import { getLatestSnapshot } from "@/lib/queries";
import { formatUsd, formatDateTime } from "@/lib/format";
import type { Carrier, PricePoint } from "@/lib/schema";

export const dynamic = "force-dynamic";

const TIER_ORDER = ["Courier T1", "Cargo T2", "Intl"];

function statusTone(status: string | null) {
  const s = (status ?? "").toLowerCase();
  if (s.includes("captured") || s.includes("live") || s.includes("api"))
    return { bg: "#EAF4EE", fg: "#2E7D5C", dot: "#2E7D5C", label: "LIVE" };
  if (s.includes("rfq")) return { bg: "#FBEFE3", fg: "#B6552B", dot: "#B6552B", label: "RFQ" };
  if (s.includes("blocked") || s.includes("captcha") || s.includes("dns"))
    return { bg: "#FBEFE3", fg: "#B6552B", dot: "#B6552B", label: "BLOCKED" };
  if (s.includes("skipped")) return { bg: "#F4F6F8", fg: "#5A6B80", dot: "#8C99AB", label: "SKIPPED" };
  if (s.includes("reference"))
    return { bg: "#F4F6F8", fg: "#5A6B80", dot: "#8C99AB", label: "REFERENCE" };
  return { bg: "#F4F6F8", fg: "#5A6B80", dot: "#8C99AB", label: "—" };
}

// Best $/kg for the carrier at ~5kg from the price points.
function benchmark(carrier: Carrier, pricePoints: PricePoint[]) {
  const matches = pricePoints.filter(
    (p) => p.carrier?.toLowerCase() === carrier.name?.toLowerCase() && p.usd_per_kg !== null,
  );
  if (matches.length === 0) return null;
  matches.sort(
    (a, b) => Math.abs((a.weight_kg ?? 0) - 5) - Math.abs((b.weight_kg ?? 0) - 5),
  );
  return matches[0];
}

export default async function CarriersPage() {
  const snap = await getLatestSnapshot();
  if (!snap) {
    return (
      <Shell active="carriers">
        <TopBar eyebrow="Carriers" title="No snapshots yet" />
        <EmptyState title="Upload a snapshot to populate the carrier list" />
      </Shell>
    );
  }

  const meta = { bcv: snap.meta.bcv_rate_bs_per_usd, lastSync: snap.meta.uploaded_at };

  const grouped = new Map<string, Carrier[]>();
  for (const c of snap.carriers) {
    const tier = c.tier ?? "Other";
    if (!grouped.has(tier)) grouped.set(tier, []);
    grouped.get(tier)!.push(c);
  }
  const sortedTiers = Array.from(grouped.keys()).sort((a, b) => {
    const ai = TIER_ORDER.findIndex((t) => a.includes(t));
    const bi = TIER_ORDER.findIndex((t) => b.includes(t));
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });

  return (
    <Shell active="carriers">
      <TopBar
        eyebrow="Carriers · Venezuela landscape"
        title={`${snap.carriers.length} carriers tracked · model & status snapshot`}
        meta={meta}
      />
      <section className="flex flex-col gap-7 px-10 py-8">
        {sortedTiers.map((tier) => {
          const carriers = grouped.get(tier)!;
          return (
            <div key={tier} className="flex flex-col gap-3.5">
              <div className="flex items-baseline gap-3 border-b border-[#E4E8EC] pb-2">
                <span className="eyebrow">{tier}</span>
                <span className="text-[13px] text-[#5A6B80]">
                  {carriers.length} carrier{carriers.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {carriers.map((c, idx) => {
                  const tone = statusTone(c.status);
                  const bench = benchmark(c, snap.price_points);
                  return (
                    <div
                      key={`${c.name}-${idx}`}
                      className="flex flex-col gap-4 rounded-xl border border-[#E4E8EC] bg-white p-5"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="flex h-9 w-9 items-center justify-center rounded-lg font-bold"
                            style={{ backgroundColor: tone.bg, color: tone.fg }}
                          >
                            {c.name.slice(0, 2)}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[15px] font-semibold">{c.name}</span>
                            <span className="text-[11px] text-[#8C99AB]">{c.site ?? "—"}</span>
                          </div>
                        </div>
                        <span
                          className="flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: tone.bg, color: tone.fg }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: tone.dot }}
                          />
                          {tone.label}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <span className="eyebrow">Pricing model</span>
                        <span className="self-start rounded bg-[#F4F6F8] px-2 py-1 font-mono text-[11px]">
                          {c.pricing_model ?? "—"}
                        </span>
                      </div>
                      <div className="flex flex-col gap-2 rounded-lg bg-[#F4F6F8] p-3 text-[12px]">
                        {c.strength && (
                          <div className="flex items-start gap-2">
                            <span className="text-[#2E7D5C]">✓</span>
                            <span>{c.strength}</span>
                          </div>
                        )}
                        {c.weak_spot && (
                          <div className="flex items-start gap-2">
                            <span className="text-[#B6552B]">✕</span>
                            <span className="text-[#5A6B80]">{c.weak_spot}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-end justify-between border-t border-[#F4F6F8] pt-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="eyebrow">$/kg @ benchmark</span>
                          <span
                            className="font-mono text-[20px] font-bold tracking-tight"
                            style={{ color: tone.fg }}
                          >
                            {bench?.usd_per_kg !== undefined ? formatUsd(bench.usd_per_kg) : "—"}
                          </span>
                        </div>
                        <div className="flex flex-col items-end gap-1 text-[10px] text-[#8C99AB]">
                          <span>Last scrape</span>
                          <span className="font-mono text-[#0B1E36]">
                            {formatDateTime(snap.meta.uploaded_at)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
    </Shell>
  );
}
