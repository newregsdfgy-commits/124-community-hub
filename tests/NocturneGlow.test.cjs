"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const code=fs.readFileSync("src/06_gui_runtime.lua","utf8");
const overlay=code.slice(code.indexOf("-- Glow lifecycle:"),code.indexOf('local emblem = mk("TextButton", {',code.indexOf("-- Glow lifecycle:")));
test("Nocturne 5.0 defaults decorative glow off but keeps bounded optional tween owner",()=>{
 assert.match(code,/glow = \{enabled = false/);
 assert.match(overlay,/or not UI_TOKENS\.glow\.enabled then/);
 assert.match(code,/Nocturne UI 5\.0/);
 assert.match(code,/Name = "VioletAura"/);
 assert.match(code,/Name = "VioletAuraCore"/);
 assert.match(code,/Name = "NocturneSignature"/);
 assert.match(overlay,/TweenInfo\.new\(3\.4, Enum\.EasingStyle\.Sine, Enum\.EasingDirection\.InOut, -1, true\)/);
 assert.match(overlay,/TweenInfo\.new\(5\.2, Enum\.EasingStyle\.Sine, Enum\.EasingDirection\.InOut, -1, true\)/);
 assert.match(overlay,/addGlowTween\(auraOuterStroke, glowLong/);
 assert.match(overlay,/addGlowTween\(auraInnerStroke, glowLong/);
 assert.match(overlay,/addGlowTween\(signature, glowSlow/);
 assert.match(overlay,/addGlowTween\(cornerWash, glowSlow/);
 assert.doesNotMatch(overlay,/RenderStepped|Heartbeat|while\s+true|task\.spawn|task\.delay/);
});
test("glow is stopped when hidden, disabled, unloaded or boot aborted",()=>{
 assert.match(overlay,/if glowActive then return end/);
 assert.match(overlay,/not gui\.Enabled or not panel\.Visible/);
 assert.match(overlay,/table\.clear\(glowTweens\)/);
 assert.match(overlay,/if #glowTweens == 0 then glowActive = false end/);
 assert.match(code,/connect\(panel:GetPropertyChangedSignal\("Visible"\), syncGlowAnimation\)/);
 assert.match(code,/connect\(gui:GetPropertyChangedSignal\("Enabled"\), syncGlowAnimation\)/);
 assert.match(code,/local function hidePanelAnimation\(\)[\s\S]*?stopMenuGlow\(\)/);
 assert.match(code,/if boosterPro\.stopMenuGlow then pcall\(boosterPro\.stopMenuGlow\) end/);
});
test("menu only changes visual strokes; existing control and responsive geometry remain",()=>{
 for(const term of ['Name = "CommunityVisualsPanel"','Name = "NavigationSlots"','Name = "AimPinnedSwitch"']){
   assert.ok(code.includes(term)||fs.readFileSync("src/08_ui_controls.lua","utf8").includes(term),term);
 }
 assert.match(code,/local function applyResponsiveLayout\(\)/);
 assert.match(code,/Name = "BrandTitle"/);
 assert.match(code,/Name = "Minimize"/);
 assert.match(code,/Name = "CloseHub"/);
});
