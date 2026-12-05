"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const read=path=>fs.readFileSync(path,"utf8");
const config=read("src/00_config.lua");
const movement=read("src/08_ui_controls.lua");
const state=read("src/02_state_and_services.lua");
test("initial character traversal is bounded and does not bulk-scan in PreSimulation",()=>{
  const start=movement.indexOf("function movement.startNoclip(character)");
  const end=movement.indexOf("function movement.retryAutoRotates()",start);
  assert.ok(start>=0&&end>start);
  const fragment=movement.slice(start,end);
  assert.doesNotMatch(fragment,/character:GetDescendants\(\)/);
  assert.match(fragment,/local pending = \{character\}/);
  assert.match(fragment,/visited >= CONFIG\.MiscNoclipInitBatch/);
  assert.match(fragment,/CONFIG\.MiscNoclipInitSliceMs/);
  assert.match(fragment,/task\.wait\(\)/);
  assert.match(config,/MiscNoclipInitBatch = 24/);
  assert.match(config,/MiscNoclipInitSliceMs = 0\.5/);
});
test("stale character scans are cancelled and new instances are event-watched",()=>{
  assert.match(movement,/noclipScanRevision = movement\.noclipScanRevision \+ 1/);
  assert.match(movement,/revision ~= movement\.noclipScanRevision/);
  assert.ok(movement.indexOf("character.DescendantAdded:Connect") <
    movement.indexOf("local pending = {character}"));
  assert.match(movement,/movement\.noclipCharacter ~= character/);
});
test("CPU instrumentation records failure duration before propagating error",()=>{
  const start=state.indexOf("function perfCounters.cpu.instrument(name, fn)");
  const end=state.indexOf("function perfCounters.cpu.summary()",start);
  assert.ok(start>=0&&end>start);
  const fragment=state.slice(start,end);
  assert.match(fragment,/local ok, a, b, c = pcall\(fn, \.\.\.\)/);
  assert.match(fragment,/if not ok then error\(a, 0\) end/);
  assert.ok(fragment.indexOf("perfCounters.cpu.record(")<fragment.indexOf("if not ok then error"));
});
test("both release bundles are byte-identical to each other",()=>{
  assert.equal(read("Hub.lua"),read("Visuals.lua"));
});
