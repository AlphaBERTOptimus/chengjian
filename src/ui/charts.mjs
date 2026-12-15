/**
 * Dependency-free SVG charts for the monitoring report: donut, trend line,
 * radar, bars and grouped bars. Vector output stays sharp in print/PDF,
 * every chart carries data labels and a legend, and text alternatives are
 * provided via role="img" + aria-label plus the tables already on the page.
 */
const PALETTE = ["#7fb069", "#4a6fa5", "#c8a24a", "#b3261e", "#6a7ba2", "#8a8d93", "#3d8b7a", "#a26769"];

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
const r1 = (n) => Math.round(n * 10) / 10;

// Donut / pie for shares. items: [{label, value}] (counts or percents).
export function donutChart(items, { title = "", size = 180 } = {}) {
  const data = (items || []).filter((item) => item.value > 0);
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (!total) return "";
  const cx = size / 2, cy = size / 2, radius = size / 2 - 8, inner = radius * 0.58;
  let angle = -Math.PI / 2;
  const slices = data.map((item, index) => {
    const sweep = (item.value / total) * Math.PI * 2;
    const start = angle;
    angle += sweep;
    const end = angle;
    const large = sweep > Math.PI ? 1 : 0;
    const p = (a, rad) => `${r1(cx + rad * Math.cos(a))},${r1(cy + rad * Math.sin(a))}`;
    const path = data.length === 1
      ? `<circle cx="${cx}" cy="${cy}" r="${r1((radius + inner) / 2)}" fill="none" stroke="${PALETTE[index % PALETTE.length]}" stroke-width="${r1(radius - inner)}"/>`
      : `<path d="M${p(start, radius)} A${radius},${radius} 0 ${large} 1 ${p(end, radius)} L${p(end, inner)} A${inner},${inner} 0 ${large} 0 ${p(start, inner)} Z" fill="${PALETTE[index % PALETTE.length]}"/>`;
    const pct = Math.round((item.value / total) * 100);
    return { path, legend: `<li><i style="background:${PALETTE[index % PALETTE.length]}"></i>${esc(item.label)} ${pct}%</li>`, label: `${item.label} ${pct}%` };
  });
  return `<figure class="chart"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(title)}: ${esc(slices.map((s) => s.label).join(", "))}">${slices.map((s) => s.path).join("")}</svg><figcaption>${title ? `<strong>${esc(title)}</strong>` : ""}<ul class="chart-legend">${slices.map((s) => s.legend).join("")}</ul></figcaption></figure>`;
}

// Multi-series trend line. series: [{label, points:[{x label, y 0-100}]}]
export function trendChart(series, { title = "", width = 640, height = 220 } = {}) {
  const usable = (series || []).filter((item) => item.points?.length);
  if (!usable.length) return "";
  const pad = { l: 36, r: 16, t: 16, b: 28 };
  const labels = usable[0].points.map((point) => point.x);
  const x = (i) => pad.l + (labels.length === 1 ? (width - pad.l - pad.r) / 2 : (i / (labels.length - 1)) * (width - pad.l - pad.r));
  const y = (v) => pad.t + (1 - Math.max(0, Math.min(100, v)) / 100) * (height - pad.t - pad.b);
  const grid = [0, 25, 50, 75, 100].map((v) => `<line x1="${pad.l}" y1="${r1(y(v))}" x2="${width - pad.r}" y2="${r1(y(v))}" stroke="currentColor" opacity="0.15"/><text x="${pad.l - 4}" y="${r1(y(v) + 4)}" text-anchor="end" font-size="11" fill="currentColor">${v}%</text>`).join("");
  const lines = usable.map((item, index) => {
    const color = PALETTE[index % PALETTE.length];
    const points = item.points.map((point, i) => `${r1(x(i))},${r1(y(point.y))}`).join(" ");
    const dots = item.points.map((point, i) => `<circle cx="${r1(x(i))}" cy="${r1(y(point.y))}" r="3" fill="${color}"><title>${esc(item.label)} ${esc(point.x)} ${point.y}%</title></circle>${i === item.points.length - 1 ? `<text x="${r1(x(i))}" y="${r1(y(point.y) - 8)}" text-anchor="middle" font-size="12" fill="currentColor">${point.y}%</text>` : ""}`).join("");
    return `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.5"/>${dots}`;
  }).join("");
  const xLabels = labels.map((label, i) => (labels.length <= 8 || i % Math.ceil(labels.length / 8) === 0)
    ? `<text x="${r1(x(i))}" y="${height - 8}" text-anchor="middle" font-size="11" fill="currentColor">${esc(String(label).slice(5))}</text>` : "").join("");
  const legend = usable.map((item, index) => `<li><i style="background:${PALETTE[index % PALETTE.length]}"></i>${esc(item.label)}</li>`).join("");
  return `<figure class="chart chart-wide"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" style="max-width:100%;height:auto">${grid}${lines}${xLabels}</svg><figcaption>${title ? `<strong>${esc(title)}</strong>` : ""}<ul class="chart-legend">${legend}</ul></figcaption></figure>`;
}

// Radar for dimension scores. dims: [{label, value 0-100}]
export function radarChart(dims, { title = "", size = 240 } = {}) {
  const data = (dims || []).filter((item) => Number.isFinite(item.value));
  if (data.length < 3) return "";
  const cx = size / 2, cy = size / 2, radius = size / 2 - 42;
  const point = (i, value) => {
    const a = -Math.PI / 2 + (i / data.length) * Math.PI * 2;
    const rad = (Math.max(0, Math.min(100, value)) / 100) * radius;
    return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
  };
  const rings = [25, 50, 75, 100].map((v) => `<polygon points="${data.map((_, i) => point(i, v).map(r1).join(",")).join(" ")}" fill="none" stroke="currentColor" opacity="0.18"/>`).join("");
  const shape = `<polygon points="${data.map((item, i) => point(i, item.value).map(r1).join(",")).join(" ")}" fill="${PALETTE[0]}" fill-opacity="0.35" stroke="${PALETTE[0]}" stroke-width="2"/>`;
  const labels = data.map((item, i) => {
    const [lx, ly] = point(i, 122);
    return `<text x="${r1(lx)}" y="${r1(ly)}" text-anchor="middle" font-size="12" fill="currentColor">${esc(item.label)} ${Math.round(item.value)}</text>`;
  }).join("");
  return `<figure class="chart"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(title)}: ${esc(data.map((d) => `${d.label} ${Math.round(d.value)}`).join(", "))}">${rings}${shape}${labels}</svg><figcaption>${title ? `<strong>${esc(title)}</strong>` : ""}</figcaption></figure>`;
}

// Horizontal bars. items: [{label, value, display}]
export function barChart(items, { title = "", max = 100 } = {}) {
  const data = (items || []).filter((item) => Number.isFinite(item.value));
  if (!data.length) return "";
  const rows = data.map((item, index) => {
    const width = Math.max(0, Math.min(100, (item.value / max) * 100));
    return `<li class="chart-bar"><span class="chart-bar__label">${esc(item.label)}</span><span class="chart-bar__track"><span style="width:${r1(width)}%;background:${PALETTE[index % PALETTE.length]}"></span></span><span class="chart-bar__value">${esc(item.display ?? `${Math.round(item.value)}%`)}</span></li>`;
  }).join("");
  return `<figure class="chart chart-wide"><figcaption>${title ? `<strong>${esc(title)}</strong>` : ""}</figcaption><ul class="chart-bars">${rows}</ul></figure>`;
}

// Grouped bars for competitor comparison. groups: [{label, values:[{label,value}]}]
export function groupedBarChart(groups, { title = "" } = {}) {
  const data = (groups || []).filter((group) => group.values?.length);
  if (!data.length) return "";
  const seriesLabels = [...new Set(data.flatMap((group) => group.values.map((item) => item.label)))];
  const rows = data.map((group) => `<li><strong>${esc(group.label)}</strong><ul class="chart-bars">${group.values.map((item) => {
    const color = PALETTE[seriesLabels.indexOf(item.label) % PALETTE.length];
    return `<li class="chart-bar"><span class="chart-bar__label">${esc(item.label)}</span><span class="chart-bar__track"><span style="width:${r1(Math.max(0, Math.min(100, item.value)))}%;background:${color}"></span></span><span class="chart-bar__value">${Math.round(item.value)}%</span></li>`;
  }).join("")}</ul></li>`).join("");
  const legend = seriesLabels.map((label, index) => `<li><i style="background:${PALETTE[index % PALETTE.length]}"></i>${esc(label)}</li>`).join("");
  return `<figure class="chart chart-wide"><figcaption>${title ? `<strong>${esc(title)}</strong>` : ""}<ul class="chart-legend">${legend}</ul></figcaption><ul class="chart-groups">${rows}</ul></figure>`;
}
