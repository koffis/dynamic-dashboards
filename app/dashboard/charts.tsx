"use client";
/* ============================================================
   PAM · Inbox analytics — chart components (Recharts)
   Each renders a ResponsiveContainer; parent panel sets height.
   Ported 1:1 from the design's dash-charts.jsx.
   ============================================================ */
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line, ComposedChart,
  PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis, Treemap, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, RadialBarChart, RadialBar,
  XAxis, YAxis, CartesianGrid, Tooltip, Brush, LabelList, ReferenceLine,
} from "recharts";
import { DASH as D, C, RAMP } from "./data";

/* eslint-disable @typescript-eslint/no-explicit-any */

/* ---- shared tooltip ---- */
export function Tip({ active, payload, label, unit, fmt }: any) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rc-tip">
      {label !== undefined && label !== "" && <div className="t-lab">{label}</div>}
      {payload.filter((p: any) => p.value != null && p.name !== "offset").map((p: any, i: number) => (
        <div className="t-row" key={i}>
          <span className="t-dot" style={{ background: p.color || p.fill || p.stroke }}></span>
          <span className="t-name">{p.name}</span>
          <span className="t-val">{fmt ? fmt(p.value) : (typeof p.value === "number" ? Math.abs(p.value).toLocaleString() : p.value)}{unit || ""}</span>
        </div>
      ))}
    </div>
  );
}
const axis = { tickLine: false, axisLine: false } as const;
const grid = <CartesianGrid stroke={C.grid} vertical={false} />;

/* 1 — Brush Bar: daily email volume, 264 pts */
export function BrushBar() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={D.daily} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        {grid}
        <XAxis dataKey="date" {...axis} interval={30} dy={4} />
        <YAxis {...axis} width={40} />
        <Tooltip content={<Tip />} cursor={{ fill: "rgba(177,107,255,.08)" }} />
        <Bar dataKey="vol" name="Emails" fill={C.violet} radius={[2, 2, 0, 0]} />
        <Brush dataKey="date" height={20} stroke={C.violetDim} fill="#141416" travellerWidth={8} y={0} startIndex={150} endIndex={200} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* 2 — Percent Area: signal vs noise share (100% stacked) */
export function PercentArea() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={D.months} stackOffset="expand" margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
        {grid}
        <XAxis dataKey="m" {...axis} dy={4} />
        <YAxis {...axis} width={40} tickFormatter={(v: number) => Math.round(v * 100) + "%"} />
        <Tooltip content={<Tip />} />
        <Area type="monotone" dataKey="noise" name="Automated" stackId="1" stroke={RAMP[3]} fill={RAMP[3]} fillOpacity={.5} />
        <Area type="monotone" dataKey="signal" name="Human-ish" stackId="1" stroke={C.violet} fill={C.violet} fillOpacity={.55} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* 3 — Stacked Area: volume by source category */
export function StackedArea() {
  const keys: [string, string, string][] = [["notion", "Notion", RAMP[0]], ["sentry", "Sentry", RAMP[1]], ["passright", "PassRight", RAMP[3]], ["internal", "Internal", RAMP[4]]];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={D.months} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
        {grid}
        <XAxis dataKey="m" {...axis} dy={4} />
        <YAxis {...axis} width={40} />
        <Tooltip content={<Tip />} />
        {keys.map(([k, n, c]) => (
          <Area key={k} type="monotone" dataKey={k} name={n} stackId="1" stroke={c} fill={c} fillOpacity={.5} />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* 4 — Biaxial Line: sent vs received */
export function BiaxialLine() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={D.months} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
        {grid}
        <XAxis dataKey="m" {...axis} dy={4} />
        <YAxis yAxisId="l" {...axis} width={36} />
        <YAxis yAxisId="r" orientation="right" {...axis} width={30} />
        <Tooltip content={<Tip />} />
        <Line yAxisId="l" type="monotone" dataKey="recv" name="Received" stroke={RAMP[3]} strokeWidth={2} dot={false} />
        <Line yAxisId="r" type="monotone" dataKey="sent" name="Sent" stroke={C.violet} strokeWidth={2} dot={{ r: 2.5, fill: C.violet }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/* 5 — Simple Bar: activity by weekday */
export function WeekdayBar() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={D.weekday} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
        {grid}
        <XAxis dataKey="day" {...axis} dy={4} />
        <YAxis {...axis} width={40} />
        <Tooltip content={<Tip />} cursor={{ fill: "rgba(177,107,255,.08)" }} />
        <Bar dataKey="count" name="Emails" radius={[3, 3, 0, 0]} maxBarSize={44}>
          {D.weekday.map((d, i) => <Cell key={i} fill={i < 5 ? C.violet : RAMP[3]} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* 6 — Scatter heatmap: weekday × hour */
export function HeatScatter() {
  const max = Math.max(...D.heat.map(h => h.count));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 8, right: 10, left: -6, bottom: 0 }}>
        <XAxis type="number" dataKey="hour" domain={[-0.5, 23.5]} ticks={[0, 4, 8, 12, 16, 20]} {...axis} tickFormatter={(h: number) => h + "h"} dy={4} />
        <YAxis type="number" dataKey="day" domain={[-0.5, 6.5]} ticks={[0, 1, 2, 3, 4, 5, 6]} {...axis} width={36}
          tickFormatter={(d: number) => D.WD[6 - d]} />
        <ZAxis type="number" dataKey="count" range={[6, 240]} />
        <Tooltip content={<Tip />} cursor={{ strokeDasharray: "3 3", stroke: C.muted3 }} />
        <Scatter data={D.heat} shape="square">
          {D.heat.map((h, i) => (
            <Cell key={i} fill={C.violet} fillOpacity={0.08 + 0.92 * (h.count / max)} />
          ))}
        </Scatter>
      </ScatterChart>
    </ResponsiveContainer>
  );
}

/* 7 — Horizontal Bar: top sender domains */
export function DomainBar() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={D.domains} layout="vertical" margin={{ top: 4, right: 30, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={C.grid} horizontal={false} />
        <XAxis type="number" {...axis} />
        <YAxis type="category" dataKey="name" {...axis} width={98} tick={{ fontSize: 11 }} />
        <Tooltip content={<Tip />} cursor={{ fill: "rgba(177,107,255,.08)" }} />
        <Bar dataKey="count" name="Emails" radius={[0, 3, 3, 0]} maxBarSize={16}>
          {D.domains.map((d, i) => <Cell key={i} fill={i < 2 ? C.violet : RAMP[3]} />)}
          <LabelList dataKey="count" position="right" fill={C.muted2} fontSize={10} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* 8 — Treemap: domains by area */
export function DomainTreemap() {
  const Content = (p: any) => {
    const { x, y, width, height, name, size, index } = p;
    if (width <= 0 || height <= 0) return null;
    const fill = RAMP[index % RAMP.length];
    return (
      <g>
        <rect x={x} y={y} width={width} height={height} fill={fill} stroke="#141416" strokeWidth={2} />
        {width > 54 && height > 26 && (
          <text x={x + 7} y={y + 17} fill="#fff" fontSize={11} fontFamily="Inter" fontWeight="600">{name}</text>
        )}
        {width > 54 && height > 40 && (
          <text x={x + 7} y={y + 32} fill="rgba(255,255,255,.7)" fontSize={10} fontFamily="JetBrains Mono">{size}</text>
        )}
      </g>
    );
  };
  return (
    <ResponsiveContainer width="100%" height="100%">
      <Treemap data={D.treemap} dataKey="size" nameKey="name" content={<Content />} isAnimationActive={false} />
    </ResponsiveContainer>
  );
}

/* 9 — Straight-angle Donut: source-type */
export function SourceDonut() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={D.sourcePie} dataKey="value" nameKey="name" startAngle={180} endAngle={0}
          cx="50%" cy="76%" innerRadius={54} outerRadius={92} paddingAngle={1} stroke="none">
          {D.sourcePie.map((s, i) => <Cell key={i} fill={s.fill} />)}
        </Pie>
        <Tooltip content={<Tip />} />
      </PieChart>
    </ResponsiveContainer>
  );
}

/* 10 — Two-level Pie: signal/noise (inner) × category (outer) */
export function TwoLevelPie() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={D.twoInner} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={48} stroke="none">
          {D.twoInner.map((s, i) => <Cell key={i} fill={s.fill} />)}
        </Pie>
        <Pie data={D.twoOuter} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={54} outerRadius={80} paddingAngle={1} stroke="none">
          {D.twoOuter.map((s, i) => <Cell key={i} fill={s.fill} />)}
        </Pie>
        <Tooltip content={<Tip />} />
      </PieChart>
    </ResponsiveContainer>
  );
}

/* 11 — Stacked Bar: unread debt by category */
export function UnreadStacked() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={D.unread} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
        {grid}
        <XAxis dataKey="category" {...axis} dy={4} tick={{ fontSize: 10 }} />
        <YAxis {...axis} width={40} />
        <Tooltip content={<Tip />} cursor={{ fill: "rgba(177,107,255,.08)" }} />
        <Bar dataKey="unread" name="Unread" stackId="a" fill={C.violet} maxBarSize={46} />
        <Bar dataKey="read" name="Read" stackId="a" fill={RAMP[4]} radius={[3, 3, 0, 0]} maxBarSize={46} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* 12 — Bubble (3-dim scatter): received × sent × total */
export function CorrBubble() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 12, right: 16, left: -10, bottom: 4 }}>
        {grid}
        <XAxis type="number" dataKey="recv" name="Received" {...axis} label={{ value: "received →", position: "insideBottomRight", offset: -2, fill: C.muted3, fontSize: 10 }} />
        <YAxis type="number" dataKey="sent" name="Sent" {...axis} width={34} label={{ value: "sent", angle: -90, position: "insideLeft", fill: C.muted3, fontSize: 10 }} />
        <ZAxis type="number" dataKey="total" range={[40, 520]} />
        <Tooltip content={<Tip />} cursor={{ strokeDasharray: "3 3", stroke: C.muted3 }} />
        <Scatter data={D.correspondents}>
          {D.correspondents.map((c, i) => (
            <Cell key={i} fill={c.sent > 6 ? C.violet : RAMP[3]} fillOpacity={.72} stroke={c.sent > 6 ? C.violet : RAMP[2]} />
          ))}
        </Scatter>
      </ScatterChart>
    </ResponsiveContainer>
  );
}

/* 13 — Population pyramid: sent (left) vs received (right) */
export function Pyramid() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={D.pyramid} layout="vertical" stackOffset="sign" margin={{ top: 4, right: 12, left: 8, bottom: 0 }} barCategoryGap="22%">
        <CartesianGrid stroke={C.grid} horizontal={false} />
        <XAxis type="number" {...axis} tickFormatter={(v: number) => String(Math.abs(v))} domain={[-28, 28]} ticks={[-20, -10, 0, 10, 20]} />
        <YAxis type="category" dataKey="name" {...axis} width={104} tick={{ fontSize: 10 }} />
        <Tooltip content={<Tip />} cursor={{ fill: "rgba(177,107,255,.08)" }} />
        <ReferenceLine x={0} stroke={C.line} />
        <Bar dataKey="sentNeg" name="Sent" stackId="s" fill={C.violet} radius={[3, 0, 0, 3]} maxBarSize={20} />
        <Bar dataKey="recv" name="Received" stackId="s" fill={RAMP[3]} radius={[0, 3, 3, 0]} maxBarSize={20} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* 14 — Radar: relationship profiles */
export function ContactRadar() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={D.radar} margin={{ top: 8, right: 18, bottom: 8, left: 18 }}>
        <PolarGrid stroke={C.line} />
        <PolarAngleAxis dataKey="metric" tick={{ fill: C.muted2, fontSize: 10 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Tooltip content={<Tip />} />
        <Radar name="PassRight" dataKey="PassRight" stroke={C.violet} fill={C.violet} fillOpacity={.28} />
        <Radar name="Turing" dataKey="Turing" stroke={RAMP[3]} fill={RAMP[3]} fillOpacity={.18} />
        <Radar name="Day AI" dataKey="DayAI" stroke={C.green} fill={C.green} fillOpacity={.12} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

/* 15 — Histogram: thread length distribution */
export function ThreadHist() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={D.threadHist} margin={{ top: 8, right: 6, left: -18, bottom: 0 }} barCategoryGap="14%">
        {grid}
        <XAxis dataKey="len" {...axis} dy={4} tick={{ fontSize: 10 }} />
        <YAxis {...axis} width={40} />
        <Tooltip content={<Tip />} cursor={{ fill: "rgba(177,107,255,.08)" }} />
        <Bar dataKey="count" name="Threads" fill={C.violet} radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* 16 — Timeline / Gantt: relationship activity spans */
export function TimelineGantt() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={D.timeline} layout="vertical" margin={{ top: 4, right: 14, left: 8, bottom: 4 }} barCategoryGap="26%">
        <CartesianGrid stroke={C.grid} horizontal={false} />
        <XAxis type="number" domain={[0, 264]} {...axis} ticks={[0, 66, 132, 198, 264]} tickFormatter={(d: number) => D.MONTHS[Math.min(9, Math.round(d / 26.4))]} />
        <YAxis type="category" dataKey="name" {...axis} width={90} tick={{ fontSize: 10 }} />
        <Tooltip content={<Tip fmt={(v: number) => v + "d"} />} cursor={{ fill: "rgba(177,107,255,.06)" }} />
        <Bar dataKey="offset" stackId="t" fill="transparent" />
        <Bar dataKey="span" name="Active" stackId="t" fill={C.violet} radius={3} maxBarSize={14} fillOpacity={.8} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* 17 — Horizontal Bar: topics / keywords */
export function TopicBar() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={D.topics} layout="vertical" margin={{ top: 4, right: 28, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={C.grid} horizontal={false} />
        <XAxis type="number" {...axis} />
        <YAxis type="category" dataKey="name" {...axis} width={90} tick={{ fontSize: 11 }} />
        <Tooltip content={<Tip />} cursor={{ fill: "rgba(177,107,255,.08)" }} />
        <Bar dataKey="count" name="Mentions" fill={RAMP[2]} radius={[0, 3, 3, 0]} maxBarSize={15}>
          <LabelList dataKey="count" position="right" fill={C.muted2} fontSize={10} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* 18 — Area: sensitive-data (PII) emails over time */
export function PiiArea() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={D.months} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="gPii" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.amber} stopOpacity={.4} />
            <stop offset="100%" stopColor={C.amber} stopOpacity={0} />
          </linearGradient>
        </defs>
        {grid}
        <XAxis dataKey="m" {...axis} dy={4} />
        <YAxis {...axis} width={40} />
        <Tooltip content={<Tip />} />
        <Area type="monotone" dataKey="pii" name="PII emails" stroke={C.amber} strokeWidth={2} fill="url(#gPii)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* 19 — Composed: volume (bars) + reply-rate (line) */
export function ComposedVol() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={D.months} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
        {grid}
        <XAxis dataKey="m" {...axis} dy={4} />
        <YAxis yAxisId="l" {...axis} width={36} />
        <YAxis yAxisId="r" orientation="right" {...axis} width={34} unit="%" />
        <Tooltip content={<Tip />} cursor={{ fill: "rgba(177,107,255,.08)" }} />
        <Bar yAxisId="l" dataKey="vol" name="Volume" fill={RAMP[3]} radius={[3, 3, 0, 0]} maxBarSize={26} />
        <Line yAxisId="r" type="monotone" dataKey="replyRate" name="Reply rate" stroke={C.violet} strokeWidth={2} dot={{ r: 2.5, fill: C.violet }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/* 20 — RadialBar: top-5 contacts */
export function TopRadial() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadialBarChart data={D.radial} cx="42%" cy="50%" innerRadius="22%" outerRadius="100%" barSize={11} startAngle={90} endAngle={-270}>
        <RadialBar background={{ fill: "#1c1c20" }} dataKey="value" cornerRadius={6} />
        <Tooltip content={<Tip />} />
      </RadialBarChart>
    </ResponsiveContainer>
  );
}
