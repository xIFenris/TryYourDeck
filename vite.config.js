import { serveCatalog } from "./server/catalog.js";

function catalogRoute(server) {
  server.middlewares.use((req, res, next) => {
    if (req.method === "GET" && req.url === "/catalog.json") return serveCatalog(res);
    next();
  });
}

export default {
  server: { fs: { deny: [".env", ".env.*", "*.{crt,pem,key}", "**/.git/**", "**/local-data/**", "**/private/**"] } },
  plugins: [{ name: "local-catalog", configureServer: catalogRoute, configurePreviewServer: catalogRoute }]
};
