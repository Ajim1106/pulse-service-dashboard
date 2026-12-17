import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { clean } from "./metrics.js";

const rows = clean(JSON.parse(readFileSync("service-usage.json")));
const files = {
  "/": "index.html",
  "/app.js": "app.js",
  "/metrics.js": "metrics.js",
  "/style.css": "style.css",
};
createServer((req, res) => {
  const { pathname, searchParams: q } = new URL(req.url, "http://localhost");
  if (pathname === "/api/usage") {
    res.setHeader("Content-Type", "application/json");
    return res.end(
      JSON.stringify(
        rows.filter(
          (r) =>
            (!q.get("service") || r.service === q.get("service")) &&
            (!q.get("from") || r.date >= q.get("from")) &&
            (!q.get("to") || r.date <= q.get("to")),
        ),
      ),
    );
  }
  if (!Object.hasOwn(files, pathname)) return res.writeHead(404).end();
  const file = files[pathname];
  res.setHeader(
    "Content-Type",
    { html: "text/html", css: "text/css", js: "text/javascript" }[
      file.split(".")[1]
    ] + "; charset=utf-8",
  );
  res.end(readFileSync(file));
}).listen(process.env.PORT || 3000, () =>
  console.log("Pulse running on port " + (process.env.PORT || 3000)),
);
