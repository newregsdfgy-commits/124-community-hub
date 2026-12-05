"use strict";
const fs=require("node:fs");
const assert=require("node:assert/strict");
const booster=fs.readFileSync("src/04_lighting_and_booster.lua","utf8");
function extract(a,b){
  const first=booster.indexOf(a),last=booster.indexOf(b,first+a.length);
  assert.ok(first>=0&&last>first,"Missing production fragment: "+a);
  return booster.slice(first,last);
}
const graphics=extract("local graphicsWhite = Color3.new(1, 1, 1)","-- Restore only a Booster-owned value.");
const restore=extract("function boosterPro.restoreBoosterProperty(obj, snapshot, key, original)","-- Original snapshots survive");
const optimize=extract("local function optimizeObject(obj, alreadyScreened)","-- Проходим дерево");
const restoreObject=extract("function boosterPro.restoreObject(obj, snapshot)","-- Hand an Atmosphere back");
const content=String.raw`
local alive=true
local state={booster=true, boosterMode="BALANCED"}
local Enum={Material={SmoothPlastic="SmoothPlastic"},RenderFidelity={Performance="Performance"}}
local Color3={new=function(a,b,c) return "white" end}
local savedGraphics=setmetatable({}, {__mode="k"})
local boosterPro={
  graphicsWritten=setmetatable({}, {__mode="k"}),
  playerFxOwned=setmetatable({}, {__mode="k"}),
  changedProperties=0, deniedWrites=0, unverifiedWrites=0, restoreFailures=0
}
boosterPro.isProtected=function() return false end
local warn=function(...) end
${graphics}
${restore}
${optimize}
${restoreObject}
local function effect(mode)
  local stored={Enabled=true}
  local obj={Parent={},Name=mode or "Effect"}
  function obj:IsA(class) return class=="PostEffect" end
  setmetatable(obj,{
    __index=function(_,key) return stored[key] end,
    __newindex=function(self,key,value)
      if key~="Enabled" then rawset(self,key,value); return end
      if mode=="denied" then error("denied setter") end
      if mode=="ignored" then return end
      stored.Enabled=value
      if mode=="post" then error("mutated then threw") end
    end
  })
  return obj,stored
end
local all={}
local began=os.clock()
for i=1,512 do
  local obj,raw=effect("normal")
  all[i]={obj=obj,raw=raw}
  optimizeObject(obj,false)
  assert(raw.Enabled==false)
  assert(savedGraphics[obj].Enabled==true)
  assert(boosterPro.graphicsWritten[obj].Enabled==false)
end
assert(boosterPro.changedProperties==512)
local denied,dstate=effect("denied")
optimizeObject(denied,false)
assert(dstate.Enabled==true and savedGraphics[denied]==nil)
local ignored,istate=effect("ignored")
optimizeObject(ignored,false)
assert(istate.Enabled==true and savedGraphics[ignored]==nil)
local post,pstate=effect("post")
optimizeObject(post,false)
assert(pstate.Enabled==false and savedGraphics[post].Enabled==true)
assert(boosterPro.changedProperties==513)
assert(boosterPro.deniedWrites>=1)
state.booster=false
for _,v in ipairs(all) do
  boosterPro.restoreObject(v.obj,savedGraphics[v.obj])
  assert(v.raw.Enabled==true)
  assert(savedGraphics[v.obj]==nil)
end
-- A setter throwing AFTER mutation during restore keeps a pending snapshot.
boosterPro.restoreObject(post,savedGraphics[post])
assert(pstate.Enabled==true and savedGraphics[post]~=nil)
-- Retry on a subsequent successful write (the game may change it meanwhile).
assert(boosterPro.graphicsWritten[post].Enabled==false)
print(string.format("PASS: optimized production graphics accessor stress 512 objects, denied/ignored/post-write and rollback; %.2f ms synthetic Luau CPU (not Roblox FPS)",(os.clock()-began)*1000))
`;
fs.mkdirSync(".tools",{recursive:true});
fs.writeFileSync(".tools/PerfReviewB162.luau",content,"utf8");
console.log("Generated extracted-source Booster property stress regression");
