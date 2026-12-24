"use strict";
const fs=require("node:fs");
const aim=fs.readFileSync("src/04_lighting_and_booster.lua","utf8");
const index=aim.indexOf("local function aimPart(character, name)");
if(index<0) throw Error("production AIM source not found");
const production=aim.slice(index);
const pre=String.raw`
local vec
local vectorMeta={}
vec=function(x,y,z) return setmetatable({X=x,Y=y,Z=z},vectorMeta) end
vectorMeta.__sub=function(a,b) return vec(a.X-b.X,a.Y-b.Y,a.Z-b.Z) end
vectorMeta.__add=function(a,b) return vec(a.X+b.X,a.Y+b.Y,a.Z+b.Z) end
vectorMeta.__mul=function(a,s) return vec(a.X*s,a.Y*s,a.Z*s) end
vectorMeta.__index=function(a,k)
 if k=="Magnitude" then return math.sqrt(a.X*a.X+a.Y*a.Y+a.Z*a.Z) end
 if k=="Dot" then return function(self,b) return self.X*b.X+self.Y*b.Y+self.Z*b.Z end end
end
local Vector2={new=function(x,y) return {X=x,Y=y} end}
local Players={}
local myRoot={Position=vec(0,0,0)}
local myCharacter={Parent=Players}
function myCharacter:FindFirstChild(k) if k=="HumanoidRootPart" then return myRoot end end
local LocalPlayer={Character=myCharacter,Parent=Players}
local hum={Health=100}
local targetChar={Parent=Players}
local part={Position=vec(1,0,20),Parent=targetChar,AssemblyLinearVelocity=vec(0,0,0)}
function part:IsA(k) return k=="BasePart" end
function part:IsDescendantOf(who) return who==targetChar and self.Parent==targetChar end
function targetChar:FindFirstChild(k)
 if k=="UpperTorso" and part.Parent==self then return part end
 return nil
end
function targetChar:FindFirstChildOfClass(k) if k=="Humanoid" then return hum end end
local enemy={UserId=77,Character=targetChar,Team=nil,Parent=Players}
local perfCounters={roster={enemy},aimScanMs=0}
local state={
 aimbot=true,aimMode="body",targetLock=true,visibleCheck=false,teamCheck=false,
 aimRangeMeters=180,aimFovPixels=175,aimSmoothness=0,aimSmoothX=5,aimSmoothY=5,
 prediction=false,predictionSeconds=0.08
}
local CONFIG={
 StudMeters=0.28,AimLockTolerance=1.18,AimVisibleRaycastChecks=6,
 AimLosCandidatesPerScan=8,AimOcclusionGraceSeconds=0.12,
 AimTransientGraceSeconds=0.16,AimScanInterval=0.12,AimLostRescanSeconds=0.06,
 AimClosePriorityMeters=8,AimCloseFovMultiplier=1.65,
 AimLosBalancedSeconds=0.045,AimLosEcoSeconds=0.075,AimLosQualitySeconds=0.02,
 AimPredictionMaxStuds=10,AimMaxTurnDegreesPerSecond=360,AimSmoothnessBaseline=33
}
local camera={ViewportSize={X=900,Y=600},CFrame={Position=vec(0,0,0)}}
local projectionFailure=false
function camera:WorldToViewportPoint(point)
 if projectionFailure then error("temporary projection failure") end
 return {X=450+point.X*25,Y=300-point.Y*25,Z=point.Z},point.Z>0
end
local obstruction=false
local blockNear=false
local castFailure=false
local wall={Transparency=0}
function wall:IsDescendantOf(who) return false end
function wall:IsA(k) return k=="BasePart" end
local Workspace={CurrentCamera=camera}
function Workspace:Raycast(o,d,p)
 if castFailure then error("temporary raycast failure") end
 if obstruction or (blockNear and d.X>5) then return {Instance=wall} end
 return nil
end
local UserInputService={GetFocusedTextBox=function() return nil end}
local GuiService={MenuIsOpen=false}
local alive=true
local aimHeldMouse,aimHeldTouch,aimHeldKey=false,false,true
local aimTarget=nil
local aimNextScan=0
local now=1
local os={clock=function() return now end}
local aimPro={
 camera=camera,rayParams={},rayIgnore={},candidates={},candidateCache={},
 nextLos=0,blockedSince=0,transientSince=0,wroteCamera=false
}
function aimPro.reset()
 aimTarget=nil
 aimNextScan=0
 aimPro.nextLos=0
 aimPro.blockedSince=0
 aimPro.transientSince=0
 aimPro.wroteCamera=false
end
function aimPro.equippedTool() return true end
local function perfTier() return "BALANCED" end
local lookAtCalls=0
local CFrame={lookAt=function(origin,predicted)
 lookAtCalls+=1
 return {Position=origin}
end}
`;
const checks=String.raw`
local function step(time, scan)
 now=time
 if scan~=false then
   aimNextScan=0
   aimScanHeartbeat() -- all target acquisition and raycasts happen off-render
 end
 local count=lookAtCalls
 aimFrame(1/60) -- render phase owns only camera steering
 return lookAtCalls>count
end
assert(step(1.00),"initial target acquired")
assert(aimTarget and aimTarget.player==enemy and not aimTarget.blocked)
part.Position=vec(10,0,20)
assert(not step(1.04),"brief FOV miss must not turn camera")
assert(aimTarget and aimTarget.player==enemy and aimTarget.blocked)
assert(aimPro.transientSince>0,"transient loss timer started")
assert(aimNextScan <= 1.04+CONFIG.AimLostRescanSeconds+1e-6,
    "temporarily blocked lock must rescan faster than ECO interval")
part.Position=vec(1,0,20)
assert(step(1.09),"same target must recover without switching")
assert(aimTarget and aimTarget.player==enemy and not aimTarget.blocked)
assert(aimPro.transientSince==0)
part.Position=vec(10,0,20)
assert(not step(1.20))
assert(not step(1.39),"expired grace may not turn camera")
assert(aimTarget==nil,"expired FOV grace must release target")
part.Position=vec(1,0,20)
assert(step(1.40),"eligible target must reacquire")
-- Stream-out of body part: retained identity remains blocked.
part.Parent=nil
assert(not step(2.00))
assert(aimTarget and aimTarget.player==enemy and aimTarget.blocked)
part.Parent=targetChar
assert(step(2.05),"reappearing streamed part must recover")
-- Character part can disappear AFTER the scan, inside the render frame.
part.Parent=nil
assert(not step(2.10,false),"missing part must not turn camera")
assert(aimTarget and aimTarget.blocked,"frame must retain a short blocked lock")
part.Parent=targetChar
assert(step(2.14),"next scan must recover the same target")
-- LOS block never grants steering or overrides wall visibility.
state.visibleCheck=true
aimPro.reset()
obstruction=false
assert(step(3.00))
obstruction=true
assert(not step(3.04),"occluded target must not steer")
assert(aimTarget and aimTarget.blocked)
assert(not step(3.23),"long occlusion may not steer")
assert(aimTarget==nil,"long occlusion must release the lock")
obstruction=false
assert(step(3.30),"visible target reacquired")
-- Temporary engine API failures must be fail-closed, not fatal.
projectionFailure=true
assert(not step(3.32),"projection exception must not turn camera")
assert(aimTarget and aimTarget.blocked)
projectionFailure=false
assert(step(3.34),"projection exception must recover")
castFailure=true
assert(not step(3.36),"raycast exception must not turn camera")
assert(aimTarget and aimTarget.blocked)
castFailure=false
assert(step(3.38),"raycast exception must recover")
-- No retention after death or tool release.
hum.Health=0
assert(not step(3.40))
assert(aimTarget==nil,"dead character must release immediately")
hum.Health=100
assert(step(3.42))
aimHeldKey=false
assert(not step(3.44))
assert(aimTarget==nil and aimPro.transientSince==0,"released input clears lock")

-- Near vs far: Target Lock OFF must rank by world distance, not crosshair pixels.
local farHum={Health=100}
local farCharacter={Parent=Players}
local farPart={Position=vec(0,0,80),Parent=farCharacter,AssemblyLinearVelocity=vec(0,0,0)}
function farPart:IsA(k) return k=="BasePart" end
function farPart:IsDescendantOf(who) return who==farCharacter and self.Parent==farCharacter end
function farCharacter:FindFirstChild(k) if k=="UpperTorso" then return farPart end end
function farCharacter:FindFirstChildOfClass(k) if k=="Humanoid" then return farHum end end
local farEnemy={UserId=88,Character=farCharacter,Team=nil,Parent=Players}
perfCounters.roster={farEnemy,enemy} -- Far player intentionally first.
aimHeldKey=true
state.targetLock=false
state.visibleCheck=false
aimPro.reset()
part.Position=vec(4,0,20) -- Near, 100 px from crosshair.
assert(step(4.00),"unlocked aim must select a target")
assert(aimTarget and aimTarget.player==enemy,"nearest target must win over centered far one")
part.Position=vec(1,0,80) -- Previous near player is now the farther one.
farPart.Position=vec(6,0,20) -- Formerly far player is now closer.
assert(step(4.10),"unlocked aim must switch on next scan")
assert(aimTarget.player==farEnemy,"Target Lock OFF must not retain an outdated target")
farPart.Position=vec(0,0,80)
part.Position=vec(9,0,20) -- 225px: outside 175px standard FOV, in close-priority FOV.
assert(step(4.20),"close-range FOV extension must allow near opponent")
assert(aimTarget.player==enemy,"close side target must override far centered target")
-- An opponent behind the camera may never be selected just for being nearer.
part.Position=vec(0,0,-2)
assert(step(4.30),"far visible fallback must still work")
assert(aimTarget.player==farEnemy,"off-screen/behind opponent must be rejected")
-- Occluded nearest opponent: select farther one only if LOS confirms.
part.Position=vec(9,0,20)
state.visibleCheck=true
blockNear=true
assert(step(4.40),"visible distant fallback must be usable")
assert(aimTarget.player==farEnemy,"occluded near target may not be aimed through walls")
blockNear=false
assert(step(4.50),"visible near opponent must be selected again")
assert(aimTarget.player==enemy,"closer visible opponent must win")
-- Equal world distances: closer crosshair takes priority.
part.Position=vec(3,0,4)
farPart.Position=vec(0,0,5)
assert(step(4.60),"equal-distance candidates must remain usable")
assert(aimTarget.player==farEnemy,"crosshair is the tie breaker for equal world distance")
print("PASS: production AIM transient FOV, streaming, frame race, LOS, death, nearest-first unlocked targeting")
`;
fs.mkdirSync(".tools",{recursive:true});
fs.writeFileSync(".tools/AimRecovery.luau",pre+"\n"+production+"\n"+checks,"utf8");
console.log("Generated real Luau AIM dropout recovery tests");
