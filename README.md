# Pulse — service operations dashboard

Run **npm start** from this directory with Node.js 22 and npm, then open http://localhost:3000. No dependency installation or API key is needed. Set PORT to change the port. Run **npm test** for the data tests.

## First investigation

Select **Inspect service** to isolate search. Its error rate rose from 0.84% on October 17–23 to 2.70% on October 24–30. On October 30 alone it recorded 9,911 errors and a daily p95 of 1,389 ms. Check search deployments and downstream latency around October 21, when the increase began. The data cannot identify a cause.

Service and inclusive date filters update the whole dashboard. The search box narrows the table only. Select any service name to inspect it. Switch the chart between requests, error rate and cost.

## Design and assumptions

- server.js loads the [October 2026 snapshot](https://hiring.id8devhub.com/datasets/service-usage.json) once. GET /api/usage returns cleaned rows. Try /api/usage?service=search&from=2026-10-24&to=2026-10-30.
- metrics.js contains the cleaning, aggregation and comparison functions. app.js filters the small snapshot locally and draws SVG charts. The UI and notes are specific to this month.
- 241 rows become 240 after removing one identical payments-api row on October 12. Service names are trimmed and lowercased. October 19 has two distinct payments rows and no web-gateway. Both count under payments pending source confirmation. This may distort service comparisons. Missing readings are gaps.
- Cost sums integer cents. The negative search cost on October 9 is excluded pending confirmation of a credit. Total displayed cost is provisional. Missing daily p95 values on October 5 and 15 are skipped. Peak p95 means the maximum reported daily p95.
- Error rate is total errors divided by total requests. Rising means an increase of at least 0.5 percentage points between the latest two equal windows of up to seven days each, using available traffic. A single day cannot trigger an alert. This threshold is a triage heuristic.
- With more time I would replace the shared threshold with service-specific reliability targets and minimum traffic requirements to reduce noisy alerts.
