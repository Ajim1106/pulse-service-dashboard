export function clean(rows) {
  const seen = new Set();
  return rows
    .filter((row) => {
      const key = JSON.stringify(row);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((r) => ({
      ...r,
      service: r.service.trim().toLowerCase(),
      cost_usd: r.cost_usd < 0 ? null : r.cost_usd,
    }));
}

export function summary(rows) {
  const sum = (key) => rows.reduce((a, r) => a + r[key], 0);
  const requests = sum("requests"),
    errors = sum("errors");
  const costs = rows.filter((r) => r.cost_usd != null);
  const latency = rows.map((r) => r.p95_ms).filter((v) => v != null);
  return {
    requests: rows.length ? requests : null,
    errors,
    rate: requests ? (100 * errors) / requests : null,
    cost: costs.length
      ? costs.reduce((a, r) => a + Math.round(r.cost_usd * 100), 0) / 100
      : null,
    peak: latency.length ? Math.max(...latency) : null,
  };
}

export function trend(days) {
  const n = Math.min(7, Math.floor(days.length / 2));
  if (!n) return null;
  const previous = summary(days.slice(-2 * n, -n).flat()).rate;
  const recent = summary(days.slice(-n).flat()).rate;
  if (previous == null || recent == null) return null;
  return { previous, recent, n, rising: recent - previous >= 0.5 };
}
