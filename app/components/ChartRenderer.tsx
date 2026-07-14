"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ResponsiveContainer, AreaChart, Area, LineChart, Line, BarChart, Bar,
  ScatterChart, Scatter, ZAxis, PieChart, Pie, Cell, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Treemap, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ReferenceLine,
} from "recharts";
import type { Widget } from "../lib/types";
import { colorForSeries, prettify, shortContact, num } from "../lib/viz";

// Colors are CSS custom properties (globals.css). They resolve in SVG
// presentation attributes in every current browser, so light/dark theming is
// automatic — no JS. Only the heatmap needs real hex (it interpolates), so it
// alone reads computed values via useHex().
const GRID = "var(--grid)";
const AXIS = "var(--axis)";
const MUTED = "var(--text-muted)";
const SURFACE = "var(--surface-1)";
const HAIRLINE = "1px solid var(--hairline)";
const H = 260;
const axisTick = { fontSize: 11, fill: MUTED };

type Row = Record<string, unknown>;

/** True only after client mount — ResponsiveContainer needs a measured width. */
const noopSubscribe = () => () => {};
function useMounted() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** Resolve one CSS var to a hex string, re-reading on color-scheme change. */
function useHex(cssVar: string): string {
  const [hex, setHex] = useState("#888888");
  useEffect(() => {
    const read = () =>
      setHex(getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim() || "#888888");
    read();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, [cssVar]);
  return hex;
}

// --------------------------------------------------------------------------
// shared chrome
// --------------------------------------------------------------------------
function Grid({ horizontal = true }: { horizontal?: boolean }) {
  return <CartesianGrid stroke={GRID} vertical={!horizontal} horizontal={horizontal} />;
}

const legendFmt = (v: string) => (
  <span style={{ color: "var(--text-secondary)", fontSize: 11 }}>{prettify(v)}</span>
);

const catKey = (w: Widget): string =>
  w.x ?? Object.keys(w.data[0] ?? {}).find((k) => !w.series.includes(k)) ?? "name";

function tipBox(children: React.ReactNode) {
  return (
    <div style={{ background: SURFACE, border: HAIRLINE, borderRadius: 8, padding: "8px 10px", fontSize: 12, color: "var(--text-primary)", boxShadow: "0 4px 16px rgba(0,0,0,0.12)" }}>
      {children}
    </div>
  );
}

type TipEntry = { name?: string | number; value?: unknown; color?: string; payload?: Row };
function SeriesTooltip({ active, payload, label, nameFmt, valFmt }: {
  active?: boolean; payload?: readonly TipEntry[]; label?: unknown;
  nameFmt?: (s: string) => string; valFmt?: (v: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return tipBox(
    <>
      {label !== undefined && label !== "" && (
        <div style={{ color: "var(--text-secondary)", marginBottom: 4, fontWeight: 600 }}>{String(label)}</div>
      )}
      {payload.map((p, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: p.color, display: "inline-block" }} />
          <span style={{ color: "var(--text-secondary)" }}>{(nameFmt ?? prettify)(String(p.name))}</span>
          <span style={{ marginLeft: "auto", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
            {(valFmt ?? ((v) => v.toLocaleString()))(num(p.value))}
          </span>
        </div>
      ))}
    </>
  );
}

// --------------------------------------------------------------------------
// dispatch
// --------------------------------------------------------------------------
export default function ChartRenderer({ widget }: { widget: Widget }) {
  const mounted = useMounted();
  if (!mounted) return <div style={{ height: H }} />;
  if (!widget.data?.length) return <Empty />;

  switch (widget.type) {
    case "area": return <AreaChartView w={widget} />;
    case "stacked_area": return <StackedAreaView w={widget} expand={false} />;
    case "percent_area": return <StackedAreaView w={widget} expand />;
    case "line": return <LineChartView w={widget} />;
    case "bar": return <BarChartView w={widget} stacked={false} />;
    case "stacked_bar": return <BarChartView w={widget} stacked />;
    case "pie": return <PieView w={widget} donut={false} />;
    case "donut": return <PieView w={widget} donut />;
    case "bubble": return <BubbleView w={widget} />;
    case "population_pyramid": return <PyramidView w={widget} />;
    case "heatmap": return <Heatmap w={widget} />;
    case "timeline": return <TimelineView w={widget} />;
    case "treemap": return <TreemapView w={widget} />;
    case "radar": return <RadarView w={widget} />;
    default: return <Empty label={`No renderer for "${widget.type}"`} />;
  }
}

function Empty({ label = "No data" }: { label?: string }) {
  return (
    <div style={{ height: H, display: "flex", alignItems: "center", justifyContent: "center", color: MUTED, fontSize: 13 }}>
      {label}
    </div>
  );
}

// --------------------------------------------------------------------------
// area / time series
// --------------------------------------------------------------------------
function AreaChartView({ w }: { w: Widget }) {
  const key = w.series[0];
  const color = colorForSeries(key, 0);
  const id = `grad-${w.id}`;
  return (
    <ResponsiveContainer width="100%" height={H}>
      <AreaChart data={w.data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <Grid />
        <XAxis dataKey={w.x!} tick={axisTick} tickLine={false} axisLine={{ stroke: AXIS }} minTickGap={20} />
        <YAxis tick={axisTick} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
        <Tooltip content={(p) => <SeriesTooltip {...p} />} cursor={{ stroke: AXIS }} />
        <Area type="monotone" dataKey={key} stroke={color} strokeWidth={2} fill={`url(#${id})`} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function StackedAreaView({ w, expand }: { w: Widget; expand: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={H}>
      <AreaChart data={w.data} stackOffset={expand ? "expand" : "none"} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
        <Grid />
        <XAxis dataKey={w.x!} tick={axisTick} tickLine={false} axisLine={{ stroke: AXIS }} minTickGap={20} />
        <YAxis tick={axisTick} tickLine={false} axisLine={false} width={expand ? 40 : 36}
          domain={expand ? [0, 1] : undefined} allowDecimals={false}
          tickFormatter={expand ? (v) => `${Math.round(v * 100)}%` : undefined} />
        <Tooltip content={(p) => <SeriesTooltip {...p} />} />
        <Legend formatter={legendFmt} iconType="circle" iconSize={8} />
        {w.series.map((s, i) => (
          <Area key={s} type="monotone" dataKey={s} stackId="a" stroke={colorForSeries(s, i)}
            strokeWidth={1} fill={colorForSeries(s, i)} fillOpacity={0.7} isAnimationActive={false} />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

function LineChartView({ w }: { w: Widget }) {
  return (
    <ResponsiveContainer width="100%" height={H}>
      <LineChart data={w.data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
        <Grid />
        <XAxis dataKey={w.x!} tick={axisTick} tickLine={false} axisLine={{ stroke: AXIS }} minTickGap={20} />
        <YAxis tick={axisTick} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
        <Tooltip content={(p) => <SeriesTooltip {...p} />} cursor={{ stroke: AXIS }} />
        {w.series.length > 1 && <Legend formatter={legendFmt} iconType="plainline" iconSize={12} />}
        {w.series.map((s, i) => (
          <Line key={s} type="monotone" dataKey={s} stroke={colorForSeries(s, i)} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

// --------------------------------------------------------------------------
// bar / stacked bar — horizontal layout is DERIVED from label length, not id
// --------------------------------------------------------------------------
function BarChartView({ w, stacked }: { w: Widget; stacked: boolean }) {
  const key = catKey(w);
  const cats = w.data.map((r) => String(r[key] ?? ""));
  const maxLabel = cats.reduce((m, c) => Math.max(m, c.length), 0);
  const horizontal = !stacked && maxLabel > 9;   // long labels read better horizontally
  const height = horizontal ? Math.max(H, w.data.length * 26 + 40) : H;
  const single = w.series.length === 1;
  const longCat = key === "domain" || key.includes("contact");

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={w.data} layout={horizontal ? "vertical" : "horizontal"}
        margin={{ top: 8, right: 16, left: horizontal ? 8 : 4, bottom: 4 }}>
        <CartesianGrid stroke={GRID} vertical={horizontal} horizontal={!horizontal} />
        {horizontal ? (
          <>
            <XAxis type="number" tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
            <YAxis type="category" dataKey={key} tick={axisTick} tickLine={false} axisLine={{ stroke: AXIS }} width={140}
              tickFormatter={(v) => (longCat ? shortContact(String(v)) : prettify(String(v)))} />
          </>
        ) : (
          <>
            <XAxis dataKey={key} type="category" tick={axisTick} tickLine={false} axisLine={{ stroke: AXIS }}
              interval={0} tickFormatter={(v) => prettify(String(v))} />
            <YAxis tick={axisTick} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
          </>
        )}
        <Tooltip content={(p) => <SeriesTooltip {...p} />} cursor={{ fill: GRID, opacity: 0.4 }} />
        {!single && <Legend formatter={legendFmt} iconType="circle" iconSize={8} />}
        {w.series.map((s, i) => (
          <Bar key={s} dataKey={s} stackId={stacked ? "a" : undefined} fill={colorForSeries(s, i)}
            radius={horizontal ? [0, 3, 3, 0] : [3, 3, 0, 0]} maxBarSize={horizontal ? 18 : 42} isAnimationActive={false} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

// --------------------------------------------------------------------------
// pie / donut  (animation off — an animating pie is a partial arc mid-sweep)
// --------------------------------------------------------------------------
function PieView({ w, donut }: { w: Widget; donut: boolean }) {
  const nameKey = catKey(w);
  return (
    <ResponsiveContainer width="100%" height={H}>
      <PieChart>
        <Pie data={w.data} dataKey="count" nameKey={nameKey} cx="50%" cy="50%"
          startAngle={90} endAngle={-270} minAngle={2} isAnimationActive={false}
          innerRadius={donut ? 52 : 0} outerRadius={88} strokeWidth={2} stroke={SURFACE}>
          {w.data.map((row, i) => <Cell key={i} fill={colorForSeries(String(row[nameKey]), i)} />)}
        </Pie>
        <Tooltip content={(p) => <SeriesTooltip {...p} nameFmt={prettify} />} />
        <Legend formatter={legendFmt} iconType="circle" iconSize={8} />
      </PieChart>
    </ResponsiveContainer>
  );
}

// --------------------------------------------------------------------------
// bubble (reciprocity) — diagonal reference derived from data extent
// --------------------------------------------------------------------------
function BubbleView({ w }: { w: Widget }) {
  const maxV = w.data.reduce((m, r) => Math.max(m, num(r.received), num(r.sent)), 0);
  return (
    <ResponsiveContainer width="100%" height={H + 20}>
      <ScatterChart margin={{ top: 12, right: 20, left: 4, bottom: 16 }}>
        <Grid />
        <XAxis type="number" dataKey="received" name="Received" tick={axisTick} tickLine={false} axisLine={{ stroke: AXIS }}
          label={{ value: "Received", position: "insideBottom", offset: -8, fill: MUTED, fontSize: 11 }} />
        <YAxis type="number" dataKey="sent" name="Sent" tick={axisTick} tickLine={false} axisLine={false} width={32}
          label={{ value: "Sent", angle: -90, position: "insideLeft", fill: MUTED, fontSize: 11 }} />
        <ZAxis type="number" dataKey="total" range={[60, 520]} name="Total" />
        <ReferenceLine ifOverflow="extendDomain" segment={[{ x: 0, y: 0 }, { x: maxV, y: maxV }]} stroke={AXIS} strokeDasharray="4 4" />
        <Tooltip cursor={{ strokeDasharray: "3 3" }} content={({ active, payload }) => {
          if (!active || !payload?.length) return null;
          const d = payload[0].payload as Row;
          return tipBox(<>
            <div style={{ fontWeight: 600, marginBottom: 2 }}>{String(d.contact)}</div>
            <div style={{ color: "var(--text-secondary)" }}>received {num(d.received)} · sent {num(d.sent)}</div>
          </>);
        }} />
        <Scatter data={w.data} fill={colorForSeries("sent", 0)} fillOpacity={0.7} stroke={SURFACE} strokeWidth={1.5} isAnimationActive={false} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

// --------------------------------------------------------------------------
// population pyramid (sent left / received right)
// --------------------------------------------------------------------------
function PyramidView({ w }: { w: Widget }) {
  const data = w.data.map((r) => ({
    contact: shortContact(String(r.contact)), _full: String(r.contact),
    sentNeg: -num(r.sent), sent: num(r.sent), received: num(r.received),
  }));
  const height = Math.max(H, data.length * 26 + 40);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" stackOffset="sign" margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" tick={axisTick} tickLine={false} axisLine={false} tickFormatter={(v) => String(Math.abs(v))} />
        <YAxis type="category" dataKey="contact" tick={axisTick} tickLine={false} axisLine={{ stroke: AXIS }} width={140} />
        <ReferenceLine x={0} stroke={AXIS} />
        <Tooltip content={({ active, payload }) => {
          if (!active || !payload?.length) return null;
          const d = payload[0].payload as Row;
          return tipBox(<>
            <div style={{ fontWeight: 600, marginBottom: 2 }}>{String(d._full)}</div>
            <div style={{ color: "var(--text-secondary)" }}>sent {num(d.sent)} · received {num(d.received)}</div>
          </>);
        }} />
        <Legend formatter={legendFmt} iconType="circle" iconSize={8} />
        <Bar dataKey="sentNeg" name="sent" stackId="a" fill={colorForSeries("sent", 0)} radius={[3, 0, 0, 3]} maxBarSize={18} isAnimationActive={false} />
        <Bar dataKey="received" name="received" stackId="a" fill={colorForSeries("received", 1)} radius={[0, 3, 3, 0]} maxBarSize={18} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// --------------------------------------------------------------------------
// heatmap (weekday x hour) — bespoke HTML grid, sequential blue by count.
// Weekday order is taken from the data (not assumed), then a canonical sort.
// --------------------------------------------------------------------------
const WD_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function Heatmap({ w }: { w: Widget }) {
  const lo = useHex("--seq-lo"), hi = useHex("--seq-hi");
  const cells = new Map<string, number>();
  const days = new Set<string>();
  const hours = new Set<number>();
  let max = 0;
  for (const r of w.data) {
    const d = String(r.weekday), h = num(r.hour), c = num(r.count);
    cells.set(`${d}-${h}`, c); days.add(d); hours.add(h);
    if (c > max) max = c;
  }
  const dayList = WD_ORDER.filter((d) => days.has(d)).concat([...days].filter((d) => !WD_ORDER.includes(d)));
  const hourList = [...hours].sort((a, b) => a - b);
  const color = (c: number) => (c === 0 ? SURFACE : mix(lo, hi, 0.15 + 0.85 * (c / (max || 1))));
  return (
    <div style={{ height: H, overflowX: "auto", paddingTop: 6 }}>
      <div style={{ display: "grid", gridTemplateColumns: `34px repeat(${hourList.length}, 1fr)`, gap: 2, minWidth: 560 }}>
        <div />
        {hourList.map((h) => (
          <div key={h} style={{ fontSize: 9, color: MUTED, textAlign: "center" }}>{h % 3 === 0 ? h : ""}</div>
        ))}
        {dayList.map((d) => (
          <HeatRow key={d} d={d} hours={hourList} color={color} cells={cells} />
        ))}
      </div>
    </div>
  );
}
function HeatRow({ d, hours, color, cells }: { d: string; hours: number[]; color: (c: number) => string; cells: Map<string, number> }) {
  return (
    <>
      <div style={{ fontSize: 10, color: MUTED, display: "flex", alignItems: "center" }}>{d}</div>
      {hours.map((h) => {
        const c = cells.get(`${d}-${h}`) ?? 0;
        return <div key={h} title={`${d} ${h}:00 — ${c}`} style={{ aspectRatio: "1", borderRadius: 2, background: color(c), minHeight: 14 }} />;
      })}
    </>
  );
}
function mix(a: string, b: string, t: number): string {
  const pa = hex(a), pb = hex(b);
  if (!pa || !pb) return b;
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function hex(h: string): [number, number, number] | null {
  const m = h.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// --------------------------------------------------------------------------
// timeline (thread spans) — floating bars over real time
// --------------------------------------------------------------------------
const DAY = 86_400_000;
function TimelineView({ w }: { w: Widget }) {
  const parsed = w.data
    .map((r) => ({ label: String(r.label || r.thread_id), s: Date.parse(String(r.start)), e: Date.parse(String(r.end)), count: num(r.count) }))
    .filter((r) => !isNaN(r.s) && !isNaN(r.e));
  if (!parsed.length) return <Empty />;
  const min = Math.min(...parsed.map((r) => r.s));
  const max = Math.max(...parsed.map((r) => r.e));
  const span = Math.max((max - min) / DAY, 1);
  const rows = parsed.map((r) => ({
    label: r.label.length > 30 ? r.label.slice(0, 29) + "…" : r.label,
    offset: (r.s - min) / DAY, duration: Math.max((r.e - r.s) / DAY, span * 0.008), count: r.count,
    startISO: new Date(r.s).toISOString().slice(0, 10), endISO: new Date(r.e).toISOString().slice(0, 10),
  }));
  const height = Math.max(H, rows.length * 24 + 40);
  const fmt = (v: number) => new Date(min + v * DAY).toISOString().slice(0, 7);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" domain={[0, span]} tick={axisTick} tickLine={false} axisLine={{ stroke: AXIS }} tickFormatter={fmt} />
        <YAxis type="category" dataKey="label" tick={{ fontSize: 10, fill: MUTED }} tickLine={false} axisLine={{ stroke: AXIS }} width={180} />
        <Tooltip content={({ active, payload }) => {
          if (!active || !payload?.length) return null;
          const d = payload[0].payload as Row;
          return tipBox(<>
            <div style={{ fontWeight: 600, marginBottom: 2 }}>{String(d.label)}</div>
            <div style={{ color: "var(--text-secondary)" }}>{String(d.startISO)} → {String(d.endISO)} · {num(d.count)} msgs</div>
          </>);
        }} />
        <Bar dataKey="offset" stackId="a" fill="transparent" isAnimationActive={false} />
        <Bar dataKey="duration" stackId="a" fill={colorForSeries("sent", 0)} radius={[3, 3, 3, 3]} maxBarSize={12} minPointSize={3} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// --------------------------------------------------------------------------
// treemap (category > domain)
// --------------------------------------------------------------------------
function TreemapView({ w }: { w: Widget }) {
  const palette = w.data.map((row, i) => colorForSeries(String(row.name), i));
  const data = w.data.map((d, i) => ({
    name: prettify(String(d.name)), _i: i,
    children: (d.children as Row[] | undefined)?.map((c) => ({ name: String(c.name), size: num(c.size), _i: i })) ?? [],
  }));
  return (
    <ResponsiveContainer width="100%" height={H}>
      <Treemap data={data} dataKey="size" stroke={SURFACE} isAnimationActive={false} content={<TreemapCell palette={palette} />}>
        <Tooltip content={({ active, payload }) => {
          if (!active || !payload?.length) return null;
          const d = payload[0].payload as Row;
          return tipBox(<><span style={{ fontWeight: 600 }}>{String(d.name)}</span>{d.size ? ` · ${num(d.size)}` : ""}</>);
        }} />
      </Treemap>
    </ResponsiveContainer>
  );
}
function TreemapCell(props: {
  x?: number; y?: number; width?: number; height?: number; name?: string; _i?: number; root?: { _i?: number }; palette: string[];
}) {
  const { x = 0, y = 0, width = 0, height = 0, name = "", palette } = props;
  const idx = props._i ?? props.root?._i ?? 0;
  const fill = palette[idx % palette.length] ?? "var(--series-1)";
  const show = width > 46 && height > 18;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={fill} stroke={SURFACE} strokeWidth={2} />
      {show && (
        <text x={x + 5} y={y + 15} fill="#fff" fontSize={11} style={{ pointerEvents: "none" }}>
          {name.length > width / 7 ? name.slice(0, Math.max(1, Math.floor(width / 7))) + "…" : name}
        </text>
      )}
    </g>
  );
}

// --------------------------------------------------------------------------
// radar (relationship profiles)
// --------------------------------------------------------------------------
function RadarView({ w }: { w: Widget }) {
  const contacts = (w.meta.contacts as string[] | undefined) ?? [];
  const rows = w.data.map((r) => {
    const scores = (r.scores as Record<string, number>) ?? {};
    const o: Row = { axis: prettify(String(r.axis)) };
    contacts.forEach((c) => (o[c] = scores[c] ?? 0));
    return o;
  });
  return (
    <ResponsiveContainer width="100%" height={H + 20}>
      <RadarChart data={rows} outerRadius="72%">
        <PolarGrid stroke={GRID} />
        <PolarAngleAxis dataKey="axis" tick={{ fontSize: 10, fill: MUTED }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Tooltip content={(p) => <SeriesTooltip {...p} nameFmt={shortContact} />} />
        <Legend formatter={(v) => <span style={{ color: "var(--text-secondary)", fontSize: 11 }}>{shortContact(String(v))}</span>} iconType="circle" iconSize={8} />
        {contacts.map((c, i) => (
          <Radar key={c} name={c} dataKey={c} stroke={colorForSeries(c, i)} fill={colorForSeries(c, i)} fillOpacity={0.12} strokeWidth={2} isAnimationActive={false} />
        ))}
      </RadarChart>
    </ResponsiveContainer>
  );
}
