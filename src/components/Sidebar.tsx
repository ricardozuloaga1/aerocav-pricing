import Link from "next/link";

type NavKey = "overview" | "matrix" | "routes" | "carriers" | "opportunities" | "surcharges" | "upload";

const items: Array<{
  key: NavKey;
  href: string;
  label: string;
  badge?: string;
  enabled: boolean;
}> = [
  { key: "overview", href: "/", label: "Overview", enabled: true },
  { key: "matrix", href: "/matrix", label: "Price Matrix", enabled: true },
  { key: "routes", href: "/routes", label: "Route Compare", enabled: true },
  { key: "carriers", href: "/carriers", label: "Carriers", enabled: true },
  { key: "opportunities", href: "#", label: "Opportunities", badge: "soon", enabled: false },
  { key: "surcharges", href: "#", label: "Surcharges & Rules", badge: "soon", enabled: false },
];

export function Sidebar({ active, nextSync }: { active: NavKey; nextSync?: string }) {
  return (
    <aside className="flex w-60 shrink-0 flex-col gap-8 border-r border-[#E4E8EC] bg-[#F4F6F8] px-5 py-7">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center bg-[#0B1E36]">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 12 L8 3 L14 12 L11 12 L8 7.5 L5 12 Z" fill="#FFFFFF" />
            </svg>
          </div>
          <span className="text-[15px] font-bold tracking-tight">Aerocav</span>
        </div>
        <span className="pl-9 text-[11px] font-semibold tracking-[0.08em] text-[#8C99AB] uppercase">
          Pricing Intel
        </span>
      </div>

      <nav className="flex flex-col gap-0.5">
        <span className="px-3 pb-2 text-[10px] font-semibold tracking-[0.1em] text-[#8C99AB] uppercase">
          Workspace
        </span>
        {items.map((it) => {
          const isActive = it.key === active;
          const base = "flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium";
          if (!it.enabled) {
            return (
              <span key={it.key} className={`${base} cursor-not-allowed text-[#8C99AB]/70`}>
                {it.label}
                {it.badge && (
                  <span className="ml-auto rounded-full bg-[#E4E8EC] px-2 py-0.5 text-[10px] font-semibold text-[#5A6B80]">
                    {it.badge}
                  </span>
                )}
              </span>
            );
          }
          return (
            <Link
              key={it.key}
              href={it.href}
              className={
                isActive
                  ? `${base} bg-[#0B1E36] text-white`
                  : `${base} text-[#5A6B80] hover:bg-white`
              }
            >
              {it.label}
            </Link>
          );
        })}
        <div className="my-3 h-px bg-[#E4E8EC]" />
        <Link
          href="/upload"
          className={
            active === "upload"
              ? "flex items-center gap-3 rounded-md bg-[#0B1E36] px-3 py-2.5 text-[13px] font-medium text-white"
              : "flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium text-[#5A6B80] hover:bg-white"
          }
        >
          Upload .xlsx
        </Link>
      </nav>

      <div className="mt-auto flex flex-col gap-3.5 rounded-lg border border-[#E4E8EC] bg-white p-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] font-semibold tracking-[0.1em] text-[#8C99AB] uppercase">
            Next sync
          </span>
          <span className="font-mono text-[13px] font-medium text-[#0B1E36]">
            {nextSync ?? "Mon · 09:00"}
          </span>
          <span className="text-[11px] text-[#8C99AB]">Claude Code + Chrome MCP</span>
        </div>
      </div>
    </aside>
  );
}
