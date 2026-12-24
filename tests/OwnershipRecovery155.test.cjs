"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const gui=fs.readFileSync("src/06_gui_runtime.lua","utf8");
const ui=fs.readFileSync("src/08_ui_controls.lua","utf8");
const hub=fs.readFileSync("Hub.lua","utf8");
const visuals=fs.readFileSync("Visuals.lua","utf8");
const launcher=fs.readFileSync("Start.lua","utf8");
test("v1.6.2 launcher and deterministic bundles match",()=>{
    assert.equal(hub,visuals);
    assert.ok(hub.includes('Version = "1.6.2"'));
    assert.ok(launcher.includes("820cc94eb51a152d9d36270cb99bb444cb4093f3/Visuals.lua"));
});
test("camera original values are stored per camera and overwritten only by our owned writes",()=>{
    assert.match(gui,/written = setmetatable\(\{\}, \{__mode = "k"\}\)/);
    assert.match(gui,/local imposed = controller\.written\[camera\]/);
    assert.match(gui,/if imposed ~= nil and math\.abs\(current - imposed\) <= 0\.01/);
    assert.match(gui,/controller\.saved\[camera\] = current/);
    assert.match(gui,/controller\.written\[camera\] = nil/);
    assert.match(gui,/controller\.written\[camera\] = degrees/);
});
test("local music re-creates unparented or replaced Sound even when Audio ID is unchanged",()=>{
    assert.match(ui,/local soundService = game:GetService\("SoundService"\)/);
    assert.match(ui,/privateMusic\.sound\.Parent ~= soundService/);
    assert.match(ui,/if privateMusic\.sound and \(privateMusic\.currentId ~= id/);
    assert.match(ui,/sound\.Parent = soundService/);
});
test("camera and audio recovery retain manual shutdown, crosshair and AIM source",()=>{
    assert.match(gui,/function memoryFX\.camera\.reset\(\)/);
    assert.match(ui,/function privateMusic\.shutdown\(\)/);
    assert.match(gui,/local function setAimEnabled\(enabled, activateKeyAim\)/);
    assert.match(hub,/local function aimFrame\(dt\)/);
});

test("malformed custom profile cannot be indexed as a table",()=>{
    assert.match(gui,/if type\(loaded\.profiles\.CUSTOM\) == "table" then/);
    assert.match(gui,/loaded\.profiles\.CUSTOM\.booster == true/);
});
test("manual configuration flush invalidates pending delayed write",()=>{
    const flush=gui.slice(gui.indexOf("flushConfig = function()"),gui.indexOf("requestSave = function()"));
    assert.match(flush,/saveLastRequested = nil/);
    assert.match(gui,/while alive and saveLastRequested ~= nil do/);
    assert.match(gui,/if alive and saveLastRequested ~= nil then\s+saveLastRequested = nil/);
});
test("late audio events preserve pause status and ownership",()=>{
    const music=ui.slice(ui.indexOf("local privateMusic ="),ui.indexOf("-- PLAYER TAB:"));
    assert.match(music,/sound\.Parent == soundService/);
    assert.match(music,/if not privateMusic\.paused then\s+privateMusic\.statusText/);
    assert.match(music,/privateMusic\.loadTimedOut = true/);
    assert.match(music,/privateMusic\.loadTimedOut = false/);
    const misc=fs.readFileSync("src/09_misc_and_diagnostics.lua","utf8");
    assert.match(misc,/elseif privateMusic\.loadTimedOut then/);
    assert.match(misc,/privateMusic\.sound\.Parent ~= game:GetService\("SoundService"\)/);
});
