import { Shell } from "@/components/Shell";
import { TopBar } from "@/components/TopBar";
import { EmptyState } from "@/components/EmptyState";
import { getLatestSnapshot } from "@/lib/queries";
import { formatUsd, palette, priceBand } from "@/lib/format";
import type { PricePoint } from "@/lib/schema";

export const dynamic = "force-dynamic";

const ROUTES = [
  { dest: "Caracas", weightCap: "Intra-urbano · 0–10 km" },
  { dest: "Valencia", weightCap: "Z1 corridor · 159 km" },
  { dest: "Maracaibo", weightCap: "Z2 long-haul · 692 km" },
  { dest: "Barquisimeto", weightCap: "Z1 corridor · 357 km" },
  { dest: "Puerto La Cruz", weightCap: "Z1 corridor · 311 km" },
];

const HEATMAP_CARRIERS = ["Tealca", "Liberty Express", "Fletes Gag", "Domesa", "MRW", "Zoom"];

// Find the closest price point for a given carrier × destination at ~5kg.
function findRate(pricePoints: PricePoint[], carrier: string, destination: string) {
  const target = 5;
  const matches = pricePoints.filter((p) => {
    const carrierMatch = p.carrier?.toLowerCase().includes(carrier.toLowerCase());
    const destMatch = p.destination?.toLowerCase().includes(destination.toLowerCase());
    const isFlatNational =
      carrier === "Domesa" && p.pricing_model?.toLowerCase().includes("flat");
    return carrierMatch && (destMatch || isFlatNational);
  });
  if (matches.length === 0) return null;
  matches.sort(
    (a, b) => Math.abs((a.weight_kg ?? 0) - target) - Math.abs((b.weight_kg ?? 0) - target),
  );
  return matches[0];
}

export default async function OverviewPage() {
  const snap = await getLatestSnapshot();
  if (!snap) {
    return (
      <Shell active="overview">
        <TopBar eyebrow="Overview · Venezuela domestic" title="No snapshots yet" />
        <EmptyState
          title="Upload your first scrape to populate the dashboard"
          hint="Drag the workbook into /upload, or have your scraper POST to /api/snapshots. Once a snapshot lands, this page renders the competitor heatmap, KPI strip, and opportunities."
        />
      </Shell>
    );
  }

  const meta = { bcv: snap.meta.bcv_rate_bs_per_usd, lastSync: snap.meta.uploaded_at };

  const pricesAt5 = snap.price_points.filter(
    (p) => p.weight_kg === 5 && p.usd_per_kg !== null,
  );
  const minRate = pricesAt5.length ? Math.min(...pricesAt5.map((p) => p.usd_per_kg!)) : null;
  const maxRate = pricesAt5.length ? Math.max(...pricesAt5.map((p) => p.usd_per_kg!)) : null;
  const spread = minRate && maxRate ? maxRate / minRate : null;

  const heavy = snap.price_points
    .filter((p) => (p.weight_kg ?? 0) >= 1000 && p.usd_per_kg !== null)
    .sort((a, b) => (a.usd_per_kg ?? 0) - (b.usd_per_kg ?? 0))[0];

  const liveCount = snap.carriers.filter((c) => {
    const s = c.status?.toLowerCase() ?? "";
    return s.includes("captured") || s.includes("live") || s.includes("api");
  }).length;

  return (
    <Shell active="overview">
      <TopBar
        eyebrow="Overview · Venezuela domestic"
        title={`Competitor pricing — ${new Date(snap.meta.scraped_at).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })}`}
        meta={meta}
      />

      <section className="flex flex-col gap-8 px-10 py-8">
        <div className="grid grid-cols-4 gap-4">
          <KpiCard
            eyebrow="Carriers tracked"
            big={`${snap.carriers.length}`}
            sub="monitored weekly"
            tag={`${liveCount} LIVE`}
            tagTone="cheap"
          />
          <KpiCard
            eyebrow="Market spread · 5 kg"
            big={spread ? `${spread.toFixed(1)}×` : "—"}
            sub="cheap → premium"
            footer={
              minRate && maxRate ? (
                <div className="flex flex-col gap-1.5 border-t border-[#E4E8EC] pt-2 text-[12px]">
                  <Row label="Cheapest" value={formatUsd(minRate) + "/kg"} tone="cheap" />
                  <Row label="Premium" value={formatUsd(maxRate) + "/kg"} tone="premium" />
                </div>
              ) : null
            }
          />
          <KpiCard
            eyebrow="Heavy-cargo benchmark"
            big={heavy?.usd_per_kg ? formatUsd(heavy.usd_per_kg) : "—"}
            sub={heavy ? `/kg · ${heavy.carrier}` : "no data"}
            footer={
              <div className="flex flex-col gap-1 border-t border-[#E4E8EC] pt-2 text-[12px] text-[#5A6B80]">
                Aerocav target undercut
                <span className="font-mono text-[18px] font-semibold text-[#2E7D5C]">
                  {heavy?.usd_per_kg ? formatUsd(heavy.usd_per_kg * 0.8) : "—"}/kg
                </span>
              </div>
            }
          />
          <div className="flex flex-col gap-4 rounded-xl bg-[#0B1E36] p-5 text-white">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-[0.08em] text-[#8C99AB] uppercase">
                Aerocav posture
              </span>
              <span className="rounded-full bg-[#E8C77A]/20 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#E8C77A]">
                RECOMMENDED
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[20px] font-semibold leading-tight">
                Premium-reliable, mid-priced
              </span>
              <span className="text-[12px] text-[#8C99AB]">All-in USD · no IVA/FPO surprises</span>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#E4E8EC] bg-white">
          <div className="flex items-center justify-between border-b border-[#E4E8EC] px-6 py-5">
            <div className="flex flex-col gap-1">
              <span className="eyebrow">Competitor heatmap</span>
              <h2 className="text-[18px] font-semibold tracking-tight">
                $/kg by route × carrier — 5 kg parcel
              </h2>
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="flex border-b border-[#E4E8EC] pb-3">
              <div className="w-44 shrink-0 text-[10px] font-semibold tracking-[0.1em] text-[#8C99AB] uppercase">
                Route
              </div>
              {HEATMAP_CARRIERS.map((c) => (
                <div key={c} className="flex-1 px-2 text-[12px] font-semibold">
                  {c}
                </div>
              ))}
              <div className="w-32 shrink-0 border-l border-dashed border-[#E4E8EC] px-3 text-[12px] font-semibold">
                Aerocav
              </div>
            </div>
            {ROUTES.map((r) => (
              <div
                key={r.dest}
                className="flex items-stretch border-b border-[#F4F6F8] py-3.5 last:border-b-0"
              >
                <div className="flex w-44 shrink-0 flex-col justify-center gap-0.5">
                  <span className="text-[14px] font-semibold">Caracas → {r.dest}</span>
                  <span className="text-[11px] text-[#8C99AB]">{r.weightCap}</span>
                </div>
                {HEATMAP_CARRIERS.map((c) => {
                  const p = findRate(snap.price_points, c, r.dest);
                  const band = priceBand(p?.usd_per_kg ?? null);
                  return (
                    <div
                      key={c}
                      className="mx-1 flex flex-1 flex-col justify-center rounded-md p-2"
                      style={{ backgroundColor: band.bg }}
                    >
                      <span
                        className="font-mono text-[16px] font-semibold"
                        style={{ color: band.ink }}
                      >
                        {p?.usd_per_kg !== undefined && p?.usd_per_kg !== null
                          ? formatUsd(p.usd_per_kg)
                          : "—"}
                      </span>
                      {p?.zone && (
                        <span className="text-[10px]" style={{ color: band.ink }}>
                          {p.zone}
                        </span>
                      )}
                    </div>
                  );
                })}
                <div className="ml-2 flex w-32 shrink-0 flex-col justify-center rounded-md bg-[#0B1E36] px-3 py-2">
                  <span className="font-mono text-[16px] font-semibold text-white">target</span>
                  <span className="text-[10px] text-[#E8C77A]">set in routes</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {snap.opportunities.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-[#E4E8EC] bg-white">
            <div className="flex items-center justify-between border-b border-[#E4E8EC] px-6 py-5">
              <div className="flex flex-col gap-1">
                <span className="eyebrow">Where Aerocav can win</span>
                <h2 className="text-[18px] font-semibold tracking-tight">
                  Top opportunities · synthesized from this week's prices
                </h2>
              </div>
            </div>
            <div className="flex flex-col">
              {snap.opportunities
                .filter((o) => o.priority?.toUpperCase() === "HIGH")
                .slice(0, 4)
                .map((o, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-4 border-b border-[#F4F6F8] px-6 py-5 last:border-b-0"
                  >
                    <div className="flex w-8 shrink-0 flex-col items-start gap-1">
                      <span className="font-mono text-[11px] font-semibold text-[#8C99AB]">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="rounded bg-[#2E7D5C] px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-white">
                        HIGH
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-1.5">
                      <span className="text-[14px] font-semibold">{o.opportunity}</span>
                      {o.market_problem && (
                        <span className="text-[12px] leading-[18px] text-[#5A6B80]">
                          {o.market_problem}
                        </span>
                      )}
                      {o.aerocav_play && (
                        <span className="text-[12px] leading-[18px] text-[#0B1E36]">
                          → {o.aerocav_play}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </section>
    </Shell>
  );
}

function KpiCard({
  eyebrow,
  big,
  sub,
  tag,
  tagTone,
  footer,
}: {
  eyebrow: string;
  big: string;
  sub: string;
  tag?: string;
  tagTone?: "cheap" | "premium";
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[#E4E8EC] bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="eyebrow">{eyebrow}</span>
        {tag && (
          <span
            className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
            style={{
              backgroundColor: tagTone === "cheap" ? palette.cheapSoft : palette.premiumSoft,
              color: tagTone === "cheap" ? palette.cheap : palette.premium,
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: tagTone === "cheap" ? palette.cheap : palette.premium,
              }}
            />
            {tag}
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-2 whitespace-nowrap">
        <span className="font-mono text-[42px] font-bold leading-none tracking-tight">{big}</span>
        <span className="text-[13px] text-[#5A6B80]">{sub}</span>
      </div>
      {footer}
    </div>
  );
}

function Row({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "cheap" | "premium";
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-1.5">
        <span
          className="h-1.5 w-1.5"
          style={{ backgroundColor: tone === "cheap" ? palette.cheap : palette.premium }}
        />
        <span className="text-[#5A6B80]">{label}</span>
      </div>
      <span className="font-mono font-semibold">{value}</span>
    </div>
  );
}
