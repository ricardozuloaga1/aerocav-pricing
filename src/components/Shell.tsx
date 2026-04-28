import { Sidebar } from "./Sidebar";

type NavKey = "overview" | "matrix" | "routes" | "carriers" | "opportunities" | "surcharges" | "upload";

export function Shell({ active, children }: { active: NavKey; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar active={active} />
      <main className="flex min-w-0 flex-1 flex-col">{children}</main>
    </div>
  );
}
