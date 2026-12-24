"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const aim=fs.readFileSync("src/04_lighting_and_booster.lua","utf8");
const config=fs.readFileSync("src/00_config.lua","utf8");
const state=fs.readFileSync("src/02_state_and_services.lua","utf8");
test("projection or streaming dropout retains identity but forbids camera motion",()=>{
 assert.match(config,/AimTransientGraceSeconds = 0\.16/);
 assert.match(state,/transientSince = 0/);
 assert.match(state,/aimPro\.transientSince = 0/);
 const scan=aim.slice(aim.indexOf("local function findAimTarget(camera)"),
                     aim.indexOf("local function isRobloxMenuOpen()"));
 assert.match(scan,/if locked\.player\.Character == locked\.character and locked\.humanoid/);
 assert.match(aim,/pcall\(Workspace\.Raycast, Workspace, origin, direction, params\)/);
 assert.match(aim,/pcall\(camera\.WorldToViewportPoint, camera, point\)/);
 assert.match(scan,/if scanStarted - aimPro\.transientSince < CONFIG\.AimTransientGraceSeconds then\s+locked\.blocked = true/);
 assert.match(scan,/withinRange = offset:Dot\(offset\) <= maxStuds \* maxStuds/);
 const scanLoop=aim.slice(aim.indexOf("local function aimScanHeartbeat()"),
                          aim.indexOf("local function aimFrame(dt)"));
 const frame=aim.slice(aim.indexOf("local function aimFrame(dt)"));
 assert.match(scanLoop,/if current\.blocked then[\s\S]*?aimNextScan = math\.min\(aimNextScan, now \+ CONFIG\.AimLostRescanSeconds\)\s+return/);
 assert.match(scanLoop,/current\.blocked = true/);
 assert.match(scanLoop,/if now - aimPro\.transientSince < CONFIG\.AimTransientGraceSeconds/);
 assert.match(scanLoop,/aimPro\.transientSince = 0/);
 assert.match(frame,/if not current or current\.blocked then return end/);
 assert.doesNotMatch(frame,/canSee\(|findAimTarget\(/);
});
test("occlusion still fails closed and no new camera render loop",()=>{
 assert.match(aim,/if not state\.visibleCheck or canSee\(camera, chosen\.Position, kept\.character\) then/);
 assert.match(aim,/if state\.visibleCheck and not scannedThisPass and now >= aimPro\.nextLos then/);
 assert.doesNotMatch(aim,/RenderStepped:Connect|Heartbeat:Connect|BindToRenderStep/);
});
