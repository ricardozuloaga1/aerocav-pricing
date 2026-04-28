// Shared formatters + the maritime color scale from the Paper designs.

export const palette = {
  ground: "#FFFFFF",
  fog: "#F4F6F8",
  haze: "#E4E8EC",
  ink: "#0B1E36",
  slate: "#5A6B80",
  paleSlate: "#8C99AB",
  cheap: "#2E7D5C",
  cheapSoft: "#EAF4EE",
  premium: "#B6552B",
  premiumSoft: "#FBEFE3",
  premiumDeep: "#8A3F1F",
  ochre: "#E8C77A",
} as const;

// Bucket a $/kg value into a maritime color band. Used for heatmap cells.
export function priceBand(usdPerKg: number | null | undefined) {
  if (usdPerKg == null) return { bg: palette.fog, ink: palette.paleSlate, label: "n/a" };
  if (usdPerKg < 1.5) return { bg: "#DCEFE3", ink: "#1F5E42", label: "cheap" };
  if (usdPerKg < 2.0) return { bg: palette.cheapSoft, ink: palette.cheap, label: "cheap" };
  if (usdPerKg < 2.5) return { bg: palette.fog, ink: palette.ink, label: "neutral" };
  if (usdPerKg < 3.0) return { bg: "#F8E6D6", ink: palette.premium, label: "warm" };
  if (usdPerKg < 4.0) return { bg: "#F2C4A6", ink: palette.premiumDeep, label: "premium" };
  return { bg: "#E89B6E", ink: "#4D2410", label: "premium" };
}

export function formatUsd(n: number | null | undefined, opts?: { precision?: number }) {
  if (n == null) return "—";
  const p = opts?.precision ?? 2;
  return `$${n.toFixed(p)}`;
}

export function formatBs(n: number | null | undefined) {
  if (n == null) return "—";
  return `Bs ${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
}
