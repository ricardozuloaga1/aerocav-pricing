import { formatDateTime } from "@/lib/format";

export function TopBar({
  eyebrow,
  title,
  meta,
  right,
}: {
  eyebrow: string;
  title: string;
  meta?: { bcv: number; lastSync: string } | null;
  right?: React.ReactNode;
}) {
  return (
    <header className="flex items-center justify-between border-b border-[#E4E8EC] bg-white px-10 py-5">
      <div className="flex flex-col gap-1">
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="text-[22px] font-semibold tracking-tight">{title}</h1>
      </div>
      <div className="flex items-center gap-3.5">
        {meta && (
          <>
            <div className="flex items-center gap-2 rounded-lg border border-[#E4E8EC] bg-[#F4F6F8] px-3.5 py-2">
              <span className="eyebrow">BCV</span>
              <span className="font-mono text-[13px] font-semibold">
                Bs {meta.bcv.toFixed(2)} / USD
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-[#E4E8EC] bg-[#F4F6F8] px-3.5 py-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2E7D5C]" />
              <span className="eyebrow">Last sync</span>
              <span className="font-mono text-[13px] font-medium">
                {formatDateTime(meta.lastSync)}
              </span>
            </div>
          </>
        )}
        {right}
      </div>
    </header>
  );
}
