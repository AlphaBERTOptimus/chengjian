import { parseCookies } from "./auth.mjs";

/**
 * 注册来源记录（首次触达）。前端落地时若 URL 带 UTM 或 referrer 是外站，
 * 把渠道标记写进第一方 cookie `cj_src`（90 天，SameSite=Lax，已有不覆盖）；
 * 注册建号时服务端读 cookie、清洗后写入 user.source，只写一次不更新。
 * 只记渠道标记、来源域名（不含完整链接）和首次落地路径；不记 IP、UA、
 * 设备指纹、浏览轨迹，不用第三方统计、不设跨站 cookie。
 * 后台只出聚合计数（/api/admin/sources 与 .csv），不返回用户明细。
 */

export const SOURCE_COOKIE = "cj_src";
export const SOURCE_COOKIE_MAX_AGE_SECONDS = 90 * 24 * 60 * 60;

const UTM_PATTERN = /^[a-z0-9_-]+$/;
const HOST_PATTERN = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;
const PATH_PATTERN = /^\/[a-z0-9\-._~!$&'()*+,;=:@%\/]*$/i;

function cleanUtm(value) {
  const text = String(value || "").trim().toLowerCase().slice(0, 40);
  return UTM_PATTERN.test(text) ? text : "";
}

function cleanHost(value) {
  let host = String(value || "").trim().toLowerCase();
  // 前端只传域名；万一传了完整 URL，也只取域名，不存路径和查询串。
  if (host.includes("://")) {
    try { host = new URL(host).hostname; } catch { return ""; }
  }
  host = host.split("/")[0].split(":")[0].slice(0, 100);
  return HOST_PATTERN.test(host) ? host : "";
}

function cleanPath(value) {
  const path = String(value || "").trim().split("?")[0].split("#")[0].slice(0, 200);
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "";
  return PATH_PATTERN.test(path) ? path : "";
}

function cleanTime(value) {
  const time = Date.parse(String(value || ""));
  if (!Number.isFinite(time)) return "";
  // 首次落地时间不能在未来（留 5 分钟时钟误差），太旧的也不可信。
  if (time > Date.now() + 5 * 60 * 1000) return "";
  if (time < Date.now() - 366 * 24 * 60 * 60 * 1000) return "";
  return new Date(time).toISOString();
}

/**
 * 清洗一份来源记录。全部字段可选；一个有效字段都没有时返回 null，
 * 调用方记 direct/unknown（聚合时归 unknown，不阻塞注册）。
 */
export function sanitizeSource(raw) {
  if (!raw || typeof raw !== "object") return null;
  const source = {
    utmSource: cleanUtm(raw.utmSource),
    utmMedium: cleanUtm(raw.utmMedium),
    utmCampaign: cleanUtm(raw.utmCampaign),
    referrerHost: cleanHost(raw.referrerHost),
    landingPath: cleanPath(raw.landingPath),
    firstSeenAt: cleanTime(raw.firstSeenAt),
    signupPath: cleanPath(raw.signupPath),
  };
  const hasSignal = source.utmSource || source.utmMedium || source.utmCampaign || source.referrerHost;
  return hasSignal ? source : null;
}

/** 从注册请求的 cj_src cookie 读来源；缺失或非法一律 null（记 unknown）。 */
export function sourceFromRequest(req, signupPath = "") {
  const raw = parseCookies(req)[SOURCE_COOKIE] || "";
  if (!raw || raw.length > 1000) return null;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  return sanitizeSource({ ...parsed, signupPath: signupPath || parsed.signupPath });
}

function inRange(iso, fromMs, toMs) {
  const time = Date.parse(String(iso || ""));
  if (!Number.isFinite(time)) return false;
  if (fromMs && time < fromMs) return false;
  if (toMs && time > toMs) return false;
  return true;
}

function weekKey(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  // ISO 周（周一为一周开始），用 UTC 算，避免时区把周界算歪。
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const weekday = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - weekday);
  const yearStart = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((day - yearStart) / 86400000) + 1) / 7);
  return `${day.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function topCounts(rows, limit = 20) {
  return [...rows.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
    .slice(0, limit);
}

/**
 * 注册来源聚合：只返回计数，不返回邮箱/手机号/用户明细。
 * from/to 按注册时间（user.createdAt）过滤，格式 YYYY-MM-DD 或 ISO。
 */
export function aggregateSources(users, { from = "", to = "" } = {}) {
  const fromMs = from ? Date.parse(from) : 0;
  const toMs = to ? Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(to) ? `${to}T23:59:59.999Z` : to) : 0;
  const rows = (Array.isArray(users) ? users : []).filter((user) => inRange(user?.createdAt, fromMs, toMs));
  const byChannel = new Map();
  const byReferrer = new Map();
  const byLanding = new Map();
  const byWeek = new Map();
  let unknown = 0;
  for (const user of rows) {
    const source = sanitizeSource(user?.source);
    if (!source) {
      unknown += 1;
    } else {
      const channel = [source.utmSource || "-", source.utmMedium || "-", source.utmCampaign || "-"].join(" / ");
      byChannel.set(channel, (byChannel.get(channel) || 0) + 1);
      if (source.referrerHost) byReferrer.set(source.referrerHost, (byReferrer.get(source.referrerHost) || 0) + 1);
      if (source.landingPath) byLanding.set(source.landingPath, (byLanding.get(source.landingPath) || 0) + 1);
    }
    const week = weekKey(user.createdAt);
    if (week) byWeek.set(week, (byWeek.get(week) || 0) + 1);
  }
  const total = rows.length;
  return {
    total,
    unknown,
    unknownShare: total ? Math.round((unknown / total) * 1000) / 1000 : 0,
    byChannel: topCounts(byChannel, 100).map(({ key, count }) => {
      const [utmSource, utmMedium, utmCampaign] = key.split(" / ");
      return { utmSource, utmMedium, utmCampaign, count };
    }),
    byReferrerHost: topCounts(byReferrer).map(({ key, count }) => ({ referrerHost: key, count })),
    byLandingPath: topCounts(byLanding).map(({ key, count }) => ({ landingPath: key, count })),
    byWeek: [...byWeek.entries()].sort().map(([week, count]) => ({ week, count })),
  };
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** 聚合表转 CSV（同 /api/admin/sources 口径，只计数）。 */
export function sourcesCsv(aggregate) {
  const lines = ["section,key,count"];
  lines.push(`total,registrations,${aggregate.total}`);
  lines.push(`total,unknown,${aggregate.unknown}`);
  for (const row of aggregate.byChannel) {
    lines.push(["channel", `${row.utmSource} / ${row.utmMedium} / ${row.utmCampaign}`, row.count].map(csvCell).join(","));
  }
  for (const row of aggregate.byReferrerHost) {
    lines.push(["referrer_host", row.referrerHost, row.count].map(csvCell).join(","));
  }
  for (const row of aggregate.byLandingPath) {
    lines.push(["landing_path", row.landingPath, row.count].map(csvCell).join(","));
  }
  for (const row of aggregate.byWeek) {
    lines.push(["week", row.week, row.count].map(csvCell).join(","));
  }
  return `${lines.join("\n")}\n`;
}
