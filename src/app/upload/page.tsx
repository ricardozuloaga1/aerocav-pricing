"use client";

import { useState } from "react";
import { Shell } from "@/components/Shell";
import { TopBar } from "@/components/TopBar";

type Result =
  | { ok: true; snapshot_id: string; counts: Record<string, number>; bcv_rate_bs_per_usd: number; xlsx_archived: boolean }
  | { ok: false; error: string; sheet?: string; detail?: string };

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [dragOver, setDragOver] = useState(false);

  async function upload(f: File) {
    setBusy(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok) setResult({ ok: true, ...json });
      else setResult({ ok: false, ...json });
    } catch (e) {
      setResult({ ok: false, error: "network_error", detail: String(e) });
    } finally {
      setBusy(false);
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) {
      setFile(f);
      void upload(f);
    }
  }

  return (
    <Shell active="upload">
      <TopBar
        eyebrow="Upload · weekly snapshot"
        title="Drop the scraper's .xlsx to refresh the dashboard"
      />
      <section className="flex flex-col gap-6 px-10 py-8">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-16 transition ${
            dragOver
              ? "border-[#0B1E36] bg-[#F4F6F8]"
              : "border-[#E4E8EC] bg-[#FCFDFE]"
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0B1E36]">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 13V3M5 8l5-5 5 5M3 17h14" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="text-center">
            <div className="text-[16px] font-semibold">Drop your venezuela-logistics-pricing.xlsx</div>
            <div className="text-[12px] text-[#5A6B80]">
              or click to choose · max 10 MB · the original file is archived to Supabase Storage
            </div>
          </div>
          <label className="cursor-pointer rounded-lg bg-[#0B1E36] px-4 py-2 text-[13px] font-medium text-white">
            Choose file
            <input
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setFile(f);
                  void upload(f);
                }
              }}
            />
          </label>
          {file && (
            <div className="font-mono text-[12px] text-[#5A6B80]">
              {file.name} · {(file.size / 1024).toFixed(1)} KB
            </div>
          )}
        </div>

        {busy && (
          <div className="flex items-center gap-3 rounded-lg border border-[#E4E8EC] bg-[#F4F6F8] px-4 py-3">
            <div className="h-3 w-3 animate-pulse rounded-full bg-[#0B1E36]" />
            <span className="text-[13px]">Parsing workbook + writing snapshot…</span>
          </div>
        )}

        {result && result.ok && (
          <div className="rounded-xl border border-[#E4E8EC] bg-white p-5">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#EAF4EE] px-2 py-0.5 text-[10px] font-bold text-[#2E7D5C]">
                SUCCESS
              </span>
              <span className="text-[14px] font-semibold">Snapshot ingested</span>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-3 text-[12px]">
              <Stat label="Price points" value={`${result.counts.price_points}`} />
              <Stat label="Carriers" value={`${result.counts.carriers}`} />
              <Stat label="Surcharges" value={`${result.counts.surcharges}`} />
              <Stat label="Opportunities" value={`${result.counts.opportunities}`} />
            </div>
            <div className="mt-4 flex items-center gap-3 text-[12px] text-[#5A6B80]">
              <span>BCV: <span className="font-mono text-[#0B1E36]">Bs {result.bcv_rate_bs_per_usd.toFixed(2)}/USD</span></span>
              <span>·</span>
              <span>{result.xlsx_archived ? "xlsx archived" : "xlsx not archived (storage bucket missing?)"}</span>
            </div>
            <a
              href="/"
              className="mt-4 inline-block rounded-lg bg-[#0B1E36] px-4 py-2 text-[13px] font-medium text-white"
            >
              View dashboard →
            </a>
          </div>
        )}

        {result && !result.ok && (
          <div className="rounded-xl border border-[#FBEFE3] bg-[#FBEFE3]/40 p-5">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#B6552B] px-2 py-0.5 text-[10px] font-bold text-white">
                ERROR
              </span>
              <span className="text-[14px] font-semibold">{result.error}</span>
            </div>
            {result.sheet && (
              <div className="mt-2 text-[12px]">
                <span className="font-mono text-[#B6552B]">[{result.sheet}]</span>{" "}
                {result.detail}
              </div>
            )}
            {!result.sheet && result.detail && (
              <div className="mt-2 font-mono text-[12px] text-[#B6552B]">{result.detail}</div>
            )}
          </div>
        )}

        <div className="rounded-xl border border-[#E4E8EC] bg-[#F4F6F8] p-5 text-[12px] text-[#5A6B80]">
          <div className="eyebrow mb-2">Or push directly from the scraper</div>
          <pre className="overflow-x-auto whitespace-pre rounded-md border border-[#E4E8EC] bg-white p-3 font-mono text-[11px] text-[#0B1E36]">{`curl -X POST $APP_URL/api/snapshots \\
  -H "Authorization: Bearer $AEROCAV_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d @snapshot.json`}</pre>
          <div className="mt-2">
            See <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">scripts/push-snapshot.py</code>{" "}
            for the Claude-Code-side helper that produces <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">snapshot.json</code> from the same xlsx.
          </div>
        </div>
      </section>
    </Shell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-[#E4E8EC] p-3">
      <span className="eyebrow">{label}</span>
      <span className="font-mono text-[18px] font-bold">{value}</span>
    </div>
  );
}
