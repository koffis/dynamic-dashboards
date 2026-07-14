"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { buildWidgets } from "../lib/pipeline";
import type { Widget } from "../lib/types";
import WidgetGrid from "../components/WidgetGrid";

type State =
  | { status: "idle" }
  | { status: "loading"; name: string }
  | { status: "ready"; name: string; widgets: Widget[] }
  | { status: "error"; name: string; message: string };

export default function UploadPage() {
  const [state, setState] = useState<State>({ status: "idle" });
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (!file) return;
    setState({ status: "loading", name: file.name });
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(String(reader.result));
        const widgets = buildWidgets(payload);
        setState({ status: "ready", name: file.name, widgets });
      } catch (e) {
        setState({ status: "error", name: file.name, message: e instanceof Error ? e.message : "Could not parse file." });
      }
    };
    reader.onerror = () => setState({ status: "error", name: file.name, message: "Could not read file." });
    reader.readAsText(file);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  }, [handleFile]);

  return (
    <main style={{ maxWidth: 1280, margin: "0 auto", padding: "40px 24px 80px", width: "100%" }}>
      <header style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.4, margin: 0, color: "var(--text-primary)" }}>
            Upload a Gmail export
          </h1>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: "6px 0 0" }}>
            Drop a raw Gmail JSON (an <code>emails</code> or <code>threads</code> export). Everything is
            processed in your browser — nothing is uploaded to a server.
          </p>
        </div>
        <Link href="/" style={{ fontSize: 13, color: "var(--text-secondary)", textDecoration: "none", border: "1px solid var(--hairline)", borderRadius: 999, padding: "5px 12px" }}>
          ← Home
        </Link>
      </header>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputRef.current?.click(); }}
        style={{
          border: `1.5px dashed ${dragging ? "var(--series-1)" : "var(--hairline)"}`,
          background: dragging ? "color-mix(in srgb, var(--series-1) 8%, var(--surface-1))" : "var(--surface-1)",
          borderRadius: 14, padding: "40px 24px", textAlign: "center", cursor: "pointer",
          transition: "border-color .15s, background .15s",
        }}
      >
        <input ref={inputRef} type="file" accept="application/json,.json" style={{ display: "none" }}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
        <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)" }}>
          {state.status === "loading" ? `Processing ${state.name}…` : "Drop JSON here, or click to choose a file"}
        </div>
        <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>
          Accepts the fixed Gmail export shape · builds all 20 widgets locally
        </div>
      </div>

      {state.status === "error" && (
        <div style={{ marginTop: 16, padding: "12px 16px", borderRadius: 10, border: "1px solid var(--status-critical)", color: "var(--status-critical)", fontSize: 13 }}>
          <strong>{state.name}</strong> — {state.message}
        </div>
      )}

      {state.status === "ready" && (
        <section style={{ marginTop: 24 }}>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", margin: "0 0 16px" }}>
            <strong style={{ color: "var(--text-primary)" }}>{state.name}</strong> · {state.widgets.length} widgets ·
            {" "}deterministic + keyword fallbacks (run the enrichment pass for model labels)
          </p>
          <WidgetGrid widgets={state.widgets} />
        </section>
      )}
    </main>
  );
}
