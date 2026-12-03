"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const tracker=fs.readFileSync("src/03_esp_tracker.lua","utf8");
const overlays=fs.readFileSync("src/07_esp_overlays.lua","utf8");
const cfg=fs.readFileSync("src/00_config.lua","utf8");
const core=fs.readFileSync("src/10_run_and_cleanup.lua","utf8");
test("ECO, Guard and QUALITY never change which valid 2D boxes are admitted",()=>{
 const shape=overlays.slice(overlays.indexOf("local function refreshShapes()"),overlays.indexOf("syncEspVisuals = function()"));
 assert.match(shape,/local budget = math\.min\(espLimit\(\), CONFIG\.EspShapeQualityLimit\)/);
 assert.doesNotMatch(shape,/budget = tier == "ECO"/);
 assert.doesNotMatch(shape,/GuardShapeMaxL/);
 assert.match(core,/tier == "ECO" and CONFIG\.EspVisualEcoHz/);
 assert.match(cfg,/EspShapeQualityLimit = 32/);
});
test("same-character streaming failures keep reusable GUIs hidden, not destroyed",()=>{
 const helper=tracker.slice(tracker.indexOf("local function suspendEspRender(item)"),
                            tracker.indexOf("local function updatePlayer("));
 const update=tracker.slice(tracker.indexOf("local function updatePlayer("),
                            tracker.indexOf("local function sameTeamESP("));
 assert.match(helper,/item\.inactiveSince = os\.clock\(\)/);
 assert.match(helper,/setIfDifferent\(item\.highlight, "Enabled", false\)/);
 assert.match(helper,/setIfDifferent\(item\.billboard, "Enabled", false\)/);
 assert.match(helper,/setIfDifferent\(item\.tracer, "Visible", false\)/);
 assert.match(update,/if not character or \(hum and hum\.Health <= 0\) then\s+deleteRender\(player\)/);
 assert.match(update,/if not \(head and root\) then[\s\S]*?suspendEspRender\(item\)/);
 assert.match(update,/local wasInactive = item\.inactiveSince ~= nil\s+item\.inactiveSince = nil/);
});
test("render faults are quarantined and active roster contains only live items",()=>{
 const refresh=tracker.slice(tracker.indexOf("local function refreshESP()"),
                             tracker.indexOf("-- Event-assisted ESP refresh"));
 assert.match(refresh,/local suspended = pcall\(suspendEspRender, item\)/);
 assert.match(refresh,/if not suspended then deleteRender\(player\) end/);
 assert.match(refresh,/if activeItem and activeItem\.inactiveSince == nil then/);
 assert.match(refresh,/keep\[player\] = true\s+ordered\[#ordered \+ 1\] = player/);
 assert.match(refresh,/if not keep\[player\] then/);
 assert.match(cfg,/EspCacheMaxExtra = 12/);
});
test("ESP 2.1 does not add new per-frame hooks or change mobile layout",()=>{
 assert.doesNotMatch(tracker,/RenderStepped:Connect|Heartbeat:Connect|BindToRenderStep/);
 assert.doesNotMatch(overlays,/RenderStepped:Connect|Heartbeat:Connect|BindToRenderStep/);
 assert.match(overlays,/while #lines < count and shapeNewLinesLeft > 0 do/);
 assert.match(tracker,/syncESPWatchers\(\) -- No avatar event listeners while ESP is disabled/);
});
