"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const text=path=>fs.readFileSync(path,"utf8");
const gui=text("src/06_gui_runtime.lua");

test("Nocturne keeps fixed tab metadata outside the navigation hot path",()=>{
 const start=gui.indexOf('local pageTitles = {HOME = "Dashboard"');
 const show=gui.indexOf("local function showPage(key)",start);
 const end=gui.indexOf("-- HOME intentionally remains hidden",show);
 assert.ok(start>0 && show>start && end>show);
 const setup=gui.slice(start,show);
 const fn=gui.slice(show,end);
 assert.match(setup,/local pageDescriptions = \{HOME = "Live game performance and optimization overview"/);
 assert.match(fn,/pageHeader.Text = pageTitles\[key\] or key/);
 assert.match(fn,/pageSubHeader.Text = pageDescriptions\[key\] or ""/);
 assert.doesNotMatch(fn,/local titles = \{/);
 assert.doesNotMatch(fn,/local descriptions = \{/);
 assert.match(fn,/sliderDrag = nil/);
 assert.match(fn,/previousTween:Cancel\(\)/);
 assert.match(fn,/name == key or name == previousPage/);
});
test("Nocturne release bundles equal the 12 production source modules",()=>{
 const names=["00_config","01_access_gate","02_state_and_services","03_esp_tracker",
   "04_lighting_and_booster","05_weapons_and_recoil","05_player_visuals",
   "06_gui_runtime","07_esp_overlays","08_ui_controls","09_misc_and_diagnostics",
   "10_run_and_cleanup"];
 const built=names.map(n=>text("src/"+n+".lua")).join("");
 assert.equal(text("Hub.lua"),built);
 assert.equal(text("Visuals.lua"),built);
 assert.match(text("Start.lua"),/820cc94eb51a152d9d36270cb99bb444cb4093f3\/Visuals\.lua/);
});
