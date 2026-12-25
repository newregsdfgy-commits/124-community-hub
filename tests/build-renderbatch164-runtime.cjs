"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync("src/03_esp_tracker.lua","utf8");
const visual=fs.readFileSync("src/07_esp_overlays.lua","utf8");
const service=fs.readFileSync("src/02_state_and_services.lua","utf8");
function region(s,a,b){
 const start=s.indexOf(a),end=s.indexOf(b,start+a.length);
 assert.ok(start>=0&&end>start,"missing production code "+a);
 return s.slice(start,end);
}
const setter=region(src,"local espPropertyCache = setmetatable", "-- ESP 2.1:");
const line=region(visual,"local lineGeometryCache = setmetatable", "local function shapeItem");
const guard=region(service,"perfCounters.guard = {","-- Optional, reversible world-FX relief.");
const mock=String.raw`
local posMT={}
posMT.__eq=function(a,b)
 return a.X.Scale==b.X.Scale and a.Y.Scale==b.Y.Scale
   and a.X.Offset==b.X.Offset and a.Y.Offset==b.Y.Offset
end
local function pos(x,y) return setmetatable({X={Scale=0,Offset=x},Y={Scale=0,Offset=y}},posMT) end
local function typeof(v) return getmetatable(v)==posMT and "UDim2" or type(v) end
local UDim2={fromOffset=pos}
local CONFIG={EspPositionEpsilonPixels=0.75}
local function node(properties)
 return setmetatable({props=properties,reads=0,writes=0},{
   __index=function(self,key)
     self.reads+=1
     return self.props[key]
   end,
   __newindex=function(self,key,val)
     self.props[key]=val
     self.writes+=1
   end
 })
end
`;
const checks=String.raw`
local a=node({Text="hello",Position=pos(0,0)})
assert(setIfDifferent(a,"Text","world"))
assert(a.writes==1)
local reads=a.reads
for i=1,100 do assert(not setIfDifferent(a,"Text","world")) end
assert(a.reads==reads and a.writes==1,"cache must avoid 100 engine property reads")
assert(not setIfDifferent(a,"Position",pos(0.5,0.5)),"subpixel ignored")
assert(a.writes==1)
assert(setIfDifferent(a,"Position",pos(1.0,0.5)),"motion accumulates and updates")
assert(a.writes==2)
local lineNode=node({Visible=false,Size=pos(1,1),Position=pos(0,0),Rotation=0})
local color={name="gold"}
setLineXY(lineNode,0,0,10,0,2,color)
local firstWrites=lineNode.writes
setLineXY(lineNode,0,0,10,0,2,color)
setLineXY(lineNode,0.25,0,10.25,0,2,color)
assert(lineNode.writes==firstWrites,"no dirty UI property writes for unchanged geometry")
setLineXY(lineNode,1,0,11,0,2,color)
assert(lineNode.writes>firstWrites,"line moves after threshold")
print("PASS: real ESP dirty getter cache, subpixel threshold, line geometry reuse")
`;
const guardPre=String.raw`
local now=0
local os={clock=function() return now end}
local state={performanceGuard=true,guardWorldFx=false,espRangeMeters=300}
local CONFIG={
GuardLowFps=39,GuardCriticalFps=29,GuardRecoveryFps=55,
GuardLowSamples=3,GuardRecoverSamples=8,GuardMinStepSeconds=12,
GuardEscalateSeconds=3,GuardMaxRenderMetersL0=250,
GuardMaxRenderMetersL1=170,GuardMaxRenderMetersL2=110,
GuardSkipTwoBelowFps=60,GuardSkipThreeBelowFps=38,
GuardSkipRecoverFromThreeFps=49,GuardSkipRecoverFromTwoFps=67,
GuardSkipRecoverSamples=4
}
local perfCounters={}
`;
const guardChecks=String.raw`
local g=perfCounters.guard
g.reset()
assert(g.frameStride==1)
now=1;g.update(52,0);assert(g.frameStride==2)
now=2;g.update(30,0);assert(g.frameStride==3)
for i=1,4 do now=2+i;g.update(70,0) end
assert(g.frameStride==2)
for i=1,4 do now=6+i;g.update(70,0) end
assert(g.frameStride==1)
now=11;g.update(25,6);assert(g.frameStride==3)
state.performanceGuard=false
g.update(25,6);assert(g.frameStride==1)
print("PASS: real Guard adaptive 1x/2x/3x frame skip and hysteresis")
`;
fs.mkdirSync(".tools",{recursive:true});
fs.writeFileSync(".tools/RenderDirty164.luau",mock+setter+line+checks);
fs.writeFileSync(".tools/GuardFrameSkip164.luau",guardPre+guard+guardChecks);
console.log("Prepared executable RenderDirty164/GuardFrameSkip164 Luau tests");
