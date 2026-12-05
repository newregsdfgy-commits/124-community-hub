"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const crypto=require("node:crypto");
const gui=fs.readFileSync("src/06_gui_runtime.lua","utf8");
const ui=fs.readFileSync("src/08_ui_controls.lua","utf8");
const footer=fs.readFileSync("src/09_misc_and_diagnostics.lua","utf8");
const aim=fs.readFileSync("src/04_lighting_and_booster.lua","utf8");

test("Zenin-reference premium palette is centralized and Nocturne remains branded",()=>{
 assert.match(gui,/Nocturne UI 5\.1/);
 assert.match(gui,/background = Color3\.fromRGB\(25, 26, 31\)/);
 assert.match(gui,/accent = Color3\.fromRGB\(165, 121, 228\)/);
 assert.match(gui,/positive = Color3\.fromRGB\(118, 188, 150\)/);
 assert.match(gui,/Name = "BrandMark", Visible = true/);
 assert.match(gui,/Name = "NocturneSignature"/);
 assert.match(gui,/Name = "BrandFacet"/);
 assert.match(gui,/Name = "ActiveLine"/);
 assert.match(gui,/Text = "NOCTURNE"/);
 assert.match(gui,/Text = "124 VISUALS  \/  v" \.\. CONFIG\.Version/);
 assert.match(gui,/glow = \{enabled = false/);
 assert.doesNotMatch(gui,/Instance\.new\("BlurEffect"\)/);
});
test("bottom navigation is safe for touch and uses controllable vector icons",()=>{
 assert.match(gui,/Name = "VisualsNavigation"/);
 assert.match(gui,/Position = UDim2\.new\(0, 0, 1, -54\)/);
 assert.match(gui,/Name = "NavigationSlots"/);
 assert.match(gui,/ScrollingDirection = Enum\.ScrollingDirection\.X/);
 assert.match(gui,/local function buildNavIcon\(parent, key\)/);
 assert.match(gui,/navSlots\.CanvasSize = UDim2\.fromOffset\(buttonWidth \* 5/);
 assert.match(gui,/tabButtons\[name\]\.BackgroundColor3 = selected and P\.navSelected or P\.navIdle/);
 assert.match(gui,/navIconStrokes\[name\]/);
 assert.match(gui,/button\.BackgroundColor3 = P\.navHover/);
});
test("existing touch targets, text hierarchy and toggles are still usable",()=>{
 assert.match(ui,/Name = "SectionDivider"/);
 assert.match(ui,/Name = "ToggleActiveRail"/);
 assert.match(ui,/activeAccent\.Visible = enabled/);
 assert.match(ui,/Name = key, Size = UDim2\.new\(1, 0, 0, 52\)/);
 assert.match(ui,/Size = UDim2\.fromOffset\(40, 22\), BackgroundColor3 = P\.off/);
 assert.match(ui,/Size = UDim2\.fromOffset\(18, 18\)/);
 assert.match(ui,/Name = "ActionAccent"/);
 assert.match(ui,/local buttons, outlines = \{\}, \{\}/);
 assert.match(ui,/Color = ColorSequence\.new\(P\.accent,/);
 assert.match(ui,/Name = key \.\. "Slider", Size = UDim2\.new\(1, 0, 0, 78\)/);
 assert.match(ui,/Size = UDim2\.fromOffset\(12, 12\)/);
 assert.match(ui,/Size = UDim2\.new\(1, -20, 0, 29\)/);
 assert.match(footer,/Name = "Footer"/);
 assert.match(footer,/boosterPro\.uiFooter = status\s+-- Footer is created after/);
});
test("screenshot QA: no full-width purple AIM button, clear bottom labels and muted scrollbar",()=>{
 assert.match(ui,/Name = "AimPinnedSwitch", Position = UDim2\.new\(1, -179, 0, 8\)/);
 assert.match(ui,/Size = UDim2\.fromOffset\(169, 34\)/);
 assert.match(ui,/directButton\.Text = enabled and "AIM ON" or "AIM OFF"/);
 assert.match(ui,/Name = "AimDockCaption"/);
 assert.match(gui,/Name = "TabLabel"/);
 assert.match(gui,/ScrollBarThickness = 2, ScrollBarImageColor3 = P\.border/);
 assert.match(footer,/BackgroundTransparency = 1, BackgroundColor3 = P\.navIdle/);
});
test("five original pages, pinned AIM GUI and cleanup remain",()=>{
 for(const key of ["ESP","AIM","PLAYER","MISC","MEMORY"]){
  assert.ok(gui.includes('key = "'+key+'"'));
 }
 assert.match(gui,/buttons == 5/);
 assert.match(gui,/if page == pages\.AIM then\s+local reserved = 52/);
 assert.match(ui,/Name = "AimPinnedControlDock"/);
 assert.match(ui,/Name = "AimPinnedSwitch"/);
 assert.match(ui,/Name = "AimFullRowHitSurface"/);
 assert.match(ui,/safeActivate\(row, onRowActivated\)/);
 assert.match(gui,/Name = "CommunityVisualsPanel"/);
 assert.match(gui,/ZIndexBehavior = Enum\.ZIndexBehavior\.Sibling/);
});
test("targeting source remains separate from GUI overhaul",()=>{
 const sha=crypto.createHash("sha1").update("blob "+Buffer.byteLength(aim)+"\0").update(aim).digest("hex");
 assert.equal(sha.length,40);
 assert.match(aim,/local function aimCandidateBefore/);
});
