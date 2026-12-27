import { isIPv4 } from "node:net";
import { get } from "node:http";

// Only literal LAN addresses, a fixed read-only path and no redirects or credentials.
export function cameraTarget(value) {
  if (typeof value !== "string") return null;
  const match=/^(?:http:\/\/)?([\d.]+)(?::(\d{1,5}))?(?:\/(?:video|shot\.jpg)?)?$/i.exec(value.trim());
  if (!match || !isIPv4(match[1])) return null;
  const host=match[1], port=Number(match[2] ?? 8080);
  if (!/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)
    || port<1024 || port>65535) return null;
  return {host,port,path:"/shot.jpg"};
}

const limit=4*1024*1024;
export async function serveCamera(req,res,request=get) {
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  function finish(code,body) {
    if (res.destroyed || res.writableEnded) return;
    if (code===200) res.setHeader("Content-Type","image/jpeg");
    res.writeHead(code);
    res.end(body);
  }
  const host=req.headers.host;
  if (req.method!=="POST" || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
    || req.headers.origin!=="http://"+host || req.headers["content-type"]!=="application/json"
    || !["127.0.0.1","::1","::ffff:127.0.0.1"].includes(req.socket.remoteAddress)) return finish(403);
  let target;
  try {
    let body="";
    for await (const chunk of req) {
      body+=chunk;
      if (body.length>256) return finish(413);
    }
    target=cameraTarget(JSON.parse(body).address);
  } catch { return finish(400); }
  if (!target) return finish(400);
  if (res.destroyed) return;
  const upstream=request({...target,headers:{Accept:"image/jpeg"}},async image=>{
    try {
      if (image.statusCode!==200 || image.headers["content-type"]?.split(";")[0].trim().toLowerCase()!=="image/jpeg") {
        finish([401,403].includes(image.statusCode)?401:502);
        return;
      }
      const chunks=[];
      let bytes=0;
      for await (const chunk of image) {
        bytes+=chunk.length;
        if (bytes>limit) return finish(413);
        chunks.push(chunk);
      }
      const data=Buffer.concat(chunks);
      if (data[0]!==255 || data[1]!==216 || data.at(-2)!==255 || data.at(-1)!==217) return finish(502);
      finish(200,data);
    } catch { finish(502); }
    finally { image.destroy(); }
  });
  upstream.on("error",()=>finish(502));
  const timer=setTimeout(()=>{ finish(504); upstream.destroy(); },4000);
  res.once("close",()=>{ clearTimeout(timer); upstream.destroy(); });
}
