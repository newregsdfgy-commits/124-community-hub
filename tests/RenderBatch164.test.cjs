"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const rd=p=>fs.readFileSync(p,"utf8");
const config=rd("src/00_config.lua"), guard=rd("src/02_state_and_services.lua");
const esp=rd("src/03_esp_tracker.lua"), overlays=rd("src/07_esp_overlays.lua");
const run=rd("src/10_run_and_cleanup.lua"), aim=rd("src/04_lighting_and_booster.lua");
test("UI is Roblox Instance-based, weak-key dirty checking avoids getter on every draw",()=>{
 assert.match(esp,/local espPropertyCache = setmetatable\(\{\}, \{__mode = "k"\}\)/);
 assert.match(esp,/local previous = cached\[property\]/);
 assert.match(esp,/if previous == nil then previous = instance\[property\] end/);
 assert.match(esp,/instance\[property\] = value\s+cached\[property\] = value/);
 assert.match(esp,/CONFIG\.EspPositionEpsilonPixels/);
 assert.doesNotMatch(esp,/Drawing\.new/);
 assert.match(overlays,/local lineGeometryCache = setmetatable/);
});
test("Cooperative single-flight ESP scan builds an atomic roster",()=>{
 assert.match(esp,/local espScanBusy = false/);
 assert.match(esp,/if espScanBusy then return end/);
 assert.match(esp,/espScanBusy = false\s+if not state\.esp/);
 assert.match(esp,/task\.wait\(\) -- Cooperative scan/);
 assert.match(esp,/local ordered = perfCounters\.espVisual\.nextOrdered/);
 assert.match(esp,/perfCounters\.espVisual\.ordered = ordered/);
 assert.match(esp,/local myRootPosition = myRoot\.Position/);
});
test("UI visual update is batched and old targets are cleared outside the renderer",()=>{
 assert.match(overlays,/local tracerCursor = 1/);
 assert.match(overlays,/for i = tracerCursor, last do/);
 assert.match(overlays,/local shapeDrawCursor, shapeDrawPass/);
 assert.match(overlays,/for i = shapeDrawCursor, last do/);
 assert.match(overlays,/task\.wait\(0\.25\)/);
 assert.match(overlays,/if processed >= 8 then/);
 assert.match(overlays,/local budget = math\.min\(espLimit\(\), CONFIG\.EspShapeQualityLimit\)/);
});
test("Guard frame skip triggers before camera CFrame lookup",()=>{
 const frame=run.slice(run.indexOf("perfCounters.espVisual.frame = function(dt)"),run.indexOf("perfCounters.cpu.wrapped.ESPDraw"));
 const skipped=frame.indexOf("if visual.frameCounter % (perfCounters.guard.frameStride or 1) ~= 0 then");
 assert.ok(skipped>=0);
 assert.ok(skipped<frame.indexOf("local camera = Workspace.CurrentCamera"));
 assert.match(guard,/GuardSkipTwoBelowFps/);
 assert.match(guard,/GuardSkipThreeBelowFps/);
 assert.match(config,/GuardSkipRecoverSamples = 4/);
 assert.match(aim,/local cameraFrame = camera\.CFrame/);
});
