"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const ui=read("src/06_gui_runtime.lua");
const widgets=read("src/08_ui_controls.lua");
const hub=read("Hub.lua"),mirrored=read("Visuals.lua");
const start=read("Start.lua");

test("release version and exact 12-module deterministic build",()=>{
 assert.match(hub,/Version = "1\.6\.2"/);
 assert.match(start,/820cc94eb51a152d9d36270cb99bb444cb4093f3\/Visuals\.lua/);
 const names=["00_config.lua","01_access_gate.lua","02_state_and_services.lua",
 "03_esp_tracker.lua","04_lighting_and_booster.lua","05_weapons_and_recoil.lua",
 "05_player_visuals.lua","06_gui_runtime.lua","07_esp_overlays.lua","08_ui_controls.lua",
 "09_misc_and_diagnostics.lua","10_run_and_cleanup.lua"];
 assert.equal(hub,mirrored);
 assert.equal(hub,names.map(n=>read("src/"+n)).join(""));
});
test("reference-based compact window respects safe desktop and touch margins",()=>{
 assert.match(ui,/local marginX = mobile and 14 or 38/);
 assert.match(ui,/local marginY = mobile and 14 or 30/);
 assert.match(ui,/local width = math\.min\(820/);
 assert.match(ui,/local height = math\.min\(545/);
 assert.match(ui,/return width, height, wide, 1/);
});
test("true two-column layout includes ESP on wide screens without shrinking controls",()=>{
 assert.match(ui,/local singleColumn = not wide\s+or width - contentX - contentRight < 710/);
 assert.doesNotMatch(ui,/or page == pages\.ESP/);
 assert.match(ui,/info\.right\.Visible = false/);
 assert.match(ui,/info\.right\.Visible = true/);
 assert.match(ui,/info\.left\.Size = UDim2\.fromScale\(1, 1\)/);
 assert.match(ui,/for _, item in ipairs\(info\.widgets\) do/);
});
test("bottom navigation captions use independent hit-safe text geometry, not padded button text",()=>{
 assert.match(ui,/local navIconStrokes, navIconFills, navTextLabels = \{\}, \{\}, \{\}/);
 assert.match(ui,/Name = "TabLabel"/);
 assert.match(ui,/Position = UDim2\.fromOffset\(43, 0\)/);
 assert.match(ui,/navTextLabels\[nav\.key\]\.Text = short/);
 assert.doesNotMatch(ui,/button\.Text = "       " \.. short/);
 assert.match(ui,/Name = "ColumnDivider"/);
});
test("five original tabs moved to fixed bottom nav with horizontal touch scroll",()=>{
 for(const key of ["ESP","AIM","PLAYER","MISC","MEMORY"])assert.ok(ui.includes('key = "'+key+'"'));
 assert.match(ui,/Name = "VisualsNavigation"/);
 assert.match(ui,/Position = UDim2\.new\(0, 0, 1, -54\)/);
 assert.match(ui,/ScrollingDirection = Enum\.ScrollingDirection\.X/);
 assert.match(ui,/navigationLayout\.FillDirection = Enum\.FillDirection\.Horizontal/);
 assert.match(ui,/navSlots\.CanvasSize = UDim2\.fromOffset\(buttonWidth \* 5/);
 assert.match(ui,/buttons == 5/);
});
test("section accent and compact control rows are nonoverlapping",()=>{
 assert.match(widgets,/Size = UDim2\.fromOffset\(3, hero and 17 or 15\)/);
 assert.match(widgets,/Size = UDim2\.new\(1, 0, 0, hero and 48 or 42\)/);
 assert.match(widgets,/Name = key, Size = UDim2\.new\(1, 0, 0, 52\)/);
 assert.match(widgets,/Name = key \.\. "Slider", Size = UDim2\.new\(1, 0, 0, 78\)/);
});
test("branded header, active page text and safe utility buttons retained",()=>{
 assert.match(ui,/Text = "NOCTURNE"/);
 assert.match(ui,/Text = "124 VISUALS  \/  v" \.\. CONFIG\.Version/);
 assert.match(ui,/Name = "SettingsShortcut"/);
 assert.match(ui,/Name = "CurrentPageTitle"/);
 assert.match(ui,/safeActivate\(settingsHeader, function\(\) showPage\("MEMORY"\) end\)/);
 assert.match(ui,/Name = "CloseHub"/);
 assert.match(ui,/Name = "Minimize"/);
});
test("cleanup only removes this exact menu GUI",()=>{
 assert.match(ui,/existing\.Name == "Army124CommunityVisualsGUI"/);
 assert.match(ui,/existing:IsA\("ScreenGui"\)/);
 assert.match(ui,/existing\.Enabled = false/);
 assert.match(ui,/existing:Destroy\(\)/);
});
test("native scrolling, original ESP and player functions were preserved",()=>{
 assert.match(ui,/ClipsDescendants = true, ZIndex = 2/);
 assert.match(ui,/AutomaticCanvasSize = Enum\.AutomaticSize\.Y/);
 assert.match(ui,/Name = "PremiumContentPlate"/);
 for(const label of ["ESP подсветка","Линия над игроками","2D Box",
 "Имена","Здоровье","Дистанция","Цвет ESP","Локальный прицел"]){
    assert.ok(widgets.includes(label),label);
 }
 for(const token of ["local playerFX = (function()","local function refreshESP()",
 "function controller.restoreSpread()","function boosterPro.restoreGraphicsSliced(",
 "local function aimFrame(dt)","boosterPro.uiAudit = function()"]){
   assert.ok(hub.includes(token),token);
 }
});
