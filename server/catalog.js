import { createReadStream } from "node:fs";

export function serveCatalog(res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  const file = createReadStream("local-data/catalog.json");
  file.on("error", () => {
    if (res.headersSent) return res.destroy();
    res.statusCode = 404;
    res.end("{}");
  });
  res.on("close", () => file.destroy());
  file.pipe(res);
}
