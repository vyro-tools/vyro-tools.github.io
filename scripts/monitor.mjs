// VYRO monitor: runs daily in GitHub Actions. For every tool it checks the pricing page,
// the blog/changelog feed and recent news, and records changes in Supabase.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

const SB = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SECRET || "";
if (!SB || !KEY) { console.error("Missing SUPABASE_URL or SUPABASE_SECRET"); process.exit(1); }
const UA = "VYRO-Monitor/1.0 (+https://vyro-tools.github.io)";
const NEWS = process.env.NEWS_URL || "https://news.google.com/rss/search";
const CONC = Number(process.env.CONCURRENCY || 6);
const DEADLINE = Date.now() + Number(process.env.MAX_MINUTES || 70) * 60000;
const DAY = 864e5, UPDATE_DAYS = 30, NEWS_DAYS = 14, FEED_RETRY_DAYS = 7;

const sha = (s) => createHash("sha1").update(String(s)).digest("hex").slice(0, 16);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const H = { apikey: KEY, "Content-Type": "application/json" };
if (KEY.startsWith("eyJ")) H.Authorization = "Bearer " + KEY;

async function sb(path, opts = {}) {
  const r = await fetch(SB + "/rest/v1/" + path, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  if (!r.ok) throw new Error(`Supabase ${r.status} on ${path.split("?")[0]}: ${(await r.text()).slice(0, 200)}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

async function get(url, ms = 12000, max = 1500000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,application/xml,text/xml;q=0.9,*/*;q=0.5" }, redirect: "follow", signal: c.signal });
    if (!r.ok) return { ok: false, status: r.status };
    return { ok: true, status: r.status, text: (await r.text()).slice(0, max), url: r.url };
  } catch (e) {
    return { ok: false, status: 0, err: String(e.message || e) };
  } finally { clearTimeout(t); }
}

// robots.txt (simple approximation: prefix rules, longest match wins; rules with wildcards are ignored)
const robots = new Map();
async function allowed(url) {
  let u; try { u = new URL(url); } catch { return false; }
  if (!robots.has(u.origin)) {
    const rules = [];
    const r = await get(u.origin + "/robots.txt", 8000, 200000);
    if (r.ok && /user-agent/i.test(r.text)) {
      let applies = false, inGroup = false;
      for (const raw of r.text.split(/\r?\n/)) {
        const line = raw.replace(/#.*/, "").trim();
        const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
        if (!m) continue;
        const k = m[1].toLowerCase(), v = m[2].trim();
        if (k === "user-agent") { if (!inGroup) applies = false; inGroup = true; if (v === "*" || /vyro/i.test(v)) applies = true; }
        else { inGroup = false; if (applies && (k === "disallow" || k === "allow") && v && !/[*$]/.test(v.replace(/\*$/, ""))) rules.push([k, v.replace(/\*$/, "")]); }
      }
    }
    robots.set(u.origin, rules);
  }
  const p = u.pathname + u.search;
  let best = null;
  for (const [k, v] of robots.get(u.origin)) if (p.startsWith(v) && (!best || v.length > best[1].length)) best = [k, v];
  return !best || best[0] === "allow";
}

const decode = (s) => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const strip = (h) => decode(String(h).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

// Recurring plan prices only, e.g. "$20/mo", "€199/yr"
function extractPrices(html) {
  const text = strip(html), out = new Set();
  const re = /([$€£])\s?(\d{1,4}(?:\.\d{1,2})?)(?=[^$€£]{0,25}?(month|\bmo\b|year|\byr\b|annual))/gi;
  let m;
  while ((m = re.exec(text)) && out.size < 40) {
    const unit = /^m/i.test(m[3]) ? "mo" : "yr";
    out.add(`${m[1]}${parseFloat(m[2])}/${unit}`);
  }
  return [...out].sort();
}
const minMonthly = (a) => { const v = a.filter((x) => x.endsWith("/mo")).map((x) => parseFloat(x.slice(1))); return v.length ? Math.min(...v) : null; };

function discoverFeed(html, base) {
  const m = html.match(/<link[^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]*>/i);
  const h = m && m[0].match(/href=["']([^"']+)["']/i);
  if (!h) return null;
  try { return new URL(decode(h[1]), base).href; } catch { return null; }
}

function parseFeed(xml) {
  const items = [], re = /<(item|entry)[\s>][\s\S]*?<\/\1>/gi;
  let m;
  while ((m = re.exec(xml)) && items.length < 10) {
    const b = m[0];
    const title = strip((b.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "");
    let link = "";
    for (const lt of b.match(/<link\b[^>]*>(?:[\s\S]*?<\/link>)?/gi) || []) {
      const rel = (lt.match(/rel=["']([^"']+)["']/i) || [])[1];
      if (rel && rel !== "alternate") continue;
      link = (lt.match(/href=["']([^"']+)["']/i) || [])[1] || strip(lt);
      if (link) break;
    }
    const d = (b.match(/<(pubDate|published|updated|dc:date)[^>]*>([\s\S]*?)<\/\1>/i) || [])[2];
    const date = d ? new Date(decode(d).trim()) : null;
    const src = strip((b.match(/<source[^>]*>([\s\S]*?)<\/source>/i) || [])[1] || "");
    if (title && link) items.push({ title, link: decode(link).trim(), date: date && !isNaN(date) ? date : null, src });
  }
  return items;
}

let newsBlocked = false;
async function newsFor(name) {
  if (newsBlocked) return [];
  await sleep(300);
  const r = await get(`${NEWS}?q=${encodeURIComponent(`"${name}" AI`)}&hl=en-US&gl=US&ceid=US:en`, 12000, 800000);
  if (!r.ok) { if (r.status === 429 || r.status === 403) { newsBlocked = true; console.warn("News source is rate-limiting; skipping news for this run."); } return []; }
  const needle = name.toLowerCase();
  return parseFeed(r.text).filter((i) => i.date && Date.now() - i.date < NEWS_DAYS * DAY && i.title.toLowerCase().includes(needle)).slice(0, 3);
}

const stats = { tools: 0, checked: 0, pricing_ok: 0, feeds_ok: 0, robots_blocked: 0, events_added: 0, news_blocked: false };

async function checkTool(t, w) {
  const events = [], now = new Date();
  const patch = { tool_url: t.url, feed_url: w.feed_url ?? null, feed_checked: w.feed_checked ?? null, prices: w.prices || [], candidate: w.candidate ?? null, last_checked: now.toISOString(), last_status: "ok" };
  let origin; try { origin = new URL(t.url).origin; } catch { patch.last_status = "bad_url"; return { events, patch }; }
  const okSite = await allowed(t.url);
  if (!okSite) { stats.robots_blocked++; patch.last_status = "robots"; }

  if (okSite) {
    // 1) pricing
    const cands = w.pricing_url ? [w.pricing_url] : ["/pricing", "/plans", "/pricing/"].map((p) => origin + p);
    let found = null, status = "no_prices";
    for (const u of cands) {
      if (!(await allowed(u))) { status = "robots"; continue; }
      const r = await get(u);
      if (!r.ok) { if (status === "no_prices") status = r.status ? "http_" + r.status : "unreachable"; continue; }
      const p = extractPrices(r.text);
      if (p.length) { found = { url: r.url || u, prices: p }; break; }
      status = "no_prices";
    }
    if (found) {
      stats.pricing_ok++;
      const old = patch.prices, same = JSON.stringify(old) === JSON.stringify(found.prices);
      if (!old.length || same) { patch.prices = found.prices; patch.candidate = null; }
      else if (JSON.stringify(patch.candidate) === JSON.stringify(found.prices)) {
        // seen on two consecutive runs: confirmed
        const a = minMonthly(old), b = minMonthly(found.prices);
        const dir = a != null && b != null ? (b > a ? "زيادة محتملة" : b < a ? "انخفاض محتمل" : "تغيّر محتمل") : "تغيّر محتمل";
        events.push({ tool_url: t.url, tool_name: t.name, kind: "price", title: `${dir} في أسعار ${t.name}`, detail: `قبل: ${old.join("، ")} | بعد: ${found.prices.join("، ")}`, source_url: found.url, published_at: now.toISOString(), fingerprint: "price:" + sha(t.url + JSON.stringify(found.prices)) });
        patch.prices = found.prices; patch.candidate = null;
      } else patch.candidate = found.prices; // first sighting: wait for confirmation
      patch.last_status = "ok";
    } else patch.last_status = status;

    // 2) updates (blog/changelog feed)
    const due = !w.feed_checked || Date.now() - new Date(w.feed_checked) > FEED_RETRY_DAYS * DAY;
    if (!patch.feed_url && due) {
      const home = await get(t.url);
      patch.feed_url = home.ok ? discoverFeed(home.text, home.url || t.url) : null;
      patch.feed_checked = now.toISOString();
    }
    if (patch.feed_url && (await allowed(patch.feed_url))) {
      const f = await get(patch.feed_url, 12000, 800000);
      if (f.ok) {
        stats.feeds_ok++;
        for (const i of parseFeed(f.text)) {
          if (!i.date || Date.now() - i.date > UPDATE_DAYS * DAY) continue;
          events.push({ tool_url: t.url, tool_name: t.name, kind: "update", title: i.title, detail: "من مدونة أو سجل تحديثات الأداة", source_url: i.link, published_at: i.date.toISOString(), fingerprint: "upd:" + sha(i.link) });
        }
      }
    }
  }

  // 3) news (independent of the tool's own site)
  for (const i of await newsFor(t.name)) {
    events.push({ tool_url: t.url, tool_name: t.name, kind: "news", title: i.title, detail: i.src || null, source_url: i.link, published_at: i.date.toISOString(), fingerprint: "news:" + sha(i.link) });
  }
  return { events, patch };
}

async function main() {
  const tools = (await sb("tools?select=name,url&limit=5000")).filter((t) => t.url && t.name);
  const watch = new Map((await sb("tool_watch?select=*&limit=5000")).map((r) => [r.tool_url, r]));
  stats.tools = tools.length;
  const allEvents = [], patches = [];
  let i = 0;
  await Promise.all(Array.from({ length: CONC }, async () => {
    while (i < tools.length && Date.now() < DEADLINE) {
      const t = tools[i++];
      try {
        const { events, patch } = await checkTool(t, watch.get(t.url) || {});
        allEvents.push(...events); patches.push(patch); stats.checked++;
      } catch (e) { console.warn("tool failed:", t.name, e.message); }
    }
  }));
  stats.news_blocked = newsBlocked;
  for (let k = 0; k < patches.length; k += 100)
    await sb("tool_watch?on_conflict=tool_url", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(patches.slice(k, k + 100)) });
  for (let k = 0; k < allEvents.length; k += 100) {
    const added = await sb("tool_events?on_conflict=fingerprint&select=id", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=representation" }, body: JSON.stringify(allEvents.slice(k, k + 100)) });
    stats.events_added += (added || []).length;
  }
  writeFileSync("monitor-status.json", JSON.stringify({ run_at: new Date().toISOString(), ...stats }, null, 1));
  console.log(JSON.stringify(stats));
}
main().catch((e) => { console.error(e); process.exit(1); });
