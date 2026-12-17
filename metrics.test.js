import test from "node:test";
import assert from "node:assert/strict";
import { clean, summary, trend } from "./metrics.js";
import { readFileSync } from "node:fs";

const rows = clean(JSON.parse(readFileSync("service-usage.json")));
test("remove duplicate but preserve distinct Oct 19 payments rows", () => {
  assert.equal(rows.length, 240);
  assert.equal(
    rows.filter((r) => r.service === "payments-api" && r.date === "2026-10-19")
      .length,
    2,
  );
  assert.deepEqual(summary(rows), {
    requests: 44817354,
    errors: 168255,
    rate: (100 * 168255) / 44817354,
    cost: 16860.28,
    peak: 1389,
  });
});
test("missing values stay unknown and valid traffic survives", () => {
  const result = summary(
    clean([
      { service: "a", cost_usd: -1, p95_ms: null, requests: 12, errors: 1 },
    ]),
  );
  assert.equal(result.cost, null);
  assert.equal(result.peak, null);
  assert.equal(result.requests, 12);
  assert.equal(summary([]).rate, null);
});
test("rates are weighted by requests", () => {
  assert.equal(
    summary([
      { requests: 1, errors: 1 },
      { requests: 99, errors: 0 },
    ]).rate,
    1,
  );
});
test("search alert compares the latest two weeks", () => {
  const days = rows.filter((r) => r.service === "search").map((r) => [r]);
  const change = trend(days);
  assert.equal(change.previous.toFixed(2), "0.84");
  assert.equal(change.recent.toFixed(2), "2.70");
  assert.ok(change.rising);
  assert.equal(trend([days[0]]), null);
});
