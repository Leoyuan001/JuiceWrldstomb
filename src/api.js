import { guessCountryFromTimezone } from "./countries.js";

const API = "https://juicewrldstomb-api.leoyuan001.workers.dev";
const LOCAL_KEY = "juicewrldstomb-local-lights";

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
  const r = await fetch(API.replace(/\/$/, "") + path, opts);
  if (!r.ok) throw new Error(path + " " + r.status);
  return r.json();
}

export async function getStats() {
  try {
    return await fetchJson("/api/stats", { method: "GET" });
  } catch {
    if (isLocalHost()) return localStats();
    return { total: 0, countryCount: 0, countries: [], detectedCountry: null, offline: true };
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
