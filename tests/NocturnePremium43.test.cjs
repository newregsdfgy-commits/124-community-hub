"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const gui=fs.readFileSync("src/06_gui_runtime.lua","utf8");
const controls=fs.readFileSync("src/08_ui_controls.lua","utf8");
const footer=fs.readFileSync("src/09_misc_and_diagnostics.lua","utf8");
test("save lifecycle is initialized and debounce remains single-worker",()=>{
 const a=gui.indexOf("-- Save debounce generation must be initialized");
 const b=gui.indexOf("local function readProfileFile()",a);
 assert.ok(a>=0&&b>a);
 const save=gui.slice(a,b);
 assert.match(save,/local dirtyToken = 0/);
 assert.equal((save.match(/dirtyToken = dirtyToken \+ 1/g)||[]).length,2);
 assert.match(save,/if saveWorkerPending then return end/);
 assert.match(save,/dirtyToken = dirtyToken \+ 1[\s\S]*?saveLastRequested = nil/);
});
test("Premium Dark design tokens and static beveled depth are present",()=>{
 assert.match(gui,/Nocturne UI 5\.0 \/ Zenin-reference geometry/);
 assert.match(gui,/local UI_TOKENS = \{/);
 assert.match(gui,/radius = \{panel = 11, surface = 10, card = 8/);
 assert.match(gui,/motion = \{open = 0\.22, tab = 0\.18, toggle = 0\.14, hover = 0\.12/);
 assert.match(gui,/Name = "NocturneBevel"/);
 assert.match(gui,/Name = "NocturneSignature"/);
 assert.match(gui,/Name = "VioletAura"/);
 assert.doesNotMatch(gui,/BlurEffect/);
});
test("on-demand control tweens have lifecycle cleanup and failure fallback",()=>{
 assert.match(gui,/local uiHoverEntries = \{\}/);
 assert.match(gui,/local function bindHoverStroke\(control, stroke, resting, focused\)/);
 assert.match(gui,/if not UserInputService\.MouseEnabled then return end/);
 assert.match(gui,/boosterPro\.stopUIHover = function\(\)/);
 assert.match(gui,/if boosterPro\.stopUIHover then boosterPro\.stopUIHover\(\) end/);
 assert.match(gui,/if boosterPro\.stopUIHover then pcall\(boosterPro\.stopUIHover\) end/);
 assert.match(controls,/bindHoverStroke\(button, buttonBorder, 0\.56, 0\.25\)/);
 assert.match(controls,/switchHalo\.Transparency = enabled and 0\.73 or 0\.96/);
 assert.match(controls,/local played = pcall\(function\(\) tween:Play\(\) end\)/);
});
test("animated footer notifications are event-driven and cleaned on hide",()=>{
 assert.match(footer,/connect\(status:GetPropertyChangedSignal\("Text"\), function\(\)/);
 assert.match(footer,/boosterPro\.stopFooterMotion = function\(\)/);
 assert.match(footer,/if not alive or not status\.Parent or not panel\.Visible or not gui\.Enabled then/);
 assert.match(gui,/if boosterPro\.stopFooterMotion then boosterPro\.stopFooterMotion\(\) end/);
 assert.match(gui,/if boosterPro\.stopFooterMotion then pcall\(boosterPro\.stopFooterMotion\) end/);
});
test("existing Android and gameplay controls remain intact",()=>{
 assert.match(gui,/local function windowMetrics\(view\)/);
 assert.match(gui,/local function applyResponsiveLayout\(\)/);
 for(const [name,size] of [["AimModeSelector",63],["AimKeybind",78]]){
   assert.ok(controls.includes('Name = "'+name+'", Size = UDim2.new(1, 0, 0, '+size+')'),name);
 }
 assert.match(controls,/Name = key, Size = UDim2\.new\(1, 0, 0, 52\)/);
 assert.match(controls,/Name = key \.\. "Slider", Size = UDim2\.new\(1, 0, 0, 78\)/);
 assert.match(gui,/safeActivate\(dashboardShortcut, function\(\) showPage\("HOME"\) end\)/);
});
