import { Shell } from "@/components/Shell";
import { TopBar } from "@/components/TopBar";
import { EmptyState } from "@/components/EmptyState";
import { getLatestSnapshot } from "@/lib/queries";
import { formatUsd, priceBand } from "@/lib/format";
import type { PricePoint } from "@/lib/schema";

export const dynamic = "force-dynamic";

type SearchParams = { dest?: string; weight?: string };

const DEFAULT_DEST = "Maracaibo";
const DEFAULT_WEIGHT = 5;

const ALL_DESTS = ["Caracas", "Valencia", "Maracaibo", "Barquisimeto", "Puerto La Cruz"];
const ALL_WEIGHTS = [1, 5, 20, 100, 500, 2000];

function ratesForRoute(pricePoints: PricePoint[], destination: string, weight: number) {
  const matches = new Map<string, PricePoint>();
  for (const p of pricePoints) {
    if (p.usd_per_kg === null) continue;
    const destMatch =
      p.destination?.toLowerCase().includes(destination.toLowerCase()) ||
      p.pricing_model?.toLowerCase().includes("flat-national");
    if (!destMatch) continue;
    const existing = matches.get(p.carrier);
    const better =
      !existing ||
      Math.abs((p.weight_kg ?? 0) - weight) < Math.abs((existing.weight_kg ?? 0) - weight);
    if (better) matches.set(p.carrier, p);
  }
  return Array.from(matches.values()).sort(
    (a, b) => (a.usd_per_kg ?? 0) - (b.usd_per_kg ?? 0),
  );
}

export default async function RoutesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const dest = params.dest ?? DEFAULT_DEST;
  const weight = Number(params.weight ?? DEFAULT_WEIGHT);

  const snap = await getLatestSnapshot();
  if (!snap) {
    return (
      <Shell active="routes">
        <TopBar eyebrow="Route Compare" title="No snapshots yet" />
        <EmptyState title="Upload a snapshot to compare routes" />
      </Shell>
    );
  }

  const meta = { bcv: snap.meta.bcv_rate_bs_per_usd, lastSync: snap.meta.uploaded_at };
  const rates = ratesForRoute(snap.price_points, dest, weight);
  const cheapest = rates[0];
  const max = rates[rates.length - 1]?.usd_per_kg ?? null;

  const aerocavTarget = cheapest?.usd_per_kg ? cheapest.usd_per_kg * 1.18 : null;

  return (
    <Shell active="routes">
      <TopBar
        eyebrow="Route Compare · single corridor deep-dive"
        title={`Caracas → ${dest} · ${weight} kg parcel`}
        meta={meta}
      />
      <section className="flex flex-col gap-6 px-10 py-8">
        {/* Destination + weight selectors */}
        <div className="rounded-xl border border-[#E4E8EC] bg-[#F4F6F8] p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow mr-3">Destination</span>
            {ALL_DESTS.map((d) => (
              <a
                key={d}
                href={`/routes?dest=${encodeURIComponent(d)}&weight=${weight}`}
                className={`rounded-full px-3 py-1.5 text-[12px] font-medium ${
                  d === dest
                    ? "bg-[#0B1E36] text-white"
                    : "border border-[#E4E8EC] bg-white text-[#5A6B80]"
                }`}
              >
                {d}
              </a>
            ))}
            <div className="mx-3 h-6 w-px bg-[#E4E8EC]" />
            <span className="eyebrow mr-3">Weight</span>
            {ALL_WEIGHTS.map((w) => (
              <a
                key={w}
                href={`/routes?dest=${encodeURIComponent(dest)}&weight=${w}`}
                className={`rounded-full px-3 py-1.5 font-mono text-[12px] font-medium ${
                  w === weight
                    ? "bg-[#0B1E36] text-white"
                    : "border border-[#E4E8EC] bg-white text-[#5A6B80]"
                }`}
              >
                {w} kg
              </a>
            ))}
          </div>
        </div>

        {/* Bar comparison */}
        <div className="overflow-hidden rounded-xl border border-[#E4E8EC] bg-white">
          <div className="flex items-center justify-between border-b border-[#E4E8EC] px-6 py-5">
            <div className="flex flex-col gap-1">
              <span className="eyebrow">All-in price · {weight} kg parcel</span>
              <h2 className="text-[18px] font-semibold tracking-tight">
                Caracas → {dest} · {rates.length} carriers ranked
              </h2>
            </div>
          </div>
          {rates.length === 0 ? (
            <div className="px-6 py-10 text-center text-[13px] text-[#8C99AB]">
              No price points found for this route × weight combination.
            </div>
          ) : (
            <div className="flex flex-col gap-4 px-6 py-6">
              {rates.map((r, i) => {
                const band = priceBand(r.usd_per_kg);
                const barWidth = max && r.usd_per_kg ? (r.usd_per_kg / max) * 100 : 0;
                return (
                  <div key={i} className="flex items-center gap-3.5">
                    <div className="flex w-32 shrink-0 flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold text-[#8C99AB]">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[13px] font-semibold">{r.carrier}</span>
                      </div>
                      <span className="text-[10px] text-[#8C99AB]">{r.zone ?? r.pricing_model}</span>
                    </div>
                    <div className="relative flex flex-1 items-center bg-[#F4F6F8]">
                      <div
                        className="h-7 rounded-sm"
                        style={{ width: `${barWidth}%`, backgroundColor: band.ink }}
                      />
                      <span
                        className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap pl-3 font-mono text-[14px] font-semibold"
                        style={{
                          left: `${Math.min(barWidth, 75)}%`,
                          color: barWidth > 75 ? "white" : band.ink,
                        }}
                      >
                        {formatUsd(r.usd_per_kg)}/kg · {formatUsd(r.price_usd)}
                      </span>
                    </div>
                    <div className="w-24 shrink-0 text-right">
                      {i === 0 ? (
                        <span className="rounded bg-[#EAF4EE] px-1.5 py-0.5 text-[10px] font-bold text-[#2E7D5C]">
                          CHEAPEST
                        </span>
                      ) : i === rates.length - 1 ? (
                        <span className="rounded bg-[#F8DDC9] px-1.5 py-0.5 text-[10px] font-bold text-[#B6552B]">
                          PREMIUM
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Aerocav strategy callout */}
        {cheapest && aerocavTarget !== null && (
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 rounded-xl bg-[#0B1E36] p-6 text-white">
              <span className="text-[11px] font-semibold tracking-[0.08em] text-[#8C99AB] uppercase">
                Aerocav play · this route
              </span>
              <h3 className="mt-2 text-[18px] font-semibold leading-tight">
                Quote at {formatUsd(aerocavTarget)}/kg — under the next-cheapest, above the floor
              </h3>
              <div className="mt-4 grid grid-cols-3 gap-4 rounded-lg bg-white/5 p-4">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#8C99AB]">vs cheapest</div>
                  <div className="font-mono text-[14px] font-semibold text-[#E8C77A]">
                    +{(((aerocavTarget - cheapest.usd_per_kg!) / cheapest.usd_per_kg!) * 100).toFixed(1)}%
                  </div>
                </div>
                {rates[1] && (
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#8C99AB]">
                      vs {rates[1].carrier}
                    </div>
                    <div className="font-mono text-[14px] font-semibold text-[#2E7D5C]">
                      {(((aerocavTarget - rates[1].usd_per_kg!) / rates[1].usd_per_kg!) * 100).toFixed(1)}%
                    </div>
                  </div>
                )}
                {rates[rates.length - 1] && (
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#8C99AB]">vs premium</div>
                    <div className="font-mono text-[14px] font-semibold text-[#2E7D5C]">
                      −{(((rates[rates.length - 1].usd_per_kg! - aerocavTarget) / rates[rates.length - 1].usd_per_kg!) * 100).toFixed(1)}%
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="rounded-xl border border-[#E4E8EC] bg-white p-5">
              <span className="eyebrow">Spread</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-[36px] font-bold tracking-tight">
                  {max && cheapest.usd_per_kg
                    ? `${(max / cheapest.usd_per_kg).toFixed(1)}×`
                    : "—"}
                </span>
                <span className="text-[12px] text-[#5A6B80]">cheap → premium</span>
              </div>
              <div className="mt-4 border-t border-[#E4E8EC] pt-3 text-[12px] text-[#5A6B80]">
                {cheapest.carrier} sits at the floor. Aerocav lives above it but well below
                {max && cheapest.usd_per_kg && max / cheapest.usd_per_kg > 1.5
                  ? " — there's room to charge a trust premium without losing share."
                  : "."}
              </div>
            </div>
          </div>
        )}
      </section>
    </Shell>
  );
}
