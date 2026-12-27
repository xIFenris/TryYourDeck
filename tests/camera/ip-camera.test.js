import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { EventEmitter, once } from "node:events";
import { cameraTarget, serveCamera } from "../../server/ip-camera.js";

const lan=[192,168,0,42].join(".");
test("only fixed JPEG snapshots from explicit private IPv4 addresses",()=>{
  for (const address of [lan,lan+":8080/","http://"+lan+":8080/video",lan+"/shot.jpg"])
    assert.deepEqual(cameraTarget(address),{host:lan,port:8080,path:"/shot.jpg"});
  for (const address of ["localhost","127.0.0.1","example.org","172.32.0.1","169.254.0.1",
    "https://"+lan,"user@"+lan,lan+":80",lan+":65536",lan+"/other",lan+"?x",lan+"#x","10.999.0.1"])
    assert.equal(cameraTarget(address),null);
});

async function exchange({origin="http://localhost",status=200,type="image/jpeg",body=[255,216,255,217]}={}) {
  const req=Readable.from([JSON.stringify({address:lan})]);
  req.headers={origin,host:"localhost","content-type":"application/json"};
  req.method="POST";
  req.socket={remoteAddress:"127.0.0.1"};
  const res=new EventEmitter();
  res.setHeader=()=>{};
  res.writeHead=code=>{res.code=code;};
  res.end=data=>{res.data=data;res.emit("close");};
  const done=once(res,"close");
  let calls=0;
  await serveCamera(req,res,(options,receive)=>{
    calls++;
    const image=Readable.from([Buffer.from(body)]);
    image.statusCode=status;
    image.headers={"content-type":type};
    queueMicrotask(()=>receive(image));
    const upstream=new EventEmitter();
    upstream.destroy=()=>{};
    return upstream;
  });
  await done;
  return {code:res.code,data:res.data,calls};
}

test("foreign pages cannot initiate connections",async()=>{
  const result=await exchange({origin:"https://example.invalid"});
  assert.equal(result.code,403);
  assert.equal(result.calls,0);
});

test("pass through JPEG bytes and refuse redirects, login prompts and invalid images",async()=>{
  assert.deepEqual((await exchange()).data,Buffer.from([255,216,255,217]));
  for (const input of [{status:302},{type:"text/html"},{body:[1,2]}]) {
    const result=await exchange(input);
    assert.equal(result.calls,1);
    assert.equal(result.code,502);
    assert.equal(result.data,undefined);
  }
  assert.equal((await exchange({status:401})).code,401);
  assert.equal((await exchange({body:Buffer.alloc(4*1024*1024+1)})).code,413);
});
