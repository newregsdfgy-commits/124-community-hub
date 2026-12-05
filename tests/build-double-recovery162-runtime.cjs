"use strict";
const fs=require("node:fs");
const assert=require("node:assert/strict");
const hudSource=fs.readFileSync("src/10_run_and_cleanup.lua","utf8");
const boosterSource=fs.readFileSync("src/09_misc_and_diagnostics.lua","utf8");
function extract(text,start,end,offset=0){
  const a=text.indexOf(start,offset);
  const b=text.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a,"Source fragment missing: "+start);
  return text.slice(a,b);
}
const hud=extract(hudSource,"local hudErrorAt = -math.huge","-- Применяем профиль после создания");
const queue=extract(boosterSource,
  "                if obj then\n                    boosterPro.queuedSeen[obj] = nil",
  "                if i % 4 == 0",
  boosterSource.indexOf("function boosterPro.queueObject(obj)"));
const code=String.raw`
do
    local alive=true
    local waitCount, pendingCalls, hudUpdates, restoreCalls, warnings=0,0,0,0,0
    local state={moduleCpuMonitor=false,noSpread=false,playerWeatherEnabled=true,
        speedEnabled=true,noclip=false,fullbright=false,booster=false,
        boosterMode="BALANCED",hud=false,activeHud=false,aimbot=false}
    local savedLighting=nil
    local env={}
    local boosterPro={
        terrainRestoreRetryAt=math.huge,
        retryPendingGraphics=function() restoreCalls=restoreCalls+1 end,
        dashboard={update=function() hudUpdates=hudUpdates+1 end}
    }
    local recoil={spread={}}
    recoil.spread.pending=function()
        pendingCalls=pendingCalls+1
        if pendingCalls==1 then error("injected first-tick failure") end
        return false
    end
    local stats={Visible=true}
    local perfCounters={session={label=nil},guard={label=nil},frametime={lastUpdated=0},
        cpu={record=function() end}}
    local panel={Visible=false}
    local pages={MEMORY={Visible=false}}
    local activeInfo={Visible=true}
    local aimTouchButton={Visible=false}
    local aimHeldTouch,aimHeldKey=false,false
    local UserInputService={TouchEnabled=false}
    local warn=function(_) warnings=warnings+1 end
    local task={
        spawn=function(fn) fn() end,
        wait=function(_)
            waitCount=waitCount+1
            if waitCount>=2 then alive=false end
        end
    }
    ${hud}
    assert(waitCount==2,"HUD must continue after a failed tick")
    assert(pendingCalls==2,"retry loop must execute subsequent tick")
    assert(hudUpdates==1 and restoreCalls==1,"following HUD maintenance must execute")
    assert(warnings==1,"failure should be reported once")
    print("PASS: actual HUD worker continues after fault injection")
end
do
    local bad={Parent=true}
    local good={Parent=true}
    local boostOK,warnings=0,0
    local boosterPro={
        queuedSeen={[bad]=true,[good]=true},
        queuedProcessed={},queueDropped=0,
        queueErrorAt=nil
    }
    local optimizeObject=function(obj)
        if obj==bad then error("injected streamed-object failure") end
        boostOK=boostOK+1
    end
    local warn=function(_) warnings=warnings+1 end
    local function process(obj)
    ${queue}
    end
    process(bad)
    process(good)
    assert(boostOK==1,"good streamed object must continue after bad one")
    assert(boosterPro.queueDropped==1,"fault must schedule bounded repair")
    assert(boosterPro.queuedSeen[bad]==nil and boosterPro.queuedSeen[good]==nil)
    assert(warnings==1,"repeated errors must be throttled")
    print("PASS: actual Booster FIFO body isolates one object failure")
end
`;
fs.mkdirSync(".tools",{recursive:true});
fs.writeFileSync(".tools/DoubleRecovery162.luau",code,"utf8");
console.log("Generated HUD + Booster source-extracted Luau fault-injection regression");
