"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const get=p=>fs.readFileSync(p,"utf8");
const run=get("src/10_run_and_cleanup.lua");
const queue=get("src/09_misc_and_diagnostics.lua");
test("HUD recovery worker catches a failed maintenance tick and always yields",()=>{
 const a=run.indexOf("local hudErrorAt = -math.huge");
 const b=run.indexOf("-- Применяем профиль после создания",a);
 assert.ok(a>=0&&b>a);
 const fragment=run.slice(a,b);
 assert.match(fragment,/local okHud, hudErr = pcall\(function\(\)/);
 assert.match(fragment,/if not okHud and alive then/);
 assert.match(fragment,/now - hudErrorAt >= 5/);
 const close=fragment.lastIndexOf("        end)");
 const yieldAt=fragment.indexOf("        task.wait((state.hud or state.activeHud)");
 assert.ok(close>=0&&yieldAt>close,"HUD must yield after protected maintenance");
 assert.ok(fragment.indexOf('perfCounters.cpu.record("HUD"')>close,"sample failed work");
});
test("Booster FIFO faults do not kill queue owner or bypass bounded repair",()=>{
 const start=queue.indexOf("task.spawn(function()\n    while alive do",queue.indexOf("function boosterPro.queueObject"));
 const end=queue.indexOf("for _, property in ipairs(lightingProperties)",start);
 assert.ok(start>=0&&end>start);
 const fragment=queue.slice(start,end);
 assert.match(fragment,/if not boosterPro\.queuedProcessed\[obj\] and obj\.Parent then/);
 assert.match(fragment,/local processedOK, processErr = pcall\(optimizeObject, obj\)/);
 assert.match(fragment,/if not processedOK then/);
 assert.match(fragment,/boosterPro.queueDropped = boosterPro.queueDropped \+ 1/);
 assert.match(fragment,/queueDropped > boosterPro.repairCoveredDrops/);
 assert.match(fragment,/boosterPro.queuedProcessed\[obj\] = nil/);
 assert.match(fragment,/task.wait\(\(not state.booster and 0\.75\)/);
});
test("Existing UI, Android and build entrypoints remain source-identical",()=>{
 const names=["00_config","01_access_gate","02_state_and_services","03_esp_tracker",
 "04_lighting_and_booster","05_weapons_and_recoil","05_player_visuals",
 "06_gui_runtime","07_esp_overlays","08_ui_controls","09_misc_and_diagnostics",
 "10_run_and_cleanup"];
 const assembled=names.map(n=>get("src/"+n+".lua")).join("");
 assert.equal(get("Hub.lua"),assembled);
 assert.equal(get("Visuals.lua"),assembled);
 assert.match(get("Start.lua"),/820cc94eb51a152d9d36270cb99bb444cb4093f3\/Visuals\.lua/);
});
