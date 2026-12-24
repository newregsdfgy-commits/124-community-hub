"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const get=p=>fs.readFileSync(p,"utf8");
const booster=get("src/04_lighting_and_booster.lua");
test("Booster uses two reusable protected accessors; no per-property capturing pcall functions",()=>{
  assert.match(booster,/local function readGraphicsProperty\(obj, key\)/);
  assert.match(booster,/local function writeGraphicsProperty\(obj, key, value\)/);
  const a=booster.indexOf("local function optimizeObject(obj, alreadyScreened)");
  const b=booster.indexOf("-- Проходим дерево",a);
  assert.ok(a>=0&&b>a);
  const hot=booster.slice(a,b);
  assert.match(hot,/local read, current = pcall\(readGraphicsProperty, obj, key\)/);
  assert.match(hot,/local wrote = pcall\(writeGraphicsProperty, obj, key, target\)/);
  assert.match(hot,/local checked, applied = pcall\(readGraphicsProperty, obj, key\)/);
  assert.doesNotMatch(hot,/pcall\(function\(\) (?:return )?obj\[key\]/);
  assert.match(hot,/if checked and applied ~= current then/);
  assert.match(hot,/elseif wrote and not checked then/);
  assert.match(hot,/elseif not wrote then/);
});
test("All twelve source fragments still match both shipped bundles, launcher unchanged",()=>{
  const names=["00_config","01_access_gate","02_state_and_services","03_esp_tracker",
    "04_lighting_and_booster","05_weapons_and_recoil","05_player_visuals",
    "06_gui_runtime","07_esp_overlays","08_ui_controls","09_misc_and_diagnostics",
    "10_run_and_cleanup"];
  const built=names.map(n=>get("src/"+n+".lua")).join("");
  assert.equal(get("Hub.lua"),built);
  assert.equal(get("Visuals.lua"),built);
  assert.match(get("Start.lua"),/820cc94eb51a152d9d36270cb99bb444cb4093f3\/Visuals\.lua/);
});
