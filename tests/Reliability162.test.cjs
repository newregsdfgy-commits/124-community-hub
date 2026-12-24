"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const rd=p=>fs.readFileSync(p,"utf8");
const state=rd("src/02_state_and_services.lua"), booster=rd("src/04_lighting_and_booster.lua");
const weapons=rd("src/05_weapons_and_recoil.lua"), fx=rd("src/05_player_visuals.lua");
const ui=rd("src/06_gui_runtime.lua"), noclip=rd("src/08_ui_controls.lua"), misc=rd("src/09_misc_and_diagnostics.lua");
test("pre-GUI lifecycle exists before event registration",()=>{
 assert.ok(state.indexOf("env.ARMY124_CLEANUP = bootLifecycle.stop")<state.indexOf("connect(Players.PlayerAdded"));
 for(const [code,fn] of [[booster,"boosterPro.stopWatchingPlayers"],[weapons,"shutdownRecoilControl"],[fx,"playerFX.shutdown"]])
   assert.ok(code.includes("bootLifecycle.hooks[#bootLifecycle.hooks + 1] = "+fn));
});
test("Noclip updates game-side collision baseline before disabling",()=>{
 const a=noclip.slice(noclip.indexOf("function movement.recordPart(obj)"),noclip.indexOf("function movement.startNoclip(character)"));
 assert.ok(a.indexOf("movement.collisionOriginals[obj] = true")<a.indexOf("pcall(movement.disableCollision, obj)"));
 assert.match(a,/movement\.collisionOriginals\[obj\] = false/);
});
test("failed profile restores previous state",()=>{
 assert.match(ui,/local previousState = \{\}/);
 assert.match(ui,/for key, value in pairs\(previousState\) do state\[key\] = value end/);
 assert.match(ui,/if not lightingOK then error/);
 assert.match(ui,/if not spreadOK then error/);
 assert.match(ui,/pcall\(perfCounters\.session\.setEnabled, false\)/);
});
test("unload disables callbacks before config write",()=>{
 const a=misc.slice(misc.indexOf("cleanup = function(safeStop)"));
 assert.ok(a.indexOf("alive = false")<a.indexOf("pcall(flushConfig)"));
});
