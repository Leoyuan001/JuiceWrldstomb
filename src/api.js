import { guessCountryFromTimezone } from "./countries.js";

const DEFAULT_API = "https://juicewrldstomb-api.leoyuan001.workers.dev";
const LOCAL_KEY = "juicewrldstomb-local-lights";
const VISITOR_KEY = "juicewrldstomb-visitor";
const TIMEOUT_MS = 6000;
let API = DEFAULT_API;

export function setApiBase(url) {
  if (url && /^https?:\/\//.test(url)) API = url.replace(/\/$/, "");
}

function isLocalHost() {
  return /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { counts: {}, litDay: null };
}
function saveLocal(s) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(s)); } catch {}
}

function summarize(counts, detected, extra = {}) {
  const countries = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([code, count]) => ({ code, count }))
    .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
  const total = countries.reduce((s, c) => s + c.count, 0);
  return { total, countryCount: countries.length, countries, detectedCountry: detected, ...extra };
}

function localStats() {
  return summarize(loadLocal().counts, guessCountryFromTimezone(), { local: true });
}

function localLight() {
  const s = loadLocal();
  const country = guessCountryFromTimezone();
  const day = new Date().toISOString().slice(0, 10);
  const alreadyLit = s.litDay === day;
  if (!alreadyLit) {
    s.counts[country] = (s.counts[country] || 0) + 1;
    s.litDay = day;
    saveLocal(s);
  }
  const sum = summarize(s.counts, country, { local: true });
  const rank = sum.countries.findIndex((c) => c.code === country) + 1;
  return { ok: true, alreadyLit, country, countryLights: s.counts[country] || 0, countryRank: rank, total: sum.total, countries: sum.countries, countryCount: sum.countryCount, local: true };
}

async function fetchJson(path, opts) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(API.replace(/\/$/, "") + path, { ...opts, signal: controller.signal });
    if (!r.ok) throw new Error(path + " " + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function getStats() {
  try {
    return await fetchJson("/api/stats", { method: "GET" });
  } catch {
    if (isLocalHost()) return localStats();
    return { total: 0, countryCount: 0, countries: [], detectedCountry: null, offline: true };
  }
}

function visitorId() {
  try {
    const saved = localStorage.getItem(VISITOR_KEY);
    if (saved && /^[0-9a-f-]{36}$/i.test(saved)) return saved;
  } catch {}
  const id = crypto.randomUUID();
  try { localStorage.setItem(VISITOR_KEY, id); } catch {}
  return id;
}

export async function claimVigil({ skip = false } = {}) {
  if (skip) return { ok: false, skipped: true, number: null };
  try {
    const data = await fetchJson("/api/vigil", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visitorId: visitorId() }),
    });
    const number = Number(data && data.number);
    if (data && data.ok && Number.isFinite(number) && number > 0) return { ok: true, number, country: data.country || null };
    return { ok: false, offline: true, number: null };
  } catch {
    return { ok: false, offline: true, number: null };
  }
}

export async function lightCountry({ skip = false } = {}) {
  if (skip) {
    const stats = await getStats();
    return { ok: true, alreadyLit: true, skipped: true, country: stats.detectedCountry, countryLights: 0, countryRank: 0, ...stats };
  }
  try {
    return await fetchJson("/api/light", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  } catch {
    if (isLocalHost()) return localLight();
    return { ok: false, offline: true, countries: [], countryCount: 0, total: 0 };
  }
}
