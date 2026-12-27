// Country metadata for the Dark Earth finale: [lat, lon, en, zh-CN, zh-TW]
// Used by the local preview fallback (src/api.js) and the globe renderer.
export const COUNTRIES = {
  US: [39.8, -98.6, "United States", "美国", "美國"],
  CA: [56.1, -106.3, "Canada", "加拿大", "加拿大"],
  MX: [23.6, -102.5, "Mexico", "墨西哥", "墨西哥"],
  BR: [-14.2, -51.9, "Brazil", "巴西", "巴西"],
  AR: [-38.4, -63.6, "Argentina", "阿根廷", "阿根廷"],
  CL: [-35.7, -71.5, "Chile", "智利", "智利"],
  CO: [4.6, -74.3, "Colombia", "哥伦比亚", "哥倫比亞"],
  PE: [-9.2, -75.0, "Peru", "秘鲁", "秘魯"],
  GB: [54.0, -2.5, "United Kingdom", "英国", "英國"],
  IE: [53.1, -8.0, "Ireland", "爱尔兰", "愛爾蘭"],
  FR: [46.2, 2.2, "France", "法国", "法國"],
  DE: [51.2, 10.4, "Germany", "德国", "德國"],
  ES: [40.5, -3.7, "Spain", "西班牙", "西班牙"],
  PT: [39.4, -8.2, "Portugal", "葡萄牙", "葡萄牙"],
  IT: [41.9, 12.6, "Italy", "意大利", "意大利"],
  NL: [52.1, 5.3, "Netherlands", "荷兰", "荷蘭"],
  BE: [50.5, 4.5, "Belgium", "比利时", "比利時"],
  CH: [46.8, 8.2, "Switzerland", "瑞士", "瑞士"],
  AT: [47.5, 14.6, "Austria", "奥地利", "奧地利"],
  SE: [60.1, 18.6, "Sweden", "瑞典", "瑞典"],
  NO: [60.5, 8.5, "Norway", "挪威", "挪威"],
  DK: [56.3, 9.5, "Denmark", "丹麦", "丹麥"],
  FI: [61.9, 25.7, "Finland", "芬兰", "芬蘭"],
  PL: [51.9, 19.1, "Poland", "波兰", "波蘭"],
  CZ: [49.8, 15.5, "Czechia", "捷克", "捷克"],
  HU: [47.2, 19.5, "Hungary", "匈牙利", "匈牙利"],
  RO: [45.9, 25.0, "Romania", "罗马尼亚", "羅馬尼亞"],
  GR: [39.1, 21.8, "Greece", "希腊", "希臘"],
  UA: [48.4, 31.2, "Ukraine", "乌克兰", "烏克蘭"],
  RU: [61.5, 90.0, "Russia", "俄罗斯", "俄羅斯"],
  TR: [39.0, 35.2, "Türkiye", "土耳其", "土耳其"],
  IL: [31.0, 34.9, "Israel", "以色列", "以色列"],
  SA: [23.9, 45.1, "Saudi Arabia", "沙特阿拉伯", "沙特阿拉伯"],
  AE: [23.4, 53.8, "United Arab Emirates", "阿联酋", "阿聯酋"],
  EG: [26.8, 30.8, "Egypt", "埃及", "埃及"],
  MA: [31.8, -7.1, "Morocco", "摩洛哥", "摩洛哥"],
  NG: [9.1, 8.7, "Nigeria", "尼日利亚", "尼日利亞"],
  GH: [7.9, -1.0, "Ghana", "加纳", "加納"],
  KE: [-0.0, 37.9, "Kenya", "肯尼亚", "肯尼亞"],
  ZA: [-30.6, 22.9, "South Africa", "南非", "南非"],
  IN: [20.6, 79.0, "India", "印度", "印度"],
  PK: [30.4, 69.3, "Pakistan", "巴基斯坦", "巴基斯坦"],
  BD: [23.7, 90.4, "Bangladesh", "孟加拉国", "孟加拉國"],
  CN: [35.9, 104.2, "China", "中国", "中國"],
  HK: [22.3, 114.2, "Hong Kong", "中国香港", "中國香港"],
  TW: [23.7, 121.0, "Taiwan", "中国台湾", "中國台灣"],
  JP: [36.2, 138.3, "Japan", "日本", "日本"],
  KR: [35.9, 127.8, "South Korea", "韩国", "韓國"],
  MN: [46.9, 103.8, "Mongolia", "蒙古", "蒙古"],
  TH: [15.9, 100.99, "Thailand", "泰国", "泰國"],
  VN: [14.1, 108.3, "Vietnam", "越南", "越南"],
  MY: [4.2, 101.98, "Malaysia", "马来西亚", "馬來西亞"],
  SG: [1.35, 103.8, "Singapore", "新加坡", "新加坡"],
  ID: [-0.8, 113.9, "Indonesia", "印度尼西亚", "印度尼西亞"],
  PH: [12.9, 121.8, "Philippines", "菲律宾", "菲律賓"],
  AU: [-25.3, 133.8, "Australia", "澳大利亚", "澳大利亞"],
  NZ: [-40.9, 174.9, "New Zealand", "新西兰", "新西蘭"],
};

export function flagEmoji(code) {
  if (!code || code.length !== 2 || code === "XX") return "🏳";
  const A = 0x1f1e6;
  return String.fromCodePoint(A + code.charCodeAt(0) - 65, A + code.charCodeAt(1) - 65);
}

const DISPLAY_LOCALES = {
  en: ["en"],
  "zh-CN": ["zh-CN", "zh"],
  "zh-TW": ["zh-TW", "zh-Hant"],
  fr: ["fr"],
  ru: ["ru"],
  es: ["es"],
  pt: ["pt"],
  hi: ["hi"],
  de: ["de", "de-DE"],
};

export function countryName(code, lang) {
  if (!code || code === "XX") return code || "—";
  const locales = DISPLAY_LOCALES[lang] || [lang || "en"];
  try {
    const dn = new Intl.DisplayNames(locales, { type: "region" });
    const n = dn.of(code);
    if (n && n !== code) return n;
  } catch (e) {}
  const c = COUNTRIES[code];
  if (!c) return code;
  if (lang === "zh-CN") return c[3];
  if (lang === "zh-TW") return c[4];
  return c[2];
}

export function countryLatLon(code) {
  const c = COUNTRIES[code];
  return c ? [c[0], c[1]] : null;
}

// Rough timezone -> country guess, used only by the local preview fallback
// (the real backend uses Cloudflare's request.cf.country).
const TZ_COUNTRY = {
  "Asia/Shanghai": "CN", "Asia/Chongqing": "CN", "Asia/Urumqi": "CN", "Asia/Harbin": "CN",
  "Asia/Hong_Kong": "HK", "Asia/Taipei": "TW", "Asia/Tokyo": "JP", "Asia/Seoul": "KR",
  "Asia/Kolkata": "IN", "Asia/Calcutta": "IN", "Asia/Singapore": "SG", "Asia/Bangkok": "TH",
  "Asia/Jakarta": "ID", "Asia/Manila": "PH", "Asia/Kuala_Lumpur": "MY", "Asia/Dubai": "AE",
  "Europe/London": "GB", "Europe/Paris": "FR", "Europe/Berlin": "DE", "Europe/Madrid": "ES",
  "Europe/Lisbon": "PT", "Europe/Rome": "IT", "Europe/Moscow": "RU", "Europe/Amsterdam": "NL",
  "America/New_York": "US", "America/Chicago": "US", "America/Denver": "US", "America/Los_Angeles": "US",
  "America/Phoenix": "US", "America/Toronto": "CA", "America/Vancouver": "CA", "America/Mexico_City": "MX",
  "America/Sao_Paulo": "BR", "America/Argentina/Buenos_Aires": "AR", "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU", "Pacific/Auckland": "NZ", "Africa/Lagos": "NG", "Africa/Johannesburg": "ZA",
};

export function guessCountryFromTimezone() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (TZ_COUNTRY[tz]) return TZ_COUNTRY[tz];
  } catch (e) {}
  return "US";
}
