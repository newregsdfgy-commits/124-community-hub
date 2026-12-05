"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const gui=fs.readFileSync("src/06_gui_runtime.lua","utf8");
const ui=fs.readFileSync("src/08_ui_controls.lua","utf8");
const hud=fs.readFileSync("src/10_run_and_cleanup.lua","utf8");
const footer=fs.readFileSync("src/09_misc_and_diagnostics.lua","utf8");
test("dashboard is reachable through original brand button and settings via new header",()=>{
 assert.match(gui,/Nocturne UI 5\.0/);
 assert.match(gui,/local emblem = mk\("TextButton", \{\s*Name = "BrandMark"/);
 assert.match(gui,/local dashboardShortcut = emblem/);
 assert.match(gui,/safeActivate\(dashboardShortcut, function\(\) showPage\("HOME"\) end\)/);
 assert.match(gui,/safeActivate\(settingsHeader, function\(\) showPage\("MEMORY"\) end\)/);
 assert.match(gui,/\{key = "HOME", label = "Overview", symbol = "⌂", hidden = true\}/);
 assert.match(footer,/for _, control in ipairs\(bar:GetChildren\(\)\) do/);
 assert.match(footer,/control:IsA\("TextBox"\) or control:IsA\("TextButton"\)/);
});
test("decorative motion defaults off, cleanup and reduced-motion protection remain",()=>{
 assert.match(gui,/glow = \{enabled = false/);
 assert.match(gui,/local reducedMotion = state\.performanceMode == "ECO"/);
 assert.match(gui,/state\.performanceGuard and perfCounters\.guard\.level >= 2/);
 assert.match(gui,/or not UI_TOKENS\.glow\.enabled then/);
 assert.match(gui,/boosterPro\.syncGlowAnimation = syncGlowAnimation/);
 assert.match(hud,/if boosterPro\.syncGlowAnimation then boosterPro\.syncGlowAnimation\(\) end/);
 assert.match(gui,/if boosterPro\.stopMenuGlow then pcall\(boosterPro\.stopMenuGlow\) end/);
 assert.doesNotMatch(gui,/RenderStepped:Connect|BindToRenderStep/);
});
test("tab transitions use only two strokes; stop/hide cancels in-progress tweens",()=>{
 assert.match(gui,/local navStrokeTweens = \{\}/);
 assert.match(gui,/boosterPro\.stopNavTransitions = function\(\)/);
 assert.match(gui,/previousPage and previousPage ~= key/);
 assert.match(gui,/name == key or name == previousPage/);
 assert.match(gui,/TweenInfo\.new\(UI_TOKENS\.motion\.tab, Enum\.EasingStyle\.Quad/);
 assert.match(gui,/if boosterPro\.stopNavTransitions then boosterPro\.stopNavTransitions\(\) end/);
 assert.match(gui,/if boosterPro\.stopNavTransitions then pcall\(boosterPro\.stopNavTransitions\) end/);
});
test("bottom navigation, adaptive two-column mode and pinned controls remain",()=>{
 assert.match(gui,/local function windowMetrics\(view\)/);
 assert.match(gui,/local function applyResponsiveLayout\(\)/);
 assert.match(gui,/Size = UDim2\.fromOffset\(145, 38\)/);
 assert.match(gui,/navSlots\.CanvasSize = UDim2\.fromOffset\(buttonWidth \* 5/);
 assert.match(ui,/Name = "AimModeSelector", Size = UDim2\.new\(1, 0, 0, 63\)/);
 assert.match(ui,/Name = "AimKeybind", Size = UDim2\.new\(1, 0, 0, 78\)/);
 assert.match(ui,/local buttons, outlines = \{\}, \{\}[\s\S]*?for _, mode in ipairs\(modes\)/);
 assert.match(ui,/outlines\[mode\.value\] = mk\("UIStroke"/);
});
