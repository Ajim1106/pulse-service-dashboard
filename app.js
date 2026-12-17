import { summary, trend } from "./metrics.js";
const $ = (s) => document.querySelector(s);
const service = $("#service"),
  search = $("#search");
const rows = await fetch("/api/usage")
  .then((r) => r.json())
  .catch(() => null);
if (!rows) {
  $("#caption").textContent = "Could not load usage. Refresh to retry.";
  throw Error("Usage unavailable");
}
const names = [...new Set(rows.map((r) => r.service))].sort();
names.forEach((name) => service.add(new Option(name, name)));
const dates = [...new Set(rows.map((r) => r.date))].sort();
let from = dates[0],
  to = dates.at(-1),
  metric = "rate",
  groups = [];
const date = (d) => "Oct " + Number(d.slice(-2));
const number = (n) => n.toLocaleString("en-US");
const format = (k, v) =>
  v == null
    ? "—"
    : k === "rate"
      ? v.toFixed(2) + "%"
      : k === "cost"
        ? "$" +
          v.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })
        : number(v);
const metrics = [
  ["requests", "Requests", "#6554ed", "M1 11h5l3-8 5 15 3-8h4"],
  ["rate", "Error rate", "#e55447", "M11 2L1 20h20ZM11 9v4m0 3v1"],
  [
    "cost",
    "Cost",
    "#009780",
    "M16 6C15 2 5 3 6 8S17 9 16 15 6 19 5 15M11 1v20",
  ],
];
function graph(data, key, color, large = false) {
  const values = data.map((d) => d[key]);
  if (values.every((v) => v == null))
    return large ? "<p>No readings for this selection.</p>" : "";
  const w = large ? Math.max(240, $("#plot").clientWidth - 64) : 110,
    h = large ? 176 : 42;
  const max = Math.max(...values, 0.01),
    min = Math.min(...values.filter((v) => v != null));
  const low = large ? 0 : min - (max - min) * 0.2;
  const high = max === low ? max + 1 : max * 1.05;
  const x = (i) =>
    values.length === 1 ? w / 2 : (i * w) / (values.length - 1);
  const y = (v) => (h * (high - v)) / (high - low);
  const id = (large ? "big" : "mini") + key;
  let svg =
    '<defs><linearGradient id="' +
    id +
    '" x2="0" y2="1"><stop stop-color="' +
    color +
    '" stop-opacity=".24"/><stop offset="1" stop-color="' +
    color +
    '" stop-opacity=".01"/></linearGradient></defs>';
  if (large)
    for (let i = 0; i <= 4; i++) {
      const v = (high * i) / 4,
        label =
          key === "rate"
            ? v.toFixed(2) + "%"
            : (key === "cost" ? "$" : "") +
              Intl.NumberFormat("en", {
                notation: "compact",
                maximumFractionDigits: 1,
              }).format(v);
      svg +=
        '<path d="M0 ' +
        y(v) +
        "h" +
        w +
        '" stroke="#e5e8f1" stroke-dasharray="4 4"/><text x="-9" y="' +
        (y(v) + 4) +
        '" text-anchor="end">' +
        label +
        "</text>";
    }
  for (let i = 0; i < values.length; i++) {
    if (values[i] == null) continue;
    const start = i;
    let path = "M" + x(i) + " " + y(values[i]);
    while (values[i + 1] != null) {
      i++;
      path += " L" + x(i) + " " + y(values[i]);
    }
    svg +=
      '<path fill="url(#' +
      id +
      ')" d="' +
      path +
      " V" +
      h +
      " H" +
      x(start) +
      'Z"/><path fill="none" stroke="' +
      color +
      '" stroke-width="' +
      (large ? 3 : 2) +
      '" stroke-linejoin="round" d="' +
      path +
      '"/>';
    if (start === i || large)
      svg +=
        '<circle cx="' +
        x(i) +
        '" cy="' +
        y(values[i]) +
        '" r="4" fill="' +
        color +
        '"/>';
  }
  if (large)
    data.forEach((d, i) => {
      const step = Math.ceil(data.length / Math.max(2, Math.floor(w / 70)));
      if (
        i === data.length - 1 ||
        (i % step === 0 && x(data.length - 1) - x(i) > 49)
      )
        svg +=
          '<text x="' +
          x(i) +
          '" y="202" text-anchor="middle">' +
          date(d.date) +
          "</text>";
    });
  return (
    '<svg viewBox="' +
    (large ? "-46 -9 " + (w + 68) + " 216" : "-4 -4 118 50") +
    '">' +
    svg +
    "</svg>"
  );
}

function render() {
  const range = dates.filter((d) => d >= from && d <= to);
  const selected = rows.filter(
    (r) =>
      range.includes(r.date) && (!service.value || r.service === service.value),
  );
  const days = range.map((d) => selected.filter((r) => r.date === d));
  const daily = days.map((rs, i) => ({ ...summary(rs), date: range[i] }));
  const total = summary(selected);
  groups = names
    .filter((n) => !service.value || n === service.value)
    .map((name) => {
      const records = days.map((day) => day.filter((r) => r.service === name));
      return { name, ...summary(records.flat()), change: trend(records) };
    })
    .sort((a, b) => b.rate - a.rate);
  $("#caption").textContent =
    groups.length +
    " service" +
    (groups.length === 1 ? "" : "s") +
    " · " +
    range.length +
    " day" +
    (range.length === 1 ? "" : "s") +
    " · " +
    (selected.length ? "October 2026" : "No readings");
  $("#period").textContent = date(from) + " – " + date(to) + ", 2026 ▾";
  $("#cards").innerHTML = metrics
    .map(
      ([k, label, color, path]) => `<article style="--accent:${color}">
    <div class="label"><svg viewBox="0 0 22 22"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2"/></svg>${k === "rate" ? label : "Total " + label.toLowerCase()}</div>
    <div class="value">${format(k, total[k])}</div><div class="spark">${graph(daily, k, color)}</div>
    ${k === "rate" ? number(total.errors) + " errors" : k === "cost" ? (selected.some((r) => r.cost_usd == null) ? "1 entry excluded" : "USD") : days.filter((a) => a.length).length + " days with readings"}</article>`,
    )
    .join("");
  $("#tabs").innerHTML = metrics
    .map(
      ([k, label]) =>
        `<button value="${k}" aria-pressed="${metric === k}">${label}</button>`,
    )
    .join("");
  const plot = $("#plot");
  plot.innerHTML =
    graph(daily, metric, metrics.find((m) => m[0] === metric)[2], true) +
    "<output hidden></output>";
  plot.onpointermove = (e) => {
    const box = plot.getBoundingClientRect(),
      tip = $("output");
    const pos = e.clientX - box.left;
    const i = Math.max(
      0,
      Math.min(
        daily.length - 1,
        Math.round(((pos - 46) / (box.width - 68)) * (daily.length - 1)),
      ),
    );
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(pos, box.width - 150)) + "px";
    tip.textContent =
      date(daily[i].date) + " · " + format(metric, daily[i][metric]);
  };
  plot.onpointerleave = () => ($("output").hidden = true);
  const focus = groups.find((g) => g.change?.rising) || groups[0],
    c = focus.change;
  $("#insight").innerHTML =
    `<div class="tag">✦ &nbsp; ${c?.rising ? "NEEDS ATTENTION" : "SERVICE INSIGHT"}</div>
  <h2>${focus.name}</h2><p>${c?.rising ? "Error rate rose over the latest " + c.n + " days compared with the previous " + c.n + "." : focus.rate == null ? "No readings available." : (service.value ? "Selected service" : "Highest error rate in this range") + " · " + format("rate", focus.rate) + ". " + (c ? "Below the alert threshold for increases." : "Insufficient data for comparison.")}</p>
  ${c ? `<div class="compare">${format("rate", c.previous)} <span>→</span> <em>${format("rate", c.recent)}</em></div>` : ""}
  <button value="${service.value ? "" : focus.name}">${service.value ? "Show all services" : "Inspect service"} &nbsp; →</button>`;
  table();
}
function table() {
  const visible = groups.filter((g) =>
    g.name.includes(search.value.trim().toLowerCase()),
  );
  $("#count").textContent = visible.length;
  $("tbody").innerHTML =
    visible
      .map(
        (g) =>
          `<tr><td><button value="${g.name}">${g.name}</button></td><td>${format("requests", g.requests)}</td><td>${g.requests == null ? "—" : number(g.errors)}</td><td>${format("rate", g.rate)}</td><td>${g.peak == null ? "—" : number(g.peak) + " ms"}</td><td>${format("cost", g.cost)}</td><td>${!g.change ? "—" : g.change.rising ? '<b class="warn">↗ Rising</b>' : '<b class="ok">No alert</b>'}</td></tr>`,
      )
      .join("") || '<tr><td colspan="7">No matching services</td></tr>';
}
service.onchange = () => {
  search.value = "";
  render();
};
search.oninput = table;
$("#tabs").onclick = (e) => {
  if (e.target.value) {
    metric = e.target.value;
    render();
  }
};
$("tbody").onclick = $("#insight").onclick = (e) => {
  if (e.target.matches("button")) {
    service.value = e.target.value;
    metric = "rate";
    service.onchange();
    window.scrollTo(0, 0);
  }
};
$("#notes").onclick = () => $("#info").showModal();
const start = $("#start"),
  end = $("#end");
start.min = end.min = dates[0];
start.max = end.max = dates.at(-1);
$("#period").onclick = () => {
  start.value = from;
  end.value = to;
  end.min = from;
  $("#dates").showModal();
};
start.oninput = () => (end.min = start.value || dates[0]);
$("#reset").onclick = () => {
  start.value = end.min = dates[0];
  end.value = dates.at(-1);
};
$("form").onsubmit = (e) => {
  e.preventDefault();
  from = start.value;
  to = end.value;
  $("#dates").close();
  render();
};
window.onresize = render;
render();
