import type { Widget } from "../lib/types";
import ChartRenderer from "./ChartRenderer";

const SOURCE_LABEL: Record<string, { text: string; color: string }> = {
  deterministic: { text: "exact", color: "var(--status-good)" },
  hybrid: { text: "hybrid", color: "var(--series-3)" },
  llm: { text: "llm", color: "var(--series-5)" },
};

/** subtitle / caveat pulled from the widget's meta, when present. */
function metaNote(w: Widget): string | null {
  const m = w.meta || {};
  if (m.method === "keyword_fallback") return "keyword fallback — run --enrich for model labels";
  if (typeof m.total === "number") return `${m.total.toLocaleString()} emails`;
  if (typeof m.top === "number") return `top ${m.top}`;
  return null;
}

export default function WidgetCard({ widget }: { widget: Widget }) {
  const badge = SOURCE_LABEL[widget.source] ?? SOURCE_LABEL.deterministic;
  const note = metaNote(widget);
  return (
    <section
      style={{
        background: "var(--surface-1)",
        border: "1px solid var(--hairline)",
        borderRadius: 14,
        padding: "16px 16px 8px",
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
      }}
    >
      <header style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 10 }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)", lineHeight: 1.3, margin: 0 }}>
            {widget.title}
          </h2>
          {note && (
            <p style={{ fontSize: 11, color: "var(--text-muted)", margin: "3px 0 0" }}>{note}</p>
          )}
        </div>
        <span
          style={{
            flexShrink: 0,
            fontSize: 10,
            fontWeight: 600,
            letterSpacing: 0.3,
            textTransform: "uppercase",
            color: badge.color,
            border: `1px solid ${badge.color}`,
            borderRadius: 999,
            padding: "1px 7px",
            opacity: 0.9,
          }}
        >
          {badge.text}
        </span>
      </header>
      <ChartRenderer widget={widget} />
    </section>
  );
}
