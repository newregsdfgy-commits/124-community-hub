"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const gui=fs.readFileSync("src/06_gui_runtime.lua","utf8");
const launcher=fs.readFileSync("Start.lua","utf8");
test("CUSTOM launch cannot eagerly activate heavy ESP/scene/camera effects",()=>{
 const begin=gui.indexOf("local function applySettings(incoming, autoLoad)");
 const end=gui.indexOf("local function loadCustomSettings()",begin);
 assert.ok(begin>=0&&end>begin);
 const setup=gui.slice(begin,end);
 const guarded=setup.indexOf("if autoLoad then");
 const safety=setup.indexOf("-- Crash-safe cold boot:");
 const finalGuard=setup.indexOf("if CONFIG.PlaceCache.safeBoot == true",guarded);
 assert.ok(guarded>=0&&safety>guarded&&safety<finalGuard);
 for(const key of ["esp","tracers","espBox","controlRecoil","fullbright"]){
   assert.match(setup,new RegExp("state\\."+key+"\\s*=\\s*false"),key);
 }
 assert.match(gui,/local values = table\.clone\(defaultSettings\)/);
 assert.match(gui,/for key, value in pairs\(profiles\.CUSTOM or \{\}\) do values\[key\] = value end/);
 assert.doesNotMatch(setup.slice(safety,finalGuard),/writeProfileFile\(|profiles\.CUSTOM = snapshotState\(\)/);
});
test("launcher records phase before fetching compiling or executing payload",()=>{
 const download=launcher.indexOf('phase=download")');
 const compile=launcher.indexOf('phase=compile")');
 const execute=launcher.indexOf('phase=executing")');
 assert.ok(download>=0&&compile>download&&execute>compile);
 assert.match(launcher,/type\(source\) == "string" and #source or "non-text"/);
 assert.match(launcher,/if launchEnv\.ARMY124_START_RUNNING == true then/);
 assert.match(launcher,/launchEnv\.ARMY124_START_RUNNING = nil/);
 assert.match(launcher,/local compiled, chunk, compileError = pcall\(loadstring, source\)/);
});
test("startup changes do not modify Android geometry or bind new per-frame handlers",()=>{
 const responsive=gui.slice(gui.indexOf("local function windowMetrics(view)"),gui.indexOf("local function showPage(key)"));
 assert.match(responsive,/local function applyResponsiveLayout\(\)/);
 assert.doesNotMatch(gui.slice(gui.indexOf("-- Crash-safe cold boot"),gui.indexOf("state.antiAfk = false")),/RunService|RenderStepped|Heartbeat|Instance\.new|task\.spawn/);
});
