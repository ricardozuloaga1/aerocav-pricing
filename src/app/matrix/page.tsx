import { Shell } from "@/components/Shell";
import { TopBar } from "@/components/TopBar";
import { EmptyState } from "@/components/EmptyState";
import { getLatestSnapshot } from "@/lib/queries";
import { formatUsd, priceBand } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function MatrixPage() {
  const snap = await getLatestSnapshot();
  if (!snap) {
    return (
      <Shell active="matrix">
        <TopBar eyebrow="Price Matrix" title="No snapshots yet" />
        <EmptyState title="Upload a snapshot to populate the price matrix" />
      </Shell>
    );
  }

  const meta = { bcv: snap.meta.bcv_rate_bs_per_usd, lastSync: snap.meta.uploaded_at };

  // Sort by $/kg ascending — cheapest at top.
  const rows = [...snap.price_points]
    .filter((p) => p.usd_per_kg !== null)
    .sort((a, b) => (a.usd_per_kg ?? 0) - (b.usd_per_kg ?? 0));

  const minRate = rows[0]?.usd_per_kg ?? null;
  const maxRate = rows[rows.length - 1]?.usd_per_kg ?? null;

  return (
    <Shell active="matrix">
      <TopBar
        eyebrow="Price Matrix · Master comparison"
        title="All carriers · all routes · all weights"
        meta={meta}
      />
      <section className="flex flex-col gap-6 px-10 py-8">
        <div className="flex items-center gap-4 rounded-xl border border-[#E4E8EC] bg-[#F4F6F8] px-5 py-3.5">
          <span className="eyebrow">Showing</span>
          <span className="font-mono text-[13px] font-semibold">{rows.length} price points</span>
          <span className="h-4 w-px bg-[#E4E8EC]" />
          <span className="eyebrow">Cheapest</span>
          <span className="font-mono text-[13px] font-semibold text-[#2E7D5C]">
            {minRate !== null ? `${formatUsd(minRate)}/kg` : "—"}
          </span>
          <span className="h-4 w-px bg-[#E4E8EC]" />
          <span className="eyebrow">Premium</span>
          <span className="font-mono text-[13px] font-semibold text-[#B6552B]">
            {maxRate !== null ? `${formatUsd(maxRate)}/kg` : "—"}
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#E4E8EC]">
          <div className="flex items-center bg-[#F4F6F8] px-6 py-3.5">
            <Th width="w-32">Carrier</Th>
            <Th width="w-56">Route</Th>
            <Th width="w-20">Zone</Th>
            <Th width="w-20" align="right">Weight</Th>
            <Th width="w-24" align="right">Price USD</Th>
            <Th width="flex-1" highlight>$/kg</Th>
            <Th width="w-32">Modality</Th>
            <Th width="w-28" align="right">vs. cheapest</Th>
          </div>
          {rows.map((r, i) => {
            const band = priceBand(r.usd_per_kg);
            const delta =
              minRate && r.usd_per_kg && r.usd_per_kg > minRate
                ? ((r.usd_per_kg - minRate) / minRate) * 100
                : null;
            const barWidth =
              maxRate && r.usd_per_kg ? Math.max(8, Math.round((r.usd_per_kg / maxRate) * 100)) : 0;
            const isCheapest = i === 0;
            const isPremium = i === rows.length - 1;
            return (
              <div
                key={i}
                className="flex items-center border-b border-[#F4F6F8] px-6 py-3.5 last:border-b-0"
                style={{ backgroundColor: isCheapest ? "#FCFDFE" : isPremium ? "#FDF7EC" : "white" }}
              >
                <div className="w-32 shrink-0">
                  <div className="text-[13px] font-semibold">{r.carrier}</div>
                  <div className="text-[10px] text-[#8C99AB]">{r.pricing_model ?? "—"}</div>
                </div>
                <div className="w-56 shrink-0">
                  <div className="text-[13px]">
                    {r.origin ?? "?"} → {r.destination ?? "?"}
                  </div>
                  <div className="text-[10px] text-[#8C99AB]">{r.service ?? "—"}</div>
                </div>
                <div className="w-20 shrink-0">
                  <span className="inline-block rounded bg-[#F4F6F8] px-1.5 py-0.5 font-mono text-[11px] text-[#5A6B80]">
                    {r.zone ?? "—"}
                  </span>
                </div>
                <div className="w-20 shrink-0 text-right font-mono text-[13px]">
                  {r.weight_kg !== null ? `${r.weight_kg} kg` : r.weight_label ?? "—"}
                </div>
                <div className="w-24 shrink-0 text-right font-mono text-[13px]">
                  {formatUsd(r.price_usd)}
                </div>
                <div className="flex flex-1 items-center gap-3 pr-6">
                  <div
                    className="h-2 rounded-sm"
                    style={{ width: `${barWidth}%`, backgroundColor: band.ink }}
                  />
                  <span
                    className="font-mono text-[14px] font-semibold whitespace-nowrap"
                    style={{ color: band.ink }}
                  >
                    {formatUsd(r.usd_per_kg)}
                  </span>
                </div>
                <div className="w-32 shrink-0 text-[12px] text-[#5A6B80]">
                  {[r.payment, r.delivery].filter(Boolean).join(" · ") || "—"}
                </div>
                <div className="w-28 shrink-0 text-right">
                  {isCheapest ? (
                    <span className="rounded bg-[#EAF4EE] px-1.5 py-0.5 text-[10px] font-bold text-[#2E7D5C]">
                      CHEAPEST
                    </span>
                  ) : isPremium ? (
                    <span className="rounded bg-[#F8DDC9] px-1.5 py-0.5 text-[10px] font-bold text-[#B6552B]">
                      PREMIUM
                    </span>
                  ) : (
                    <span className="font-mono text-[13px] text-[#5A6B80]">
                      {delta !== null ? `+${delta.toFixed(0)}%` : "—"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </Shell>
  );
}

function Th({
  children,
  width,
  align,
  highlight,
}: {
  children: React.ReactNode;
  width: string;
  align?: "right";
  highlight?: boolean;
}) {
  return (
    <div
      className={`${width} shrink-0 text-[10px] font-semibold tracking-[0.1em] uppercase ${
        align === "right" ? "text-right" : ""
      } ${highlight ? "text-[#0B1E36]" : "text-[#5A6B80]"}`}
    >
      {children}
    </div>
  );
}
