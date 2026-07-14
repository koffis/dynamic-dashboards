/* ============================================================
   PAM · Inbox analytics — dataset (264 days, Oct 2025 → Jul 2026)
   All figures are illustrative but internally coherent.
   Ported from the design's dash-data.js.
   ============================================================ */

// ---- palette (restrained: violet ramp + neutrals, green = positive) ----
export const C = {
  violet: "#b16bff", violetDim: "#7c62c9",
  green: "#3ecf8e", danger: "#f4645c", amber: "#d9a441",
  fg: "#f4f4f6", muted: "#a7a7b0", muted2: "#74747e", muted3: "#5c5c65",
  line: "#26262b", grid: "#202024",
};
// categorical ramp — violet → neutral (no rainbow)
export const RAMP = ["#b16bff", "#9576d8", "#7466a4", "#565566", "#3c3c44", "#2c2c31"];

const seeded = (n: number) => {
  const x = Math.sin(n * 99.13) * 43758.545;
  return x - Math.floor(x);
};

const MONTHS = ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"];
// monthly total volume — arc peaking Apr (181)
const MVOL = [42, 55, 60, 70, 88, 120, 181, 110, 74, 40];
// automated share climbs over time
const MAUTO = [0.58, 0.62, 0.66, 0.70, 0.74, 0.79, 0.83, 0.86, 0.88, 0.90];

const months = MONTHS.map((m, i) => {
  const vol = MVOL[i];
  const noise = Math.round(vol * MAUTO[i]);        // automated
  const signal = vol - noise;                       // human-ish
  // source composition
  const notion = Math.round(vol * 0.30);
  const sentry = Math.round(vol * 0.26);
  const passright = i >= 4 ? Math.round(vol * 0.10) : 0; // appears Feb→
  const internal = vol - notion - sentry - passright;
  const sent = [0, 1, 0, 2, 1, 2, 3, 1, 1, 0][i];
  const recv = vol - sent;
  const replyRate = Math.round((sent / Math.max(recv, 1)) * 100 * 10) / 10;
  const pii = [1, 2, 2, 4, 9, 12, 15, 7, 4, 2][i];
  return { m, vol, signal, noise, notion, sentry, passright, internal, sent, recv, replyRate, pii };
});

// ---- daily series (264 pts) for the brush bar ----
const daily: { i: number; date: string; vol: number; m: string }[] = [];
const startMonthIdx = (i: number) => Math.min(9, Math.floor(i / 26.4));
for (let i = 0; i < 264; i++) {
  const mi = startMonthIdx(i);
  const arc = MVOL[mi] / 181;               // 0..1 seasonal weight
  const spike = (i >= 168 && i <= 178) ? 1.9 : 1; // April cluster
  const base = 1 + arc * 6 * spike;
  const v = Math.max(0, Math.round(base + seeded(i) * 4 * arc * spike));
  const d = new Date(2025, 9, 15); d.setDate(d.getDate() + i);
  const lbl = (d.getMonth() + 1) + "/" + d.getDate();
  daily.push({ i, date: lbl, vol: v, m: MONTHS[mi] });
}

// ---- weekday activity ----
const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const weekday = [
  { day: "Mon", count: 218 }, { day: "Tue", count: 196 }, { day: "Wed", count: 205 },
  { day: "Thu", count: 178 }, { day: "Fri", count: 142 }, { day: "Sat", count: 48 }, { day: "Sun", count: 34 },
];

// ---- weekday × hour heatmap (scatter w/ cells) ----
const heat: { hour: number; day: number; dayName: string; count: number }[] = [];
const wdWeight: Record<string, number> = { Mon: 1, Tue: .9, Wed: .95, Thu: .82, Fri: .66, Sat: .22, Sun: .16 };
for (let d = 0; d < 7; d++) {
  for (let h = 0; h < 24; h++) {
    const office = Math.exp(-Math.pow(h - 11, 2) / 26) + 0.15 * Math.exp(-Math.pow(h - 16, 2) / 8);
    const c = Math.round(wdWeight[WD[d]] * office * (10 + seeded(d * 24 + h) * 6));
    heat.push({ hour: h, day: 6 - d, dayName: WD[d], count: c });
  }
}

// ---- top sender domains ----
const domains = [
  { name: "notion.so", count: 216 }, { name: "sentry.io", count: 201 },
  { name: "harmix.ai", count: 103 }, { name: "passright.com", count: 32 },
  { name: "turing.com", count: 28 }, { name: "supermemory.ai", count: 24 },
  { name: "nyu.edu", count: 19 }, { name: "dayai.co", count: 16 },
  { name: "datoric.io", count: 14 }, { name: "linkedin.com", count: 12 },
];
const treemap = domains.map((d, i) => ({ name: d.name, size: d.count, fill: RAMP[i % RAMP.length] }));

// ---- source-type pie ----
const sourcePie = [
  { name: "Automated", value: 647, fill: RAMP[0] },
  { name: "Human-ish", value: 153, fill: RAMP[3] },
];
// ---- two-level pie ----
const twoInner = [
  { name: "Noise", value: 647, fill: RAMP[3] },
  { name: "Signal", value: 153, fill: RAMP[0] },
];
const twoOuter = [
  { name: "UPDATES", value: 577, fill: RAMP[1] },
  { name: "PERSONAL", value: 167, fill: RAMP[0] },
  { name: "PROMOTIONS", value: 44, fill: RAMP[4] },
  { name: "SOCIAL", value: 12, fill: RAMP[5] },
];

// ---- unread debt by category (stacked) ----
const unread = [
  { category: "UPDATES", unread: 250, read: 327 },
  { category: "PERSONAL", unread: 60, read: 107 },
  { category: "PROMOTIONS", unread: 40, read: 4 },
  { category: "SOCIAL", unread: 32, read: 8 },
];

// ---- correspondents (bubble / pyramid / radial) ----
const correspondents = [
  { name: "Notion bot", recv: 216, sent: 0 },
  { name: "Sentry bot", recv: 201, sent: 0 },
  { name: "Turing", recv: 28, sent: 0 },
  { name: "LinkedIn", recv: 12, sent: 0 },
  { name: "Datoric", recv: 14, sent: 1 },
  { name: "Day AI", recv: 16, sent: 2 },
  { name: "CEO (gmail)", recv: 15, sent: 1 },
  { name: "NYU", recv: 5, sent: 3 },
  { name: "Supermemory", recv: 20, sent: 14 },
  { name: "Paulina · PassRight", recv: 24, sent: 22 },
].map((c) => ({ ...c, total: c.recv + c.sent }));

// pyramid: top human correspondents, sent (left) vs received (right)
const pyramid = [
  { name: "Paulina · PassRight", sent: 22, recv: 24 },
  { name: "Supermemory", sent: 14, recv: 20 },
  { name: "Day AI", sent: 2, recv: 16 },
  { name: "CEO (gmail)", sent: 1, recv: 15 },
  { name: "NYU", sent: 3, recv: 5 },
].map((c) => ({ ...c, sentNeg: -c.sent }));

// radial — top-5 contacts as gauges (by total)
const radial = [
  { name: "Notion", value: 216, fill: RAMP[3] },
  { name: "Sentry", value: 201, fill: RAMP[2] },
  { name: "Paulina", value: 46, fill: RAMP[0] },
  { name: "Supermemory", value: 34, fill: RAMP[1] },
  { name: "Turing", value: 28, fill: RAMP[4] },
];

// ---- radar: relationship profiles (0..100) ----
const radar = [
  { metric: "Volume", PassRight: 70, Turing: 55, DayAI: 40 },
  { metric: "Recency", PassRight: 92, Turing: 30, DayAI: 66 },
  { metric: "Reciprocity", PassRight: 95, Turing: 8, DayAI: 22 },
  { metric: "Thread depth", PassRight: 78, Turing: 12, DayAI: 34 },
  { metric: "Sensitivity", PassRight: 88, Turing: 5, DayAI: 18 },
];

// ---- thread-length histogram ----
const threadHist = [
  { len: "1", count: 617 }, { len: "2", count: 120 }, { len: "3", count: 55 },
  { len: "4", count: 30 }, { len: "5", count: 18 }, { len: "6", count: 11 },
  { len: "7", count: 7 }, { len: "8", count: 5 }, { len: "9-12", count: 8 },
  { len: "13-20", count: 5 }, { len: "21-32", count: 3 },
];

// ---- timeline / gantt spans (day offsets across 264) ----
const timeline = [
  { name: "Notion", start: 0, end: 264 },
  { name: "Sentry", start: 0, end: 264 },
  { name: "CEO (gmail)", start: 10, end: 258 },
  { name: "PassRight", start: 120, end: 260 },
  { name: "Supermemory", start: 140, end: 264 },
  { name: "NYU", start: 30, end: 96 },
  { name: "Turing", start: 60, end: 210 },
  { name: "Datoric", start: 172, end: 180 },
].map((t) => ({ ...t, offset: t.start, span: t.end - t.start }));

// ---- topics / keywords ----
const topics = [
  { name: "credential", count: 40 }, { name: "immigration", count: 29 },
  { name: "security", count: 25 }, { name: "visa", count: 22 },
  { name: "incident", count: 18 }, { name: "invoice", count: 15 },
  { name: "meeting", count: 12 }, { name: "onboarding", count: 11 }, { name: "offer", count: 9 },
];

export const DASH = {
  C, RAMP, MONTHS, WD, months, daily, weekday, heat, domains, treemap,
  sourcePie, twoInner, twoOuter, unread, correspondents, pyramid, radial,
  radar, threadHist, timeline, topics,
  totals: { emails: 800, sent: 12, replyRate: 7, unread: 382, singletons: 617, automated: 647 },
};

export default DASH;
