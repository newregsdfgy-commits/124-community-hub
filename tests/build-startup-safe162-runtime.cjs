"use strict";
const fs=require("node:fs");
const assert=require("node:assert/strict");
const gui=fs.readFileSync("src/06_gui_runtime.lua","utf8");
const a=gui.indexOf("-- Crash-safe cold boot:");
const b=gui.indexOf("state.antiAfk = false",a);
assert.ok(a>=0&&b>a,"cold start production block not found");
const fragment=gui.slice(a,b);
const pre=`local state={esp=true,tracers=true,espBox=true,controlRecoil=true,fullbright=true}
local saved={esp=true,tracers=true,espBox=true,controlRecoil=true,fullbright=true}
-- Emulate applying an auto-loaded CUSTOM profile before the safety reset.`;
const checks=`for _, key in ipairs({"esp","tracers","espBox","controlRecoil","fullbright"}) do
    assert(state[key] == false, "cold start must not activate " .. key)
    assert(saved[key] == true, "cold start must not overwrite saved preferences: " .. key)
end
print("PASS: production crash-safe cold startup disables costly auto-activated effects without editing CUSTOM")`;
fs.mkdirSync(".tools",{recursive:true});
fs.writeFileSync(".tools/StartupSafe162.luau",pre+"\n"+fragment+"\n"+checks,"utf8");
console.log("Generated production crash-safe cold-start regression");
