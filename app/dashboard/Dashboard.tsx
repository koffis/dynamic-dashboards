"use client";
/* ============================================================
   PAM · Inbox analytics — app shell + layout
   Ported from the design's dash-app.jsx.
   ============================================================ */
import { ReactNode } from "react";
import { DASH as DD, C, RAMP } from "./data";
import "../dashboard.css";
import {
  BrushBar, PercentArea, StackedArea, BiaxialLine, WeekdayBar, HeatScatter,
  DomainBar, DomainTreemap, SourceDonut, TwoLevelPie, UnreadStacked, CorrBubble,
  Pyramid, ContactRadar, ThreadHist, TimelineGantt, TopicBar, PiiArea, ComposedVol, TopRadial,
} from "./charts";

function NavIcon({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">{children}</svg>;
}

function Sidebar() {
  return (
    <aside className="side">
      <div className="side-top">
        <div className="brand">
          <span className="brand-mark">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3 20V5l7 8 7-8v15" /><path d="M17 20l4-6" /></svg>
          </span>
          PAM
        </div>
        <button className="collapse" title="Collapse">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="16" rx="2" /><line x1="9" y1="4" x2="9" y2="20" /></svg>
        </button>
      </div>

      <div className="nav-item active">
        <NavIcon><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></NavIcon>
        Dashboard
      </div>
      <div className="nav-item">
        <NavIcon><circle cx="12" cy="12" r="2.3" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2 19 19M19 5l-2.8 2.8M7.8 16.2 5 19" /></NavIcon>
        Memory Hub
      </div>

      <div className="nav-sec">MEMORY MCP
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
      </div>
      <div className="nav-item"><NavIcon><rect x="4" y="3" width="16" height="18" rx="2" /><line x1="8" y1="8" x2="16" y2="8" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="8" y1="16" x2="13" y2="16" /></NavIcon>Setup</div>
      <div className="nav-item"><NavIcon><circle cx="12" cy="12" r="9" /><polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none" /></NavIcon>Playground</div>
      <div className="nav-item"><NavIcon><line x1="6" y1="20" x2="6" y2="12" /><line x1="12" y1="20" x2="12" y2="6" /><line x1="18" y1="20" x2="18" y2="14" /></NavIcon>Usage</div>
      <div className="nav-item"><NavIcon><line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="14" y2="17" /></NavIcon>Request Log</div>
      <div className="nav-item"><NavIcon><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></NavIcon>Documentation
        <svg className="ext" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 17 17 7" /><polyline points="7 7 17 7 17 17" /></svg>
      </div>

      <div className="side-foot">
        <div className="talk"><NavIcon><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1 1-1.1 1.8" /><line x1="12" y1="17" x2="12" y2="17" /></NavIcon>Talk to us</div>
        <div className="user-chip">
          <span className="avatar"></span>
          <span className="user-name">Yaroslav Kravchenko</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="8 9 12 5 16 9" /><polyline points="16 15 12 19 8 15" /></svg>
        </div>
      </div>
    </aside>
  );
}

/* KPI strip */
function Kpi({ label, value, delta, up }: { label: string; value: string; delta?: string; up?: boolean }) {
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <div className="kpi-val">{value}</div>
      {delta && (
        <span className={"kpi-delta " + (up ? "up" : "down")}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
            {up ? <polyline points="4 15 10 9 14 13 20 7" /> : <polyline points="4 9 10 15 14 11 20 17" />}
          </svg>{delta}
        </span>
      )}
    </div>
  );
}

type LegendItem = { n: string; c: string; v?: number | null };

/* panel wrapper */
function Panel({ title, sub, span, h, tag, children, legend, note }: {
  title: string; sub?: string; span: string; h: number; tag?: string;
  children: ReactNode; legend?: LegendItem[]; note?: string;
}) {
  return (
    <section className="panel-card" style={{ gridColumn: "span " + span }}>
      <div className="pc-head">
        <div>
          <div className="pc-title">{title}</div>
          {sub && <div className="pc-sub">{sub}</div>}
        </div>
        {tag && <span className="pc-tag">{tag}</span>}
      </div>
      <div className="chart-box" style={{ height: h }}>{children}</div>
      {legend && <div className="legend-row">{legend.map((l, i) => (
        <span className="lg-chip" key={i}><span className="lg-dot" style={{ background: l.c }}></span>{l.n}{l.v != null && <b>{l.v}</b>}</span>
      ))}</div>}
      {note && <div className="pc-note">{note}</div>}
    </section>
  );
}

function SecHead({ n, title, desc }: { n: string; title: string; desc: string }) {
  return (
    <div className="sec-head" style={{ gridColumn: "span 12" }}>
      <span className="sec-n">{n}</span>
      <span className="sec-title">{title}</span>
      <span className="sec-desc">{desc}</span>
    </div>
  );
}

export default function Dashboard() {
  const R = RAMP, Col = C;
  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <div className="page-head">
          <div>
            <h1 className="page-title">Inbox Analytics</h1>
            <p className="page-sub">264 days · Oct 2025 – Jul 2026 · 800 messages across 5 accounts</p>
          </div>
          <div className="head-tools">
            <span className="live"><span className="dot"></span>LIVE</span>
            <button className="btn-ghost">Export</button>
          </div>
        </div>

        <div className="kpi-row">
          <Kpi label="Total messages" value="800" delta="+31% vs prior" up />
          <Kpi label="Sent" value="12" delta="read-heavy" up={false} />
          <Kpi label="Reply rate" value="7%" delta="-4 pts" up={false} />
          <Kpi label="Unread debt" value="382" delta="+58 this mo" up={false} />
          <Kpi label="Automated share" value="81%" delta="+9 pts" up={false} />
        </div>

        <div className="board">
          <SecHead n="01" title="Volume & cadence" desc="the ramp + rhythm" />
          <Panel span="12" h={190} title="Email volume, daily" sub="264 days · brush to zoom" tag="brush bar"
            note="April 2026 cluster is the visible spike; drag the brush handles to scan the Oct→Jul arc.">
            <BrushBar />
          </Panel>
          <Panel span="6" h={230} title="Signal vs noise share" sub="100% stacked · per month" tag="percent area"
            legend={[{ n: "Human-ish", c: Col.violet }, { n: "Automated", c: R[3] }]}>
            <PercentArea />
          </Panel>
          <Panel span="6" h={230} title="Volume by source" sub="composition shift over time" tag="stacked area"
            legend={[{ n: "Notion", c: R[0] }, { n: "Sentry", c: R[1] }, { n: "PassRight", c: R[3] }, { n: "Internal", c: R[4] }]}>
            <StackedArea />
          </Panel>
          <Panel span="6" h={215} title="Sent vs received" sub="dual axis" tag="biaxial line"
            legend={[{ n: "Received", c: R[3] }, { n: "Sent", c: Col.violet }]}>
            <BiaxialLine />
          </Panel>
          <Panel span="6" h={215} title="Activity by weekday" sub="Mon peak · weekend flat" tag="bar">
            <WeekdayBar />
          </Panel>
          <Panel span="12" h={215} title="Weekday × hour" sub="darker = busier" tag="scatter heatmap">
            <HeatScatter />
          </Panel>

          <SecHead n="02" title="Where mail comes from" desc="signal / noise / sources" />
          <Panel span="5" h={300} title="Top sender domains" sub="ranked by volume" tag="horizontal bar">
            <DomainBar />
          </Panel>
          <Panel span="4" h={300} title="Domains by area" sub="Notion + Sentry ≈ 52%" tag="treemap">
            <DomainTreemap />
          </Panel>
          <Panel span="3" h={300} title="Source type" sub="automated vs human" tag="donut"
            legend={[{ n: "Automated", c: R[0], v: 647 }, { n: "Human-ish", c: R[3], v: 153 }]}>
            <SourceDonut />
          </Panel>
          <Panel span="6" h={250} title="Signal/noise × Gmail category" sub="derived label ↔ Gmail" tag="two-level pie"
            legend={[{ n: "UPDATES", c: R[1], v: 577 }, { n: "PERSONAL", c: R[0], v: 167 }, { n: "PROMOTIONS", c: R[4], v: 44 }, { n: "SOCIAL", c: R[5], v: 12 }]}>
            <TwoLevelPie />
          </Panel>
          <Panel span="6" h={250} title="Unread debt by category" sub="382 unread total" tag="stacked bar"
            legend={[{ n: "Unread", c: Col.violet }, { n: "Read", c: R[4] }]}>
            <UnreadStacked />
          </Panel>

          <SecHead n="03" title="Relationships" desc="the reciprocity story" />
          <Panel span="6" h={300} title="Relationship vs broadcast" sub="x received · y sent · size total" tag="bubble"
            note="Points off the x-axis (PassRight, Supermemory) are real two-way ties; flat along the bottom = broadcasters.">
            <CorrBubble />
          </Panel>
          <Panel span="6" h={300} title="Top correspondents" sub="sent ← → received" tag="pyramid"
            legend={[{ n: "Sent", c: Col.violet }, { n: "Received", c: R[3] }]}>
            <Pyramid />
          </Panel>
          <Panel span="7" h={300} title="Relationship profiles" sub="5-axis shape per contact" tag="radar"
            legend={[{ n: "PassRight", c: Col.violet }, { n: "Turing", c: R[3] }, { n: "Day AI", c: Col.green }]}>
            <ContactRadar />
          </Panel>
          <Panel span="5" h={300} title="Top-5 by total volume" sub="gauge rings" tag="radial bar"
            legend={DD.radial.map((r) => ({ n: r.name, c: r.fill, v: r.value }))}>
            <TopRadial />
          </Panel>

          <SecHead n="04" title="Threads & structure" desc="conversation shape" />
          <Panel span="7" h={250} title="Thread length" sub="617 singletons vs thin tail" tag="histogram"
            note="Most 'threads' are one-shot notifications — real back-and-forth lives in the tail.">
            <ThreadHist />
          </Panel>
          <Panel span="5" h={250} title="Relationship timelines" sub="when each thread was live" tag="gantt">
            <TimelineGantt />
          </Panel>

          <SecHead n="05" title="Content & governance" desc="topics + data lineage" />
          <Panel span="4" h={280} title="Topics & keywords" sub="mention counts" tag="horizontal bar">
            <TopicBar />
          </Panel>
          <Panel span="4" h={280} title="Sensitive data over time" sub="visa / credential mail" tag="area">
            <PiiArea />
          </Panel>
          <Panel span="4" h={280} title="Volume × reply rate" sub="how much came in vs engaged" tag="composed"
            legend={[{ n: "Volume", c: R[3] }, { n: "Reply rate", c: Col.violet }]}>
            <ComposedVol />
          </Panel>
        </div>
      </main>
    </div>
  );
}
