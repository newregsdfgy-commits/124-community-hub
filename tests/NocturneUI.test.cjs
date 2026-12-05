"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const gui=fs.readFileSync("src/06_gui_runtime.lua","utf8");
const controls=fs.readFileSync("src/08_ui_controls.lua","utf8");
test("Nocturne 5.0 has compact graphite chrome, brand, bottom nav and active strokes",()=>{
 assert.match(gui,/Nocturne UI 5\.0/);
 assert.match(gui,/Name = "NocturneSignature"/);
 assert.match(gui,/Name = "BrandFacet"/);
 assert.match(gui,/Text = "NOCTURNE"/);
 assert.match(gui,/Text = "124 VISUALS  \/  v" \.\. CONFIG\.Version/);
 assert.match(gui,/Name = "ActiveLine"[\s\S]*?Position = UDim2\.new\(0\.5, 0, 1, -1\)/);
 assert.match(gui,/tabButtons\[name\]\.BackgroundColor3 = selected and P\.navSelected or P\.navIdle/);
 assert.match(gui,/Name = "SettingsShortcut"/);
 assert.match(gui,/local function buildNavIcon\(parent, key\)/);
 assert.doesNotMatch(gui,/BlurEffect/);
});
test("cards and existing controls use restrained accents without per-frame UI workers",()=>{
 assert.match(gui,/round\(card, 11\)/);
 assert.match(gui,/round\(chart, 12\)/);
 assert.match(gui,/round\(actions, 12\)/);
 assert.match(controls,/Name = "ToggleActiveRail"/);
 assert.match(controls,/Name = "ActionAccent"/);
 assert.match(controls,/Name = "Fill"[\s\S]*?ColorSequence\.new\(P\.accent,/);
 assert.match(controls,/local buttons, outlines = \{\}, \{\}/);
});
test("responsive compact geometry preserves gameplay controls and UI callback wiring",()=>{
 for(const size of ["52","49","78","72"]){
  assert.match(controls,new RegExp("Size = UDim2\\.new\\(1, 0, 0, "+size+"\\)"));
 }
 assert.match(controls,/Size = UDim2\.fromOffset\(40, 22\), BackgroundColor3 = P\.off/);
 assert.match(controls,/Size = UDim2\.new\(1, -20, 0, 29\)/);
 assert.match(gui,/local function applyResponsiveLayout\(\)/);
 assert.match(gui,/if page == pages\.AIM then\s+local reserved = 52/);
 assert.match(gui,/safeActivate\(button, function\(\) showPage\(name\) end\)/);
 assert.doesNotMatch(gui,/RenderStepped:Connect|BindToRenderStep/);
});
