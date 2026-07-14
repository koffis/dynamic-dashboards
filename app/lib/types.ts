// Shared widget contract types — no runtime deps, safe to import from client code.
// Mirrors the Python pipeline's schemas.py (v1.0.0).

export type WidgetSource = "deterministic" | "llm" | "hybrid";

export interface Widget {
  id: string;
  type: string;
  title: string;
  source: WidgetSource;
  x: string | null;
  series: string[];
  data: Record<string, unknown>[];
  meta: Record<string, unknown>;
  schema_version: string;
}

export interface WidgetIndex {
  schema_version: string;
  enriched: boolean;
  widget_count: number;
  widgets: { id: string; type: string; title: string; source: WidgetSource }[];
}
