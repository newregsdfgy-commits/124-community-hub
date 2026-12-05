"use strict";
const fs=require("node:fs");
const code=fs.readFileSync("src/06_gui_runtime.lua","utf8");
const start=code.indexOf("-- Glow lifecycle: 4 engine-owned auto-reverse tweens");
const end=code.indexOf('local emblem = mk("TextButton", {',start);
if(start<0 || end<=start) throw Error("Nocturne glow controller not found");
const fragment=code.slice(start,end);
const pre=String.raw`
local calls = {created=0,played=0,cancelled=0}
local failCreate, failPlay = false, false
local alive = true
local state = {performanceMode="AUTO",performanceGuard=false}
local perfCounters = {guard={level=0}}
local UI_TOKENS = {glow={enabled=false,outerIdle=0.88,innerIdle=0.71,outerActive=0.64,innerActive=0.39}}
local Enum = {EasingStyle={Sine="Sine"},EasingDirection={InOut="InOut"}}
local TweenInfo = {new=function(duration,style,direction,repeats,reverses)
    assert(repeats == -1 and reverses == true,"looping tween must be engine-owned")
    return {duration=duration}
end}
local TweenService = {}
function TweenService:Create(obj, info, goal)
    if failCreate then error("TweenService blocked") end
    calls.created += 1
    return {
        Play=function()
            if failPlay then error("Tween Play blocked") end
            calls.played += 1
            for key, value in pairs(goal) do obj[key] = value end
        end,
        Cancel=function() calls.cancelled += 1 end
    }
end
local function signal() return {} end
local gui = {Parent={},Enabled=true, signals={Enabled=signal()}}
function gui:GetPropertyChangedSignal(key) return self.signals[key] end
local panel = {Parent={},Visible=true, signals={Visible=signal()}}
function panel:GetPropertyChangedSignal(key) return self.signals[key] end
local auraOuterStroke = {Parent={},Transparency=0.88}
local auraInnerStroke = {Parent={},Transparency=0.71}
local signature = {Parent={},BackgroundTransparency=0.22}
local cornerWash = {Parent={},BackgroundTransparency=0.88}
local boosterPro = {}
local handlers = {}
local function connect(sig, handler) handlers[sig] = handler end
`;
const checks=String.raw`
assert(not glowActive and calls.created==0,"minimal skin must avoid perpetual visual tweens by default")
UI_TOKENS.glow.enabled = true -- exercise optional effect lifecycle and failure recovery
syncGlowAnimation()
assert(glowActive and calls.created==4 and calls.played==4,"opt-in glow must start exactly four bounded tweens")
syncGlowAnimation()
assert(calls.created==4,"repeated visible state must not create duplicates")
assert(auraOuterStroke.Transparency==0.64 and auraInnerStroke.Transparency==0.39)
panel.Visible = false
handlers[panel.signals.Visible]()
assert(not glowActive and #glowTweens==0 and calls.cancelled==4,"hide must cancel all tweens")
assert(auraOuterStroke.Transparency==0.88 and auraInnerStroke.Transparency==0.71)
assert(signature.BackgroundTransparency==0.22 and cornerWash.BackgroundTransparency==0.88)
panel.Visible = true
handlers[panel.signals.Visible]()
assert(glowActive and calls.created==8 and calls.played==8,"restore visible menu must restart once")
gui.Enabled = false
handlers[gui.signals.Enabled]()
assert(not glowActive and calls.cancelled==8,"disabled GUI must stop all animated work")
gui.Enabled = true
handlers[gui.signals.Enabled]()
assert(glowActive and calls.created==12,"re-enabled GUI must restore animated glow")
boosterPro.stopMenuGlow()
assert(not glowActive and calls.cancelled==12,"cleanup must cancel all tweens")
failCreate = true
syncGlowAnimation()
assert(not glowActive and #glowTweens==0,"API error must keep static fallback, not stuck state")
failCreate = false
syncGlowAnimation()
assert(glowActive and calls.created==16,"restored TweenService must restart breathing glow")
boosterPro.stopMenuGlow()
failPlay = true
syncGlowAnimation()
assert(not glowActive and #glowTweens==0,"Play errors must not leak the tween or block recovery")
failPlay = false
syncGlowAnimation()
assert(glowActive,"failed animation must retry on next visibility notification")
-- Existing maintenance worker drives ECO and Guard updates without another loop.
state.performanceMode = "ECO"
boosterPro.syncGlowAnimation()
assert(not glowActive and #glowTweens==0,"ECO must pause decorative animation")
state.performanceMode = "AUTO"
boosterPro.syncGlowAnimation()
assert(glowActive,"returning to AUTO must restart animation")
state.performanceGuard = true
perfCounters.guard.level = 2
boosterPro.syncGlowAnimation()
assert(not glowActive and #glowTweens==0,"critical Guard must pause animation")
perfCounters.guard.level = 1
boosterPro.syncGlowAnimation()
assert(glowActive,"Guard recovery must resume animation")
alive = false
syncGlowAnimation()
assert(not glowActive and #glowTweens==0,"unload must stop animations")
print("PASS: actual Nocturne glow lifecycle, hidden pause, restoration and TweenService failures")
`;
fs.mkdirSync(".tools",{recursive:true});
fs.writeFileSync(".tools/MenuGlow.luau",pre+"\n"+fragment+"\n"+checks,"utf8");
console.log("Generated executable production Nocturne glow lifecycle regression");
