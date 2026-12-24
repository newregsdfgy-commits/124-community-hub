"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const source=fs.readFileSync("src/02_state_and_services.lua","utf8");
const a=source.indexOf("perfCounters.guard.world = (function()");
const b=source.indexOf("-- Optional per-call wall-time instrumentation.",a);
assert.ok(a>=0&&b>a,"Guard world source missing");
const production=source.slice(a,b);
const mock=`
local tasks={}
local task={}
function task.spawn(fn)
  local co=coroutine.create(fn)
  tasks[#tasks+1]=co
  return co
end
function task.wait() coroutine.yield() end
local function flush()
  for round=1,400 do
    if #tasks==0 then return end
    local batch=tasks
    tasks={}
    for i=1,#batch do
      local co=batch[i]
      if coroutine.status(co)~="dead" then
        local ok,err=coroutine.resume(co)
        assert(ok,err)
        if coroutine.status(co)~="dead" then tasks[#tasks+1]=co end
      end
    end
  end
  error("Guard workers did not finish")
end
local function signal()
  local s={handlers={}}
  function s:Connect(callback)
    local conn={active=true,callback=callback}
    function conn:Disconnect() self.active=false end
    self.handlers[#self.handlers+1]=conn
    return conn
  end
  function s:Fire(obj)
    for _,conn in ipairs(self.handlers) do
      if conn.active then conn.callback(obj) end
    end
  end
  return s
end
local function node(class,parent)
  local o={ClassName=class,Parent=parent,Enabled=true,children={},DescendantAdded=signal()}
  function o:IsA(k) return k==self.ClassName end
  function o:FindFirstChildOfClass(k) return nil end
  function o:GetChildren() return self.children end
  if parent then parent.children[#parent.children+1]=o end
  return o
end
local root=node("DataModel",nil)
local Workspace=node("Workspace",root)
local Lighting=node("Lighting",root)
Lighting.GlobalShadows=true
local bloom=node("BloomEffect",Lighting)
local emitter=node("ParticleEmitter",Workspace)
local trail=node("Trail",Workspace)
local LocalPlayer={}
local boosterPro={playerFxOwned={}}
local state={performanceGuard=true,guardWorldFx=true,fullbright=false,booster=false}
local alive=true
local CONFIG={GuardFxBatch=16,GuardFxSliceSeconds=1}
local perfCounters={guard={level=0}}
local bootLifecycle={hooks={}}
`;
const cases=`
local world=perfCounters.guard.world
world.sync()
flush()
assert(Lighting.GlobalShadows==false)
assert(bloom.Enabled==true and emitter.Enabled==true,"L0 keeps effects")
perfCounters.guard.level=1
world.sync()
flush()
assert(bloom.Enabled==false,"L1 disables postprocess")
assert(emitter.Enabled==true,"L1 keeps particles")
perfCounters.guard.level=2
world.sync()
flush()
assert(emitter.Enabled==false and trail.Enabled==false,"L2 disables heavy effects")
local late=node("ParticleEmitter",Workspace)
Workspace.DescendantAdded:Fire(late)
flush()
assert(late.Enabled==false,"new FX is event-tracked")
state.performanceGuard=false
world.sync()
flush()
assert(Lighting.GlobalShadows==true,"OFF restores shadows")
assert(bloom.Enabled==true and emitter.Enabled==true
   and trail.Enabled==true and late.Enabled==true,"OFF restores effects")
state.performanceGuard=true
perfCounters.guard.level=2
world.sync()
flush()
assert(bloom.Enabled==false)
alive=false
world.shutdown()
assert(bloom.Enabled==true and emitter.Enabled==true
   and Lighting.GlobalShadows==true,"unload restores owned changes")
print("PASS: Guard production Luau levels, events, disable and unload rollback")
`;
fs.mkdirSync(".tools",{recursive:true});
fs.writeFileSync(".tools/GuardWorld163.luau",mock+production+cases);
console.log("PASS: extracted production Guard world controller");
