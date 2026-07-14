import { promises as fs } from "fs";
import path from "path";
import type { Widget, WidgetIndex } from "./types";

export type { Widget, WidgetIndex, WidgetSource } from "./types";

// Override with WIDGETS_DIR to point at any generated set (absolute or cwd-relative).
const WIDGETS_DIR = process.env.WIDGETS_DIR
  ? path.resolve(process.cwd(), process.env.WIDGETS_DIR)
  : path.join(process.cwd(), "app", "data", "widgets");

const EMPTY_INDEX: WidgetIndex = {
  schema_version: "0", enriched: false, widget_count: 0, widgets: [],
};

/**
 * Read the generated widget files (server-only). Order follows index.json.
 * Missing dir / files degrade to an empty set so the page renders an empty
 * state instead of crashing — the data is generated, not committed.
 */
export async function loadWidgets(): Promise<{ index: WidgetIndex; widgets: Widget[] }> {
  let index: WidgetIndex;
  try {
    index = JSON.parse(await fs.readFile(path.join(WIDGETS_DIR, "index.json"), "utf8"));
  } catch {
    return { index: EMPTY_INDEX, widgets: [] };
  }
  const settled = await Promise.allSettled(
    index.widgets.map(async (w) =>
      JSON.parse(await fs.readFile(path.join(WIDGETS_DIR, `${w.id}.json`), "utf8")) as Widget
    )
  );
  const widgets = settled
    .filter((r): r is PromiseFulfilledResult<Widget> => r.status === "fulfilled")
    .map((r) => r.value);
  return { index, widgets };
}
