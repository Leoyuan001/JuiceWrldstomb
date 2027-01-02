// JuiceWrldstomb global country-lighting API (Cloudflare Workers + D1).
// Privacy: the raw visitor IP is never stored. Only a daily salted SHA-256 hash is kept
// in daily_lights to enforce one light per IP per UTC day.
// Vigil order: a visitor id is hashed before storage. Raw IPs are not used for the pass number.
// Claiming a pass number never lights a country; only POST /api/light does.
// vigil_daily keeps a daily salted hash of the network to cap new pass numbers per UTC day.

const LOCAL_ORIGIN = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;
const DEFAULT_VIGIL_DAILY_LIMIT = 20;
const VISITOR_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function allowedOrigin(origin, env) {
  if (!origin) return null;
  const list = String(env.ALLOWED_ORIGINS || "https://leoyuan001.github.io,https://juicewrldstomb.leoyuan001.workers.dev")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (list.includes(origin)) return origin;
  if (LOCAL_ORIGIN.test(origin)) return origin;
  return null;
}

function corsHeaders(request, env) {
  const origin = allowedOrigin(request.headers.get("Origin"), env);
  const h = {
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin) h["Access-Control-Allow-Origin"] = origin;
  return h;
}

function json(data, status, request, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...corsHeaders(request, env) },
  });
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function normalizeCountry(c) {
  if (!c || typeof c !== "string") return "XX";
  const up = c.toUpperCase();
  if (!/^[A-Z]{2}$/.test(up) || up === "T1") return "XX";
  return up;
}

async function readCountries(env) {
  const { results } = await env.DB.prepare(
    "SELECT country_code AS code, count FROM country_lights WHERE count > 0 ORDER BY count DESC, country_code ASC"
  ).all();
  const countries = (results || []).map((r) => ({ code: r.code, count: Number(r.count) }));
  const total = countries.reduce((s, c) => s + c.count, 0);
  return { countries, total, countryCount: countries.length };
}

async function handleStats(request, env) {
  const { countries, total, countryCount } = await readCountries(env);
  return json({ total, countryCount, countries, detectedCountry: (request.cf && request.cf.country) || "US" }, 200, request, env);
}

async function handleLight(request, env) {
  const country = normalizeCountry(request.cf && request.cf.country);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const day = new Date().toISOString().slice(0, 10);
  const salt = env.DAILY_SALT || "juice999-default-salt";
  const ipHash = await sha256Hex(ip + "|" + day + "|" + salt);
  const now = new Date().toISOString();

  // Remove hashes from previous days (they are useless after the day rolls over).
  await env.DB.prepare("DELETE FROM daily_lights WHERE day <> ?").bind(day).run();

  // Insert-if-absent: changes === 1 means this IP lights for the first time today.
  const ins = await env.DB.prepare(
    "INSERT OR IGNORE INTO daily_lights (ip_hash, day, country_code) VALUES (?, ?, ?)"
  ).bind(ipHash, day, country).run();
  const firstToday = !!(ins.meta && ins.meta.changes === 1);

  let alreadyLit = !firstToday;
  let creditedCountry = country;
  if (firstToday) {
    await env.DB.prepare(
      "INSERT INTO country_lights (country_code, count, updated_at) VALUES (?, 1, ?) ON CONFLICT(country_code) DO UPDATE SET count = count + 1, updated_at = excluded.updated_at"
    ).bind(country, now).run();
  } else {
    const prev = await env.DB.prepare("SELECT country_code FROM daily_lights WHERE ip_hash = ?").bind(ipHash).first();
    if (prev && prev.country_code) creditedCountry = prev.country_code;
  }

  const { countries, total, countryCount } = await readCountries(env);
  const idx = countries.findIndex((c) => c.code === creditedCountry);
  const countryLights = idx >= 0 ? countries[idx].count : 0;
  return json({
    ok: true,
    alreadyLit,
    country: creditedCountry,
    countryLights,
    countryRank: idx >= 0 ? idx + 1 : countries.length + 1,
    total,
    countryCount,
    countries,
  }, 200, request, env);
}

async function readVisitorId(request) {
  if (request.method === "GET") {
    const url = new URL(request.url);
    return url.searchParams.get("visitorId") || "";
  }
  try {
    const body = await request.json();
    return body && typeof body.visitorId === "string" ? body.visitorId : "";
  } catch {
    return "";
  }
}

async function ensureVigilTables(env) {
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS vigil_completions (visitor_hash TEXT PRIMARY KEY, number INTEGER NOT NULL UNIQUE, created_at TEXT NOT NULL, country TEXT)"
  ).run();
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS vigil_seq (id INTEGER PRIMARY KEY CHECK (id = 1), value INTEGER NOT NULL)"
  ).run();
  await env.DB.prepare("INSERT OR IGNORE INTO vigil_seq (id, value) VALUES (1, 0)").run();
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS vigil_daily (ip_hash TEXT PRIMARY KEY, day TEXT NOT NULL, count INTEGER NOT NULL)"
  ).run();
  const { results } = await env.DB.prepare("PRAGMA table_info(vigil_completions)").all();
  const hasCountry = (results || []).some((col) => col.name === "country");
  if (!hasCountry) {
    await env.DB.prepare("ALTER TABLE vigil_completions ADD COLUMN country TEXT").run();
  }
}

// One IPv6 subscriber controls a whole /64, so the limit applies to the prefix.
function networkKey(ip) {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const gap = tail === undefined ? [] : Array(Math.max(0, 8 - left.length - right.length)).fill("0");
  return [...left, ...gap, ...right].slice(0, 4).map((part) => part.padStart(4, "0")).join(":");
}

async function takeVigilQuota(request, env, salt) {
  const configured = Number(env.VIGIL_DAILY_LIMIT);
  const limit = Number.isInteger(configured) && configured > 0 ? configured : DEFAULT_VIGIL_DAILY_LIMIT;
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const ipHash = await sha256Hex(networkKey(ip) + "|vigil-quota|" + day + "|" + salt);
  await env.DB.prepare("DELETE FROM vigil_daily WHERE day < ?").bind(day).run();
  const row = await env.DB.prepare(
    "INSERT INTO vigil_daily (ip_hash, day, count) VALUES (?, ?, 1) ON CONFLICT(ip_hash) DO UPDATE SET count = count + 1 WHERE count < ? RETURNING count"
  ).bind(ipHash, day, limit).first();
  return !!row;
}

async function claimVigilNumber(request, env, visitorHash, country, salt) {
  const existing = await env.DB.prepare("SELECT number, country FROM vigil_completions WHERE visitor_hash = ?").bind(visitorHash).first();
  if (existing && existing.number) {
    if (!existing.country && country) {
      await env.DB.prepare("UPDATE vigil_completions SET country = ? WHERE visitor_hash = ? AND country IS NULL").bind(country, visitorHash).run();
      return { number: Number(existing.number), created: false, country };
    }
    return { number: Number(existing.number), created: false, country: existing.country || country || null };
  }

  if (!(await takeVigilQuota(request, env, salt))) return null;

  for (let attempt = 0; attempt < 6; attempt++) {
    const seq = await env.DB.prepare("UPDATE vigil_seq SET value = value + 1 WHERE id = 1 RETURNING value").first();
    const number = Number(seq && seq.value);
    if (!number) throw new Error("vigil_seq");
    try {
      await env.DB.prepare(
        "INSERT INTO vigil_completions (visitor_hash, number, created_at, country) VALUES (?, ?, ?, ?)"
      ).bind(visitorHash, number, new Date().toISOString(), country || null).run();
      return { number, created: true, country: country || null };
    } catch {
      const again = await env.DB.prepare("SELECT number, country FROM vigil_completions WHERE visitor_hash = ?").bind(visitorHash).first();
      if (again && again.number) return { number: Number(again.number), created: false, country: again.country || country || null };
    }
  }
  throw new Error("vigil_claim");
}

async function handleVigil(request, env) {
  const visitorId = (await readVisitorId(request)).trim();
  if (!VISITOR_ID.test(visitorId)) return json({ ok: false, error: "invalid_visitor" }, 400, request, env);
  await ensureVigilTables(env);
  const salt = env.DAILY_SALT || "juice999-default-salt";
  const visitorHash = await sha256Hex(visitorId + "|vigil|" + salt);

  if (request.method === "GET") {
    const existing = await env.DB.prepare("SELECT number FROM vigil_completions WHERE visitor_hash = ?").bind(visitorHash).first();
    if (!existing) return json({ ok: true, found: false, number: null }, 200, request, env);
    return json({ ok: true, found: true, number: Number(existing.number), created: false }, 200, request, env);
  }

  const country = normalizeCountry(request.cf && request.cf.country);
  const claimed = await claimVigilNumber(request, env, visitorHash, country, salt);
  if (!claimed) return json({ ok: false, error: "rate_limited" }, 429, request, env);
  return json({ ok: true, found: true, number: claimed.number, created: claimed.created, country: claimed.country }, 200, request, env);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }
    if (request.method === "POST" && !allowedOrigin(request.headers.get("Origin"), env)) {
      return json({ ok: false, error: "forbidden_origin" }, 403, request, env);
    }
    try {
      if (url.pathname === "/api/stats" && request.method === "GET") return await handleStats(request, env);
      if (url.pathname === "/api/light" && request.method === "POST") return await handleLight(request, env);
      if (url.pathname === "/api/vigil" && (request.method === "GET" || request.method === "POST")) return await handleVigil(request, env);
      if (url.pathname === "/" || url.pathname === "/api/health") return json({ ok: true, service: "juicewrldstomb-api" }, 200, request, env);
      return json({ ok: false, error: "not_found" }, 404, request, env);
    } catch (e) {
      return json({ ok: false, error: "server_error" }, 500, request, env);
    }
  },
};
