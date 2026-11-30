const el = (id) => document.getElementById(id);
const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const energy = new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 });
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const unitRate = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 5,
});
const time = new Intl.DateTimeFormat(undefined, { dateStyle: "short", timeStyle: "short" });
const STALE_AFTER = 180_000;
const giB = 1024 ** 3;
let snapshot;
let fetchFailed = false;

function uptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  return [days ? `${days}d` : "", hours || days ? `${hours}h` : "", `${minutes}m`]
    .filter(Boolean).join(" ");
}

function drawChart(watts) {
  const canvas = el("power-chart");
  const context = canvas.getContext("2d");
  if (!context) return;
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.scale(scale, scale);
  const sampled = watts.filter((value) => value !== null);
  const max = Math.max(...sampled);
  const gridMax = Math.max(5, Math.ceil(max / 5) * 5);
  const left = 49;
  const right = width - 8;
  const top = 10;
  const bottom = height - 10;
  const styles = getComputedStyle(canvas);
  context.font = "11px monospace";
  context.textBaseline = "middle";

  for (const value of [0, gridMax / 2, gridMax]) {
    const y = bottom - value / gridMax * (bottom - top);
    context.strokeStyle = styles.getPropertyValue("--line").trim();
    context.beginPath();
    context.moveTo(left, y);
    context.lineTo(right, y);
    context.stroke();
    context.fillStyle = styles.getPropertyValue("--muted").trim();
    context.fillText(`${number.format(value)} W`, 5, y);
  }

  const binWidth = (right - left) / watts.length;
  context.fillStyle = styles.getPropertyValue("--olive").trim();
  for (const [index, value] of watts.entries()) {
    if (value === null) continue;
    const barHeight = Math.max(1, value / gridMax * (bottom - top));
    context.fillRect(left + index * binWidth, bottom - barHeight, binWidth, barHeight);
  }
}

function render() {
  if (!snapshot) {
    el("snapshot-status").textContent = fetchFailed ? "Server data unavailable" : "Loading server data…";
    return;
  }
  const { generated_at: generatedAt, system, power } = snapshot;
  const updated = time.format(generatedAt * 1000);
  const stale = Date.now() - generatedAt * 1000 > STALE_AFTER;
  el("snapshot-status").textContent = stale
    ? `Snapshot out of date · last updated ${updated}`
    : fetchFailed ? `Refresh failed · last updated ${updated}` : `Updated ${updated}`;
  el("live-watts").textContent = !stale && power.watts !== null ? `${number.format(power.watts)} W` : "—";
  const lastReading = power.last_reading_at === null ? "" : ` · last reading ${time.format(power.last_reading_at * 1000)}`;
  const meterStatus = {
    online: stale ? "Live reading unavailable" : "Latest meter reading",
    offline: "Meter unavailable",
    unconfigured: "Energy meter not configured",
  };
  el("meter-status").textContent = meterStatus[power.state] + (power.state === "online" && !stale ? "" : lastReading);
  el("rate").textContent = power.rate === null ? "Electricity rate not set" : `${unitRate.format(power.rate)}/kWh`;

  let hasPartial = false;
  for (const [period, summary] of Object.entries(power.periods)) {
    const row = el(period);
    const available = summary.kwh !== null;
    const estimated = available && power.rate !== null ? summary.kwh * power.rate : null;
    row.cells[1].textContent = available
      ? `${energy.format(summary.kwh)} kWh${summary.partial ? " (partial)" : ""}` : "—";
    row.cells[2].textContent = estimated === null ? "—" : estimated > 0 && estimated < 0.01
      ? `<${money.format(0.01)}` : money.format(estimated);
    hasPartial ||= available && summary.partial;
  }
  el("coverage").hidden = !hasPartial;

  const watts = power.chart.watts;
  const sampled = watts.filter((value) => value !== null);
  el("history").hidden = sampled.length === 0;
  if (sampled.length) {
    const peak = number.format(Math.max(...sampled));
    el("chart-summary").textContent = `Peak 5-minute average ${peak} W`;
    drawChart(watts);
  }

  el("uptime").textContent = uptime(system.uptime_seconds);
  el("temperature").textContent = system.cpu_celsius === null ? "Unavailable" : `${number.format(system.cpu_celsius)} °C`;
  el("disk").textContent = `${number.format(system.disk_used_bytes / giB)} / ${number.format(system.disk_total_bytes / giB)} GiB`;
  for (const [service, state] of Object.entries(system.services)) {
    el(service).textContent = state;
    el(service).dataset.active = state === "active";
  }
}

async function refresh() {
  try {
    const response = await fetch("data.json", { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Snapshot returned HTTP ${response.status}`);
    snapshot = await response.json();
    fetchFailed = false;
  } catch {
    fetchFailed = true;
  }
  render();
}

window.addEventListener("resize", () => {
  if (snapshot && !el("history").hidden) drawChart(snapshot.power.chart.watts);
});
await refresh();
setInterval(refresh, 30_000);
