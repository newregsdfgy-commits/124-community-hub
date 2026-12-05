"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const gui=fs.readFileSync("src/06_gui_runtime.lua","utf8");
const controls=fs.readFileSync("src/08_ui_controls.lua","utf8");
test("Nocturne design has static chrome, visible brand and differentiated navigation",()=>{
  assert.match(gui,/Nocturne UI 4\.3/);
  assert.match(gui,/Name = "NocturneSignature"/);
  assert.match(gui,/Name = "BrandFacet"/);
  assert.match(gui,/Text = "124 VISUALS"/);
  assert.match(gui,/Text = "NOCTURNE  \/  v" \.. CONFIG\.Version/);
  assert.match(gui,/Name = "ActiveLine"[\s\S]*?Position = UDim2\.fromOffset\(3, 10\)/);
  assert.match(gui,/tabButtons\[name\]\.BackgroundColor3 = selected and P\.navSelected or P\.navIdle/);
  assert.match(gui,/Name = "SidebarStatus"/);
  assert.doesNotMatch(gui,/BlurEffect/);
});
test("cards and controls use constrained static accents, not animation workers",()=>{
  assert.match(gui,/round\(card, 11\)/);
  assert.match(gui,/round\(chart, 12\)/);
  assert.match(gui,/round\(actions, 12\)/);
  assert.match(controls,/Name = "ToggleActiveRail"/);
  assert.match(controls,/Name = "ActionAccent"/);
  assert.match(controls,/Name = "Fill"[\s\S]*?ColorSequence\.new\(Color3\.fromRGB\(111, 209, 224\),/);
  assert.match(controls,/local buttons, outlines = \{\}, \{\}/);
});
test("all touch geometry, page structure and interaction paths remain unchanged",()=>{
  for(const size of ["62","61","92","72"]){
    assert.match(controls,new RegExp("Size = UDim2\\.new\\(1, 0, 0, "+size+"\\)"));
  }
  assert.match(controls,/Size = UDim2\.fromOffset\(40, 22\), BackgroundColor3 = P\.off/);
  assert.match(controls,/Size = UDim2\.new\(1, -20, 0, 32\)/);
  assert.match(gui,/local function applyResponsiveLayout\(\)/);
  assert.match(gui,/if page == pages\.AIM then\s+local reserved = 52/);
  assert.match(gui,/safeActivate\(button, function\(\) showPage\(name\) end\)/);
  assert.doesNotMatch(gui,/RenderStepped:Connect|BindToRenderStep/);
});
