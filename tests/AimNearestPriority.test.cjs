"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const aim=fs.readFileSync("src/04_lighting_and_booster.lua","utf8");
const config=fs.readFileSync("src/00_config.lua","utf8");
const state=fs.readFileSync("src/02_state_and_services.lua","utf8");
test("nearest distance wins even if farther target is nearer crosshair",()=>{
  assert.match(aim,/local distanceSquared = offset:Dot\(offset\)/);
  assert.match(aim,/candidate\.humanoid = hum/);
  assert.match(aim,/candidate\.pixelsSquared, candidate\.distanceSquared = pixelSquared, distanceSquared/);
  const score=aim.slice(aim.indexOf("local function aimCandidateBefore(a, b)"),
                        aim.indexOf("local function findAimTarget(camera)"));
  assert.ok(score.indexOf("a.distanceSquared ~= b.distanceSquared") <
            score.indexOf("a.pixelsSquared ~= b.pixelsSquared"),"distance must be compared first");
  assert.match(score,/return a\.player\.UserId < b\.player\.UserId/);
  assert.match(state,/targetLock = true/);
});
test("close-range override only while lock disabled, only valid in-front on-screen candidates",()=>{
  assert.match(config,/AimClosePriorityMeters = 8/);
  assert.match(config,/AimCloseFovMultiplier = 1\.65/);
  assert.match(aim,/if not state\.targetLock and distanceSquared <= closeStuds \* closeStuds then/);
  assert.match(aim,/if not projectionOk or not projected or not onScreen or projected\.Z <= 0 then/);
  assert.match(aim,/if pixelSquared > fovLimit \* fovLimit then return nil end/);
  assert.match(aim,/if withLos and not canSee\(camera, point, character\) then return nil end/);
});
