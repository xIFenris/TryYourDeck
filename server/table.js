import { serveReferences } from "./references.js";
import { serveCamera } from "./ip-camera.js";
import { serveVision } from "./vision.js";
import { servePrecons } from "./precons.js";
import { serveCatalog } from "./catalog.js";
import http from "node:http";
import https from "node:https";
import { readFileSync } from "node:fs";
import { isIPv4 } from "node:net";
import QRCode from "qrcode";
import { createPairing } from "./pairing.js";

const { PHONE_HOST: host, PHONE_CERT, PHONE_KEY } = process.env;
if (!isIPv4(host) || !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.)/.test(host)) {
  throw Error("PHONE_HOST muss die lokale IPv4-Adresse des PCs sein.");
}
const mobile = "https://" + host + ":8443";
const desktop = "http://localhost:4173";
const pairing = createPairing();
setInterval(pairing.expire, 1000).unref();

function serve(origin, handler) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const desktopPolicy = origin === desktop
      ? "connect-src 'self' https://api.scryfall.com http://localhost:11434; script-src 'self' 'wasm-unsafe-eval'; " : "";
    res.setHeader("Content-Security-Policy", desktopPolicy + "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'");
    const send = (code, body, type = "text/plain") => {
      res.writeHead(code, { "Content-Type": type });
      res.end(body);
    };
    if (req.headers.host !== new URL(origin).host) return send(403);
    if (req.method !== "GET" && (req.method !== "POST" || req.headers.origin !== origin)) return send(403);
    const token = req.headers["x-table"];
    try {
      if (req.method === "POST" && req.url === "/close") {
        pairing.close(token);
        return send(204);
      }
      await handler(req, send, token, res);
    } catch { if (!res.headersSent) send(400); }
  };
}

const receiver = serve(desktop, async (req, send, token, res) => {
  if (req.url === "/references") return serveReferences(req,res);
  if (req.url === "/ip-camera") return serveCamera(req,res);
  if (req.url === "/vision") return serveVision(req,res);
  if (req.method === "GET" && req.url === "/precons.json") return servePrecons(res);
  if (req.method === "GET" && req.url === "/catalog.json") return serveCatalog(res);
  if (req.method === "GET") {
    if (["/ocr/worker.js", "/ocr/core.js", "/ocr/eng.traineddata.gz", "/ocr/deu.traineddata.gz"].includes(req.url)) {
      return send(200, readFileSync("dist" + req.url), req.url.endsWith(".js") ? "text/javascript" : "application/octet-stream");
    }
    if (req.url === "/") return send(200, readFileSync("dist/index.html"), "text/html");
    if (/^\/assets\/[\w-]+\.(js|css)$/.test(req.url)) {
      return send(200, readFileSync("dist" + req.url), req.url.endsWith(".js") ? "text/javascript" : "text/css");
    }
  } else if (req.url === "/pair") {
    const { viewer, invite } = pairing.open();
    const qr = await QRCode.toDataURL(mobile + "/#" + invite, { width: 300 });
    return send(200, JSON.stringify({ viewer, qr }), "application/json");
  } else if (req.url === "/poll") {
    const data = pairing.poll(token, Number(req.headers["x-serial"]));
    if (!data) return send(410);
    if (!data.frame) return send(204);
    res.setHeader("X-Serial", data.serial);
    return send(200, data.frame, "image/jpeg");
  }
  send(404);
});

const sender = serve(mobile, async (req, send, token) => {
  if (req.method === "GET") {
    if (req.url === "/") return send(200, readFileSync("phone/index.html"), "text/html");
    if (req.url === "/send.js") return send(200, readFileSync("phone/send.js"), "text/javascript");
  } else if (req.url === "/claim") {
    const senderKey = pairing.claim(token);
    return senderKey ? send(200, senderKey) : send(410);
  } else if (req.url === "/frame" && pairing.accepts(token)) {
    const size = Number(req.headers["content-length"]);
    if (req.headers["content-type"] !== "image/jpeg" || !(size > 0 && size <= 250000)) return send(413);
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    return send(pairing.publish(token, Buffer.concat(chunks)) ? 204 : 410);
  }
  send(404);
});

https.createServer({ cert: readFileSync(PHONE_CERT), key: readFileSync(PHONE_KEY) }, sender)
  .listen(8443, host, () => {
    http.createServer(receiver).listen(4173, "localhost", () => console.log("Spieltisch öffnen", desktop));
  });
