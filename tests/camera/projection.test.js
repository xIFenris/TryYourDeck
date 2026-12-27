import test from "node:test";
import assert from "node:assert/strict";
import { cardProjection } from "../../src/camera/card-crop.js";

function sample(points,u,v) {
  const [a,b,c,d,e,f,g,h]=cardProjection(points);
  const w=1+g*u+h*v;
  return [(a*u+b*v+c)/w,(d*u+e*v+f)/w];
}

test("foreshortened card center lies at the intersection of its diagonals",()=>{
  const points=[[10,0],[90,0],[100,180],[0,180]];
  const [x,y]=sample(points,.5,.5);
  assert.ok(Math.abs(x-50)<1e-8);
  assert.ok(Math.abs(y-80)<1e-8);
});

test("oblique cards preserve all corners in upright and tapped orientations",()=>{
  const points=[[11,0],[90,5],[100,160],[0,180]];
  for (let turn=0;turn<4;turn++) {
    for (const [i,[u,v]] of [[0,0],[1,0],[1,1],[0,1]].entries()) {
      const [x,y]=sample(points,u,v);
      assert.ok(Math.hypot(x-points[i][0],y-points[i][1])<1e-8);
    }
    points.push(points.shift());
  }
});

test("straight cards stay linear and repeated corners avoid division by zero",()=>{
  assert.deepEqual(sample([[0,0],[80,0],[80,120],[0,120]],.25,.75),[20,90]);
  assert.ok(sample([[0,0],[80,0],[80,0],[0,120]],1,1).every(Number.isFinite));
});
