import type { Widget } from "../lib/types";
import WidgetCard from "./WidgetCard";

// Chart forms that read better across the full width — derived from the widget's
// type, so any new time-series/timeline widget lands wide with no per-id list.
const WIDE_TYPES = new Set(["area", "stacked_area", "percent_area", "line", "heatmap", "timeline"]);

export default function WidgetGrid({ widgets }: { widgets: Widget[] }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
        gap: 16,
        alignItems: "start",
      }}
    >
      {widgets.map((w) => (
        <div key={w.id} style={{ gridColumn: WIDE_TYPES.has(w.type) ? "1 / -1" : "auto" }}>
          <WidgetCard widget={w} />
        </div>
      ))}
    </div>
  );
}
