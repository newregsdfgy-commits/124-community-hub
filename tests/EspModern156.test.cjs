"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const read=p=>fs.readFileSync(p,"utf8");
const tracker=read("src/03_esp_tracker.lua");
const overlays=read("src/07_esp_overlays.lua");
const cfg=read("src/00_config.lua");
const ui=read("src/08_ui_controls.lua");
const hub=read("Hub.lua");
const visuals=read("Visuals.lua");
const launcher=read("Start.lua");
test("v1.6.2 entrypoints, launcher and visual-only migration",()=>{
  assert.equal(hub,visuals);
  assert.ok(hub.includes('Version = "1.6.2"'));
  assert.ok(launcher.includes("820cc94eb51a152d9d36270cb99bb444cb4093f3/Visuals.lua"));
  assert.match(tracker,/local function createRender\(player, character, head\)/);
  assert.match(tracker,/local function updatePlayer\(player, myRoot, allowCreate\)/);
  assert.match(overlays,/syncEspVisuals = function\(\)/);
});
test("new Tactical ESP chips preserve all independent label controls",()=>{
  for(const value of ["Army124ESPIdentity","Army124ESPHealthBadge","Army124ESPDistanceBadge",
      "HpTrack","HpFill","TeamAccent"]) assert.ok(tracker.includes(value),value);
  for(const field of ["item.nameChip","item.healthChip","item.distanceChip",
     "item.healthFill","item.identityBorder","item.identityRail"]) assert.ok(tracker.includes(field),field);
  assert.match(tracker,/setIfDifferent\(item\.nameChip, "Visible", showName\)/);
  assert.match(tracker,/setIfDifferent\(item\.healthChip, "Visible", showHealth\)/);
  assert.match(tracker,/setIfDifferent\(item\.distanceChip, "Visible", showDistance\)/);
  assert.match(tracker,/math\.clamp\(hum\.Health \/ maxHp, 0, 1\)/);
  assert.match(tracker,/UDim2\.new\(hpFraction, 0, 1, 0\)/);
  assert.match(tracker,/showName and \(hasMeta and CONFIG\.EspLabelHeight or 16\) or 9/);
  assert.match(tracker,/setIfDifferent\(item\.billboard, "Adornee", head\)/);
  assert.match(tracker,/setIfDifferent\(item\.highlight, "OutlineColor", color\)/);
});
test("corner-box replaces four full edges with eight re-used partial segments",()=>{
  assert.match(overlays,/local function drawCornerBox\(item, top, bottom, thickness, color\)/);
  assert.match(overlays,/ensureShapeLines\(item, "box", 8\)/);
  assert.equal((overlays.match(/setLineXY\(item\.box\[\d+\]/g)||[]).length,8);
  assert.match(overlays,/drawCornerBox\(item, top, bottom,\s+state\.espLineThickness, getPlayerColor\(player\)\)/);
  assert.match(cfg,/ShapeNewLinesPerDraw = 12/);
  assert.match(overlays,/local budget = math\.min\(espLimit\(\), CONFIG\.EspShapeQualityLimit\)/);
  assert.doesNotMatch(overlays,/local budget = tier == "ECO"/);
});
test("original ESP switches, team colors, range, tracer and cleanup remain",()=>{
  for(const flag of ["esp","tracers","espBox","names","health","distance",
    "teamColors","espEnemyOnly","espRangeMeters","espMaxTargets","espColorPreset"])
      assert.ok(ui.includes('"'+flag+'"')||tracker.includes('state.'+flag),flag);
  for(const label of ['"ESP подсветка"','"Линия над игроками"','"2D Box"','"Имена"',
    '"Здоровье"','"Дистанция"','"Цвет команд"']) assert.ok(ui.includes(label),label);
  assert.match(overlays,/local sourceX, sourceY = viewportSize\.X \* 0\.5, 12/);
  assert.match(overlays,/clearTracers = function\(\)/);
  assert.match(overlays,/local function clearShapes\(\)/);
  assert.match(tracker,/local function deleteRender\(player\)/);
  assert.match(tracker,/local function refreshESP\(\)/);
  assert.match(tracker,/local function bindLocalEspCharacter\(character\)/);
});
test("new surfaces remain low-cost and no new per-player frame connections",()=>{
  assert.match(cfg,/EspFillTransparency = 0\.97/);
  assert.match(cfg,/EspLabelWidth = 116/);
  assert.doesNotMatch(tracker,/RenderStepped:Connect|Heartbeat:Connect|task\.spawn/);
  assert.doesNotMatch(overlays,/RenderStepped:Connect|Heartbeat:Connect|BindToRenderStep/);
  assert.equal((overlays.match(/task\.spawn\(function\(\)/g)||[]).length,1,
    "only one off-render maintenance worker is allowed");
  assert.match(overlays,/while #lines < count and shapeNewLinesLeft > 0 do/);
});
