// pipeline.ts — DETERMINISTIC widget engine, ported 1:1 from the Python
// pipeline.py so uploaded Gmail JSON can be turned into the 20 widgets
// entirely in the browser (no server, no LLM). Hybrid/llm widgets use the
// same rule-based source_type + keyword fallbacks as the standalone Python path.
//
// Input: a Gmail export — { emails: [...] } (raw) or { threads: [...] } (threaded).
// Output: Widget[] in the fixed contract (see lib/types.ts / SCHEMAS.md).

import type { Widget, WidgetSource } from "./types";

const SCHEMA_VERSION = "1.0.0";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SOURCE_TYPES = ["human", "internal", "notification", "newsletter", "transactional", "promotional"] as const;
const SENSITIVITY = ["pii_personal", "financial", "legal", "credentials", "confidential"] as const;
const TOPICS = ["sales", "partnership", "hiring", "legal", "immigration", "finance", "product", "scheduling", "support", "personal", "other"] as const;
const RADAR_AXES = ["volume", "recency", "reciprocity", "depth", "sentiment", "sensitivity"] as const;

const NOTIFICATION_DOMAINS = new Set([
  "notion.so", "mail.notion.so", "updates.notion.so", "getsentry.com", "md.getsentry.com",
  "slack.com", "miro.com", "mail.miro.com", "updates.miro.com", "getclockwise.com",
  "luma.com", "luma-mail.com", "user.luma-mail.com", "calendar.luma-mail.com",
  "docs.google.com", "calendar.google.com", "github.com", "iclr.cc", "geekbot.io",
]);
const NOREPLY = /no[-_]?reply|do[-_]?not[-_]?reply|notification|mailer|newsletter|updates?@/i;
const TXN = /\b(verify|verification|reset|password|receipt|confirm|otp|code)\b/i;
const ADDR = /<([^>]+)>/;

const TOPIC_KW: Record<string, RegExp> = {
  immigration: /\b(visa|o-?1|eb-?1|uscis|petition|immigration|green ?card)\b/i,
  finance: /\b(invoice|payment|wire|funding|pricing|quote|billing)\b/i,
  hiring: /\b(candidate|interview|role|hiring|recruit|job|position)\b/i,
  scheduling: /\b(meeting|calendar|reschedule|availability|invite|call at)\b/i,
  legal: /\b(contract|nda|agreement|terms|legal|compliance)\b/i,
  partnership: /\b(partner|collaborat|integration|pilot|intro)\b/i,
  product: /\b(feature|release|deploy|bug|dataset|api|model)\b/i,
  support: /\b(support|ticket|issue|help|error)\b/i,
};
const SENS_KW: Record<string, RegExp> = {
  pii_personal: /\b(passport|visa|o-?1|eb-?1|immigration|petition|home address|ssn|date of birth)\b/i,
  financial: /\b(invoice|wire|bank|iban|payment|card number|salary)\b/i,
  legal: /\b(contract|nda|agreement|confidential|legal)\b/i,
  credentials: /\b(password|verification|verify|reset|token|api key|2fa|otp|one-time)\b/i,
  confidential: /\b(confidential|do not share|internal only|private)\b/i,
};

// -------------------------------------------------------------------------- //
// parsing helpers                                                            //
// -------------------------------------------------------------------------- //
type Raw = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v));

function addr(s: unknown): string {
  const t = str(s).trim();
  if (!t) return "";
  const m = ADDR.exec(t);
  return (m ? m[1] : t).trim().toLowerCase();
}
function norm(a: unknown): string {
  return addr(a).replace(/\+[^@]*@/, "@"); // strip +tag
}
function domain(a: unknown): string {
  const x = addr(a);
  return x.includes("@") ? x.split("@").pop()! : "";
}
function parseDate(d: unknown): Date | null {
  const s = str(d);
  if (!s) return null;
  const t = Date.parse(s.replace("Z", "+00:00"));
  return isNaN(t) ? null : new Date(t);
}
function recipients(e: Raw): string[] {
  const out: string[] = [];
  for (const f of ["to", "cc"]) {
    for (const part of str(e[f]).split(",")) {
      const n = norm(part);
      if (n) out.push(n);
    }
  }
  return out;
}
function bodyText(e: Raw): string {
  const sn = e.snippet;
  const body = sn && typeof sn === "object" ? str((sn as Raw).body) : str(sn);
  return `${str(e.subject)} ${body}`;
}

// simple Counter over strings
class Counter<K> extends Map<K, number> {
  add(k: K, n = 1) { this.set(k, (this.get(k) ?? 0) + n); }
  most(top?: number): [K, number][] {
    const arr = [...this.entries()].sort((a, b) => b[1] - a[1]);
    return top == null ? arr : arr.slice(0, top);
  }
}

// -------------------------------------------------------------------------- //
// normalize                                                                  //
// -------------------------------------------------------------------------- //
interface Rec {
  message_id: string; thread_id: string; subject: string;
  from: string; from_domain: string; to: string[];
  dt: Date | null; month: string | null; weekday: string | null; hour: number | null;
  labels: string[]; is_unread: boolean; direction: "sent" | "received";
  source_type: string; is_noise: boolean; text: string;
}
interface Norm { owner: string; owner_domain: string; emails: Rec[]; threads: Raw[] | null; }

function loadEmails(payload: Raw): Raw[] {
  if (Array.isArray(payload.emails)) return payload.emails as Raw[];
  if (Array.isArray(payload.threads))
    return (payload.threads as Raw[]).flatMap((t) => (Array.isArray(t.emails) ? (t.emails as Raw[]) : []));
  throw new Error("JSON must contain an 'emails' array or a 'threads' array (Gmail export shape).");
}
function detectOwner(emails: Raw[]): string {
  const c = new Counter<string>();
  for (const e of emails) for (const r of recipients(e)) c.add(r);
  return c.most(1)[0]?.[0] ?? "";
}
function heuristicSourceType(e: Raw, owner: string): string {
  const f = addr(e.from), d = domain(e.from);
  const labels = new Set((e.labels as string[]) ?? []);
  if (labels.has("CATEGORY_PROMOTIONS")) return "promotional";
  if (NOREPLY.test(f) || NOTIFICATION_DOMAINS.has(d))
    return TXN.test(bodyText(e)) ? "transactional" : "notification";
  if (labels.has("CATEGORY_UPDATES")) return "notification";
  if (d && d === domain(owner)) return "internal";
  return "human";
}
const NOISE = new Set(["notification", "newsletter", "transactional", "promotional"]);

export function normalize(payload: Raw): Norm {
  const emails = loadEmails(payload);
  const owner = detectOwner(emails);
  const ownerDom = domain(owner);
  const recs: Rec[] = emails.map((e) => {
    const dt = parseDate(e.date);
    const src = heuristicSourceType(e, owner);
    const labels = ((e.labels as string[]) ?? []).slice();
    const from = norm(e.from);
    const wd = dt ? WEEKDAYS[(dt.getUTCDay() + 6) % 7] : null; // Mon=0
    return {
      message_id: str(e.message_id) || str(e.thread_id),
      thread_id: str(e.thread_id),
      subject: str(e.subject),
      from, from_domain: domain(e.from), to: recipients(e),
      dt,
      month: dt ? `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}` : null,
      weekday: wd, hour: dt ? dt.getUTCHours() : null,
      labels, is_unread: labels.includes("UNREAD"),
      direction: from === owner || labels.includes("SENT") ? "sent" : "received",
      source_type: src, is_noise: NOISE.has(src), text: bodyText(e),
    };
  });
  return { owner, owner_domain: ownerDom, emails: recs, threads: Array.isArray(payload.threads) ? (payload.threads as Raw[]) : null };
}

// -------------------------------------------------------------------------- //
// widget envelope                                                            //
// -------------------------------------------------------------------------- //
type Meta = { title: string; type: string; source: WidgetSource; x: string | null; series: string[] };
const M: Record<string, Meta> = {
  volume_over_time: { title: "Email volume over time", type: "area", source: "deterministic", x: "bucket", series: ["count"] },
  sent_vs_received_over_time: { title: "Sent vs received over time", type: "line", source: "deterministic", x: "bucket", series: ["sent", "received"] },
  weekday_activity: { title: "Activity by weekday", type: "bar", source: "deterministic", x: "weekday", series: ["count"] },
  hour_activity: { title: "Activity by hour of day", type: "bar", source: "deterministic", x: "hour", series: ["count"] },
  weekday_hour_heatmap: { title: "Weekday x hour heatmap", type: "heatmap", source: "deterministic", x: "hour", series: ["count"] },
  top_sender_domains: { title: "Top sender domains", type: "bar", source: "deterministic", x: "domain", series: ["count"] },
  gmail_category_breakdown: { title: "Gmail category breakdown", type: "pie", source: "deterministic", x: null, series: ["count"] },
  unread_by_category: { title: "Unread debt by category", type: "stacked_bar", source: "deterministic", x: "category", series: ["read", "unread"] },
  thread_length_distribution: { title: "Thread-length distribution", type: "bar", source: "deterministic", x: "bucket", series: ["count"] },
  reciprocity_scatter: { title: "Relationship vs broadcast (reciprocity)", type: "bubble", source: "deterministic", x: "received", series: ["sent"] },
  top_correspondents_pyramid: { title: "Top correspondents (sent vs received)", type: "population_pyramid", source: "deterministic", x: "contact", series: ["sent", "received"] },
  thread_timeline: { title: "Relationship / thread timeline", type: "timeline", source: "deterministic", x: null, series: ["count"] },
  signal_vs_noise_over_time: { title: "Signal vs noise over time", type: "percent_area", source: "hybrid", x: "bucket", series: ["signal", "noise"] },
  volume_by_category_over_time: { title: "Volume by source category over time", type: "stacked_area", source: "hybrid", x: "bucket", series: [...SOURCE_TYPES] },
  source_type_composition: { title: "Source-type composition", type: "donut", source: "hybrid", x: null, series: ["count"] },
  sender_domain_treemap: { title: "Sender dominance (category > domain)", type: "treemap", source: "hybrid", x: null, series: ["size"] },
  needs_reply: { title: "Open loops (needs reply)", type: "bar", source: "hybrid", x: "status", series: ["count"] },
  topic_breakdown: { title: "Topic breakdown", type: "bar", source: "llm", x: "topic", series: ["count"] },
  sensitive_data_over_time: { title: "Sensitive data over time", type: "stacked_bar", source: "llm", x: "bucket", series: [...SENSITIVITY] },
  relationship_profile_radar: { title: "Relationship profiles", type: "radar", source: "hybrid", x: "axis", series: [] },
};
function mk(id: string, data: Record<string, unknown>[], meta: Record<string, unknown> = {}): Widget {
  const s = M[id];
  return { id, type: s.type, title: s.title, source: s.source, x: s.x, series: s.series, data, meta, schema_version: SCHEMA_VERSION };
}

const sortedMonths = (n: Norm) => [...new Set(n.emails.map((e) => e.month).filter(Boolean) as string[])].sort();

// -------------------------------------------------------------------------- //
// deterministic + hybrid builders                                            //
// -------------------------------------------------------------------------- //
function reciprocity(n: Norm, externalOnly = true): [Counter<string>, Counter<string>] {
  const recv = new Counter<string>(), sent = new Counter<string>();
  const isInternal = (a: string) => a.endsWith("@" + n.owner_domain);
  for (const e of n.emails) {
    if (e.is_noise) continue;
    if (e.direction === "sent") {
      for (const p of e.to) if (p !== n.owner && !(externalOnly && isInternal(p))) sent.add(p);
    } else if (e.from !== n.owner && !(externalOnly && isInternal(e.from))) {
      recv.add(e.from);
    }
  }
  return [recv, sent];
}
const topContacts = (recv: Counter<string>, sent: Counter<string>, top: number) =>
  [...new Set([...recv.keys(), ...sent.keys()])]
    .sort((a, b) => {
      const d = ((recv.get(b) ?? 0) + (sent.get(b) ?? 0)) - ((recv.get(a) ?? 0) + (sent.get(a) ?? 0));
      return d !== 0 ? d : a < b ? -1 : a > b ? 1 : 0; // deterministic tie-break by address
    })
    .slice(0, top);

function wVolume(n: Norm): Widget {
  const c = new Counter<string>();
  for (const e of n.emails) if (e.month) c.add(e.month);
  const data = sortedMonths(n).map((b) => ({ bucket: b, count: c.get(b) ?? 0 }));
  return mk("volume_over_time", data, { granularity: "month", total: n.emails.length });
}
function wSentReceived(n: Norm): Widget {
  const agg = new Map<string, { sent: number; received: number }>();
  for (const e of n.emails) if (e.month) { const a = agg.get(e.month) ?? { sent: 0, received: 0 }; a[e.direction]++; agg.set(e.month, a); }
  return mk("sent_vs_received_over_time", sortedMonths(n).map((b) => ({ bucket: b, ...(agg.get(b) ?? { sent: 0, received: 0 }) })));
}
function wWeekday(n: Norm): Widget {
  const c = new Counter<string>();
  for (const e of n.emails) if (e.weekday) c.add(e.weekday);
  return mk("weekday_activity", WEEKDAYS.map((d) => ({ weekday: d, count: c.get(d) ?? 0 })));
}
function wHour(n: Norm): Widget {
  const c = new Counter<number>();
  for (const e of n.emails) if (e.hour != null) c.add(e.hour);
  return mk("hour_activity", Array.from({ length: 24 }, (_, h) => ({ hour: h, count: c.get(h) ?? 0 })));
}
function wHeatmap(n: Norm): Widget {
  const c = new Counter<string>();
  for (const e of n.emails) if (e.weekday && e.hour != null) c.add(`${e.weekday}-${e.hour}`);
  const data: Record<string, unknown>[] = [];
  for (const d of WEEKDAYS) for (let h = 0; h < 24; h++) data.push({ weekday: d, hour: h, count: c.get(`${d}-${h}`) ?? 0 });
  return mk("weekday_hour_heatmap", data);
}
function wTopDomains(n: Norm, top = 15): Widget {
  const c = new Counter<string>();
  for (const e of n.emails) if (e.from_domain) c.add(e.from_domain);
  return mk("top_sender_domains", c.most(top).map(([domain, count]) => ({ domain, count })), { top });
}
function wGmailCategories(n: Norm): Widget {
  const cats = new Set(["CATEGORY_UPDATES", "CATEGORY_PERSONAL", "CATEGORY_PROMOTIONS", "CATEGORY_SOCIAL", "CATEGORY_FORUMS"]);
  const c = new Counter<string>();
  for (const e of n.emails) {
    const hit = e.labels.find((l) => cats.has(l));
    const name = hit ? hit.replace("CATEGORY_", "").charAt(0) + hit.replace("CATEGORY_", "").slice(1).toLowerCase() : "Uncategorized";
    c.add(name);
  }
  return mk("gmail_category_breakdown", c.most().map(([category, count]) => ({ category, count })));
}
function wUnread(n: Norm): Widget {
  const agg = new Map<string, { read: number; unread: number }>();
  for (const e of n.emails) { const a = agg.get(e.source_type) ?? { read: 0, unread: 0 }; a[e.is_unread ? "unread" : "read"]++; agg.set(e.source_type, a); }
  return mk("unread_by_category", SOURCE_TYPES.filter((k) => agg.has(k)).map((k) => ({ category: k, ...agg.get(k)! })));
}
function wThreadLengths(n: Norm): Widget {
  const lengths = new Counter<number>();
  if (n.threads) for (const t of n.threads) lengths.add(Array.isArray(t.emails) ? (t.emails as unknown[]).length : 0);
  else { const by = new Counter<string>(); for (const e of n.emails) if (e.thread_id) by.add(e.thread_id); for (const v of by.values()) lengths.add(v); }
  const buckets: [string, (x: number) => boolean][] = [
    ["1", (x) => x === 1], ["2", (x) => x === 2], ["3-5", (x) => x >= 3 && x <= 5],
    ["6-10", (x) => x >= 6 && x <= 10], ["11+", (x) => x >= 11],
  ];
  const data = buckets.map(([name, pred]) => ({ bucket: name, count: [...lengths.entries()].filter(([L]) => pred(L)).reduce((s, [, v]) => s + v, 0) }));
  return mk("thread_length_distribution", data);
}
function wReciprocity(n: Norm, top = 25): Widget {
  const [recv, sent] = reciprocity(n);
  const data = topContacts(recv, sent, top).map((a) => ({ contact: a, received: recv.get(a) ?? 0, sent: sent.get(a) ?? 0, total: (recv.get(a) ?? 0) + (sent.get(a) ?? 0) }));
  return mk("reciprocity_scatter", data);
}
function wPyramid(n: Norm, top = 12): Widget {
  const [recv, sent] = reciprocity(n);
  const data = topContacts(recv, sent, top).map((a) => ({ contact: a, sent: sent.get(a) ?? 0, received: recv.get(a) ?? 0 }));
  return mk("top_correspondents_pyramid", data);
}
function wThreadTimeline(n: Norm, top = 15): Widget {
  type R = [number, string, string, string, string];
  let rows: R[] = [];
  if (n.threads) {
    rows = n.threads.map((t) => {
      const dr = (t.date_range as string[]) ?? [];
      return [Array.isArray(t.emails) ? (t.emails as unknown[]).length : 0, str(t.thread_id), str(t.subject).slice(0, 60), dr[0] ?? "", dr[dr.length - 1] ?? ""] as R;
    });
  } else {
    const by = new Map<string, Rec[]>();
    for (const e of n.emails) if (e.thread_id && e.dt) (by.get(e.thread_id) ?? by.set(e.thread_id, []).get(e.thread_id)!).push(e);
    for (const [tid, es] of by) { es.sort((a, b) => a.dt!.getTime() - b.dt!.getTime()); rows.push([es.length, tid, es[0].subject.slice(0, 60), es[0].dt!.toISOString(), es[es.length - 1].dt!.toISOString()]); }
  }
  rows.sort((a, b) => b[0] - a[0]);
  const data = rows.slice(0, top).map(([count, thread_id, label, start, end]) => ({ thread_id, label, start, end, count }));
  return mk("thread_timeline", data);
}
function wSignalNoise(n: Norm): Widget {
  const agg = new Map<string, { signal: number; noise: number }>();
  for (const e of n.emails) if (e.month) { const a = agg.get(e.month) ?? { signal: 0, noise: 0 }; a[e.is_noise ? "noise" : "signal"]++; agg.set(e.month, a); }
  return mk("signal_vs_noise_over_time", sortedMonths(n).map((b) => ({ bucket: b, ...(agg.get(b) ?? { signal: 0, noise: 0 }) })));
}
function wVolumeByCategory(n: Norm): Widget {
  const blank = () => Object.fromEntries(SOURCE_TYPES.map((s) => [s, 0]));
  const agg = new Map<string, Record<string, number>>();
  for (const e of n.emails) if (e.month) { const a = agg.get(e.month) ?? blank(); a[e.source_type]++; agg.set(e.month, a); }
  return mk("volume_by_category_over_time", sortedMonths(n).map((b) => ({ bucket: b, ...(agg.get(b) ?? blank()) })));
}
function wSourceComposition(n: Norm): Widget {
  const c = new Counter<string>();
  for (const e of n.emails) c.add(e.source_type);
  const data = SOURCE_TYPES.filter((s) => c.get(s)).map((s) => ({ source_type: s, count: c.get(s)! }));
  return mk("source_type_composition", data, { total: n.emails.length });
}
function wTreemap(n: Norm): Widget {
  const tree = new Map<string, Counter<string>>();
  for (const e of n.emails) { const t = tree.get(e.source_type) ?? new Counter<string>(); t.add(e.from_domain || "unknown"); tree.set(e.source_type, t); }
  const data = [...tree.entries()].map(([name, doms]) => ({ name, children: doms.most(8).map(([d, v]) => ({ name: d, size: v })) }));
  return mk("sender_domain_treemap", data);
}
function wNeedsReply(n: Norm): Widget {
  const status = new Counter<string>();
  const threads = new Map<string, Rec[]>();
  for (const e of n.emails) { const k = e.thread_id || e.message_id; (threads.get(k) ?? threads.set(k, []).get(k)!).push(e); }
  for (const es0 of threads.values()) {
    const es = es0.filter((x) => x.dt).sort((a, b) => a.dt!.getTime() - b.dt!.getTime());
    if (!es.length) continue;
    const last = es[es.length - 1];
    status.add(last.is_noise ? "no_action" : last.direction === "received" ? "awaiting_you" : "awaiting_them");
  }
  return mk("needs_reply", ["awaiting_you", "awaiting_them", "no_action"].map((s) => ({ status: s, count: status.get(s) ?? 0 })));
}

// -------------------------------------------------------------------------- //
// llm-fallback builders (keyword heuristics, tagged in meta.method)          //
// -------------------------------------------------------------------------- //
const kwTopic = (text: string) => Object.entries(TOPIC_KW).find(([, re]) => re.test(text))?.[0] ?? "other";
const kwSens = (text: string) => Object.entries(SENS_KW).filter(([, re]) => re.test(text)).map(([k]) => k);

function wTopics(n: Norm): Widget {
  const c = new Counter<string>();
  for (const e of n.emails) if (!e.is_noise) c.add(kwTopic(e.text));
  return mk("topic_breakdown", TOPICS.filter((t) => c.get(t)).map((t) => ({ topic: t, count: c.get(t)! })), { method: "keyword_fallback" });
}
function wSensitive(n: Norm): Widget {
  const blank = () => Object.fromEntries(SENSITIVITY.map((s) => [s, 0]));
  const agg = new Map<string, Record<string, number>>();
  // only months with at least one sensitivity hit (matches the Python builder)
  for (const e of n.emails) if (e.month) for (const s of kwSens(e.text)) { const a = agg.get(e.month) ?? blank(); a[s]++; agg.set(e.month, a); }
  const data = [...agg.keys()].sort().map((b) => ({ bucket: b, ...agg.get(b)! }));
  return mk("sensitive_data_over_time", data, { method: "keyword_fallback" });
}
function wRadar(n: Norm, top = 3): Widget {
  const [recv, sent] = reciprocity(n);
  const contacts = topContacts(recv, sent, top);
  const times = n.emails.map((e) => e.dt?.getTime()).filter((t): t is number => t != null);
  const now = times.length ? Math.max(...times) : Date.now();
  const maxvol = Math.max(1, ...contacts.map((c) => (recv.get(c) ?? 0) + (sent.get(c) ?? 0)));
  const scores: Record<string, Record<string, number>> = {};
  for (const c of contacts) {
    const r = recv.get(c) ?? 0, s = sent.get(c) ?? 0, vol = r + s;
    const lastTimes = n.emails.filter((e) => e.dt && (e.from === c || e.to.includes(c))).map((e) => e.dt!.getTime());
    const last = lastTimes.length ? Math.max(...lastTimes) : now; // max of matching only (not global now)
    const recency = Math.max(0, 100 - Math.floor((now - last) / 86_400_000));
    scores[c] = {
      volume: Math.round((100 * vol) / maxvol), recency,
      reciprocity: Math.round((100 * Math.min(r, s)) / Math.max(r, s, 1)),
      depth: Math.min(100, vol * 4), sentiment: 50, sensitivity: 0,
    };
  }
  const data = RADAR_AXES.map((ax) => ({ axis: ax, scores: Object.fromEntries(contacts.map((c) => [c, scores[c][ax]])) }));
  return mk("relationship_profile_radar", data, { contacts, method: "keyword_fallback" });
}

// -------------------------------------------------------------------------- //
// public API                                                                 //
// -------------------------------------------------------------------------- //
const BUILDERS = [
  wVolume, wSentReceived, wWeekday, wHour, wHeatmap, wTopDomains, wGmailCategories, wUnread,
  wThreadLengths, wReciprocity, wPyramid, wThreadTimeline, wSignalNoise, wVolumeByCategory,
  wSourceComposition, wTreemap, wNeedsReply, wTopics, wSensitive, wRadar,
];

/** Build all 20 widgets from a parsed Gmail export (deterministic + keyword fallbacks). */
export function buildWidgets(payload: Raw): Widget[] {
  const n = normalize(payload);
  if (!n.emails.length) throw new Error("No emails found in this file.");
  return BUILDERS.map((b) => b(n));
}
