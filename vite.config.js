import { serveReferences } from "./server/references.js";
import { serveCamera } from "./server/ip-camera.js";
import { serveVision } from "./server/vision.js";
import { servePrecons } from "./server/precons.js";
import { serveCatalog } from "./server/catalog.js";

function catalogRoute(server) {
  server.middlewares.use((req, res, next) => {
    if (req.url === "/references") return serveReferences(req,res);
    if (req.url === "/ip-camera") return serveCamera(req,res);
    if (req.url === "/vision") return serveVision(req,res);
    if (req.method === "GET" && req.url === "/precons.json") return servePrecons(res);
    if (req.method === "GET" && req.url === "/catalog.json") return serveCatalog(res);
    next();
  });
}

export default {
  server: { fs: { deny: [".env", ".env.*", "*.{crt,pem,key}", "**/.git/**", "**/local-data/**", "**/private/**"] } },
  plugins: [{ name: "local-catalog", configureServer: catalogRoute, configurePreviewServer: catalogRoute }]
};
