import Link from "next/link";
import { loadWidgets } from "./lib/widgets";
import WidgetGrid from "./components/WidgetGrid";

const navLink = {
  fontSize: 13, color: "var(--text-secondary)", textDecoration: "none",
  border: "1px solid var(--hairline)", borderRadius: 999, padding: "5px 12px",
} as const;

export default async function Home() {
  const { index, widgets } = await loadWidgets();

  if (!widgets.length) {
    return (
      <main style={{ maxWidth: 1280, margin: "0 auto", padding: "40px 24px", width: "100%" }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: "var(--text-primary)" }}>Inbox Intelligence</h1>
        <p style={{ fontSize: 14, color: "var(--text-secondary)", marginTop: 12 }}>
          No pre-generated widgets found. <Link href="/upload" style={{ color: "var(--series-1)" }}>Upload a Gmail export</Link>{" "}
          to build them in your browser, or generate them into <code>app/data/widgets/</code> (or set{" "}
          <code>WIDGETS_DIR</code>). The design mock is at <Link href="/mock" style={{ color: "var(--series-1)" }}>/mock</Link>.
        </p>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 1280, margin: "0 auto", padding: "40px 24px 80px", width: "100%" }}>
      <header style={{ marginBottom: 28, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.4, margin: 0, color: "var(--text-primary)" }}>
            Inbox Intelligence
          </h1>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: "6px 0 0" }}>
            {index.widget_count} widgets from a Gmail export · schema v{index.schema_version} ·{" "}
            {index.enriched ? "LLM-enriched" : "deterministic + keyword fallbacks"}
          </p>
        </div>
        <nav style={{ display: "flex", gap: 8 }}>
          <Link href="/upload" style={navLink}>Upload JSON →</Link>
          <Link href="/mock" style={navLink}>Design mock →</Link>
        </nav>
      </header>

      <WidgetGrid widgets={widgets} />
    </main>
  );
}
