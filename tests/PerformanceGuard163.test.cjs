"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const rd=p=>fs.readFileSync(p,"utf8");
const config=rd("src/00_config.lua"),state=rd("src/02_state_and_services.lua");
const aim=rd("src/04_lighting_and_booster.lua"),run=rd("src/10_run_and_cleanup.lua");
const tracker=rd("src/03_esp_tracker.lua"),overlays=rd("src/07_esp_overlays.lua");
const ui=rd("src/08_ui_controls.lua");
test("Guard owns reversible world FX and restores after OFF/unload",()=>{
 assert.match(state,/function world\.sync\(\)/);
 assert.match(state,/function world\.shutdown\(\)/);
 assert.match(state,/world\.saved\[object\] = \{original = true\}/);
 assert.match(state,/restoreEffect\(object\)/);
 assert.match(state,/Workspace\.DescendantAdded:Connect\(enqueue\)/);
 assert.match(state,/Lighting\.DescendantAdded:Connect\(enqueue\)/);
 assert.match(state,/if world\.enabled then/);
 assert.match(ui,/"guardWorldFx", function\(\)/);
});
test("AIM heavy target selection and LOS happen outside render",()=>{
 const scanner=aim.slice(aim.indexOf("local function aimScanHeartbeat()"),aim.indexOf("local function aimFrame(dt)"));
 const render=aim.slice(aim.indexOf("local function aimFrame(dt)"));
 assert.match(scanner,/findAimTarget\(camera\)/);
 assert.match(scanner,/canSee\(camera, point, current\.character\)/);
 assert.doesNotMatch(render,/findAimTarget\(|canSee\(|Raycast\(/);
 assert.match(run,/pcall\(aimScanHeartbeat\)/);
 assert.match(run,/task\.wait\(engaged/);
});
test("FPS status transitions never execute within RenderStepped",()=>{
 const rs=run.slice(run.indexOf("connect(RunService.RenderStepped, function(dt)"),run.indexOf("connect(RunService.Heartbeat, function()"));
 assert.doesNotMatch(rs,/guard\.update|boosterPro\.measure|updateAutoPerformanceTier/);
 assert.match(run,/perfCounters\.guard\.world\.sync\(\)/);
});
test("Guard uses optional radius, render Hz cap and stored toggle",()=>{
 assert.match(config,/GuardMaxRenderMetersL2 = 110/);
 assert.match(state,/function perfCounters\.guard\.effectiveDistance\(\)/);
 assert.match(tracker,/perfCounters\.guard\.effectiveDistance\(\)/);
 assert.match(overlays,/perfCounters\.guard\.effectiveDistance\(\)/);
 assert.match(run,/CONFIG\.GuardVisualHzL0/);
 assert.match(ui,/"guardWorldFx"/);
});
test("AIM candidates and ESP geometry reuse data",()=>{
 assert.match(state,/candidateCache = setmetatable\(\{\}, \{__mode = "k"\}\)/);
 assert.match(aim,/aimPro\.candidateCache\[player\]/);
 assert.match(overlays,/local dx, dy = screenPosition\.X - sourceX/);
 const corners=overlays.slice(overlays.indexOf("local function drawCornerBox"),
     overlays.indexOf("local function refreshShapes()"));
 assert.doesNotMatch(corners,/Vector2\.new/);
 assert.equal((corners.match(/setLineXY\(item\.box\[/g)||[]).length,8);
});
