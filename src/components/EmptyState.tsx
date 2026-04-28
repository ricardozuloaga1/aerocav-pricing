import Link from "next/link";

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="m-10 flex flex-col items-start gap-4 rounded-xl border border-dashed border-[#E4E8EC] bg-[#F4F6F8] p-8">
      <span className="eyebrow">No data yet</span>
      <h2 className="text-[20px] font-semibold tracking-tight">{title}</h2>
      {hint && <p className="max-w-prose text-sm text-[#5A6B80]">{hint}</p>}
      <Link
        href="/upload"
        className="rounded-lg bg-[#0B1E36] px-4 py-2.5 text-[13px] font-medium text-white"
      >
        Upload .xlsx →
      </Link>
    </div>
  );
}
