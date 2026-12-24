"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const read=p=>fs.readFileSync(p,"utf8");
const move=read("src/08_ui_controls.lua");
const aura=read("src/05_player_visuals.lua");
const booster=read("src/04_lighting_and_booster.lua");
const config=read("src/00_config.lua");
test("Noclip protected handlers are reusable, including 30Hz parent validation",()=>{
 const a=move.indexOf("function movement.recordPart(obj)");
 const b=move.indexOf("function movement.startNoclip(character)",a);
 assert.ok(a>=0&&b>a);
 const record=move.slice(a,b);
 assert.match(move,/function movement\.readCollision\(obj\) return obj\.CanCollide end/);
 assert.match(move,/function movement\.disableCollision\(obj\) obj\.CanCollide = false end/);
 assert.match(move,/function movement\.hasParent\(obj\) return obj\.Parent ~= nil end/);
 assert.match(record,/pcall\(movement\.readCollision, obj\)/);
 assert.match(record,/pcall\(movement\.disableCollision, obj\)/);
 assert.doesNotMatch(record,/pcall\(function\(\)/);
 assert.match(move,/local existsOK, exists = pcall\(movement\.hasParent, part\)/);
 assert.match(config,/MiscNoclipRefreshHz = 30/);
 assert.match(move,/movement\.collisionOriginals\[obj\] = true/);
});
test("Aura updates preserve all rates with zero per-tick tables",()=>{
 const a=aura.indexOf("local function updateAuraBudget(strength)");
 const b=aura.indexOf("local function applyAuraPulse()",a);
 assert.ok(a>=0&&b>a);
 const section=aura.slice(a,b);
 assert.doesNotMatch(section,/local rates = \{/);
 assert.match(aura,/local function setAuraRate\(emitter, rate, multiplier\)/);
 assert.match(section,/setAuraRate\(controller\.auraEmitter, 18 \+ strength \* 8, multiplier\)/);
 assert.match(section,/setAuraRate\(controller\.auraMist, 8 \+ strength \* 4, multiplier\)/);
 assert.match(section,/setAuraRate\(controller\.auraSparks, 6 \+ strength \* 2, multiplier\)/);
 assert.match(section,/controller\.lastQuality = eco and "ECO" or "ULTRA"/);
});
test("Protected avatar FIFO is indexed, compacted, outer-loop bounded and freed",()=>{
 const a=booster.indexOf("boosterPro.protectedRestoreQueue = {}");
 const b=booster.indexOf("local function setBooster(enabled",a);
 assert.ok(a>=0&&b>a);
 const section=booster.slice(a,b);
 assert.doesNotMatch(section,/table\.remove\(queue, 1\)/);
 assert.match(section,/queue\[index\] = nil/);
 assert.match(section,/boosterPro\.protectedRestoreHead = index \+ 1/);
 assert.match(section,/if head >= 256 and remaining <= 128 then/);
 assert.match(section,/processedModels >= 16/);
 assert.match(section,/task\.wait\(\)/);
 assert.match(section,/boosterPro\.protectedRestoreHead, boosterPro\.protectedRestoreTail = 1, 0/);
 assert.match(read("src/09_misc_and_diagnostics.lua"),/boosterPro\.protectedRestoreHead, boosterPro\.protectedRestoreTail = 1, 0/);
});
test("Both release bundles exactly equal their ordered sources and loader stays pinned",()=>{
 const order=["00_config","01_access_gate","02_state_and_services","03_esp_tracker",
 "04_lighting_and_booster","05_weapons_and_recoil","05_player_visuals",
 "06_gui_runtime","07_esp_overlays","08_ui_controls","09_misc_and_diagnostics","10_run_and_cleanup"];
 const sum=order.map(n=>read("src/"+n+".lua")).join("");
 assert.equal(read("Hub.lua"),sum);
 assert.equal(read("Visuals.lua"),sum);
 assert.match(read("Start.lua"),/820cc94eb51a152d9d36270cb99bb444cb4093f3\/Visuals\.lua/);
});
