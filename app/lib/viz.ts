// Client-safe visualization helpers: color assignment, labels, formatting.
// Colors are CSS custom properties (defined in globals.css) so light/dark theming
// lives in one place and SVG marks resolve them via var().

/** Categorical slots — fixed order, never cycled (dataviz non-negotiable). */
export const SERIES_VARS = [
  "var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)",
  "var(--series-5)", "var(--series-6)", "var(--series-7)", "var(--series-8)",
];

/** Semantic overrides: some series keys carry meaning, not just identity. */
const SEMANTIC: Record<string, string> = {
  signal: "var(--signal)",
  noise: "var(--noise)",
  sent: "var(--series-1)",
  received: "var(--series-2)",
  read: "var(--series-2)",
  unread: "var(--series-6)",
  awaiting_you: "var(--status-critical)",
  awaiting_them: "var(--series-3)",
  no_action: "var(--noise)",
  // sensitivity categories
  pii_personal: "var(--series-6)",
  financial: "var(--series-3)",
  legal: "var(--series-5)",
  credentials: "var(--series-8)",
  confidential: "var(--series-1)",
};

export function colorForSeries(key: string, index: number): string {
  return SEMANTIC[key] ?? SERIES_VARS[index % SERIES_VARS.length];
}

/** snake_case / enum key -> "Title Case" label. */
export function prettify(s: string): string {
  return s
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Shorten an email/contact for axis labels: keep local part, dim the domain. */
export function shortContact(addr: string): string {
  if (!addr.includes("@")) return addr;
  const [local, domain] = addr.split("@");
  return local.length > 18 ? local.slice(0, 17) + "…" : `${local}@${domain.split(".")[0]}`;
}

export const num = (v: unknown): number =>
  typeof v === "number" ? v : Number(v) || 0;
