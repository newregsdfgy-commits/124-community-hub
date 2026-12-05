"use strict";
const fs=require("node:fs");
const assert=require("node:assert/strict");
const gui=fs.readFileSync("src/06_gui_runtime.lua","utf8");
const first=gui.indexOf('local pageTitles = {HOME = "Dashboard"');
const last=gui.indexOf("-- HOME intentionally remains hidden",first);
assert.ok(first>0&&last>first);
const page=gui.slice(first,last);
const out=String.raw`
local pages={}
local tabButtons,tabUnderline,tabOutlines={},{},{}
for _,name in ipairs({"HOME","ESP","AIM","PLAYER","MISC","MEMORY"}) do
    pages[name]={Visible=false}
    tabButtons[name]={}
    tabUnderline[name]={Visible=false}
    tabOutlines[name]={Transparency=0.90}
end
local P={navSelected="selected",navIdle="idle",text="text",dim="dim"}
local Enum={Font={GothamBold="bold",GothamSemibold="semibold",GothamMedium="medium"},
    EasingStyle={Quad="quad"},EasingDirection={Out="out"}}
local UI_TOKENS={motion={tab=0.2}}
local TweenInfo={new=function(a,b,c) return {a,b,c} end}
local tweenCount,cancelCount=0,0
local TweenService={}
function TweenService:Create(instance,info,goal)
    tweenCount=tweenCount+1
    return {Play=function()
        instance.Transparency=goal.Transparency
    end,Cancel=function()
        cancelCount=cancelCount+1
    end}
end
local pageHeader={Text=""}
local pageSubHeader={Text=""}
local navStrokeTweens={}
local navIconStrokes,navIconFills={},{}
local sliderDrag={}
local captureAimKey=true
local repaints=0
local function repaintAimKeybind() repaints=repaints+1 end
local currentPage=nil
${page}
local function selected(key)
    for name,p in pairs(pages) do
        assert(p.Visible == (name==key),"wrong page visibility: "..name)
        assert(tabUnderline[name].Visible == (name==key))
        assert(tabButtons[name].BackgroundColor3 == (name==key and "selected" or "idle"))
        assert(tabButtons[name].Font == (name==key and "semibold" or "medium"))
    end
end
showPage("ESP")
assert(pageHeader.Text=="Visuals" and pageSubHeader.Text=="Player overlays and visibility controls")
assert(repaints==1 and captureAimKey==false)
assert(tweenCount==0)
selected("ESP")
showPage("MEMORY")
assert(pageHeader.Text=="Memory" and pageSubHeader.Text=="Client graphics, monitoring and performance")
assert(tweenCount==2)
selected("MEMORY")
showPage("MEMORY")
assert(tweenCount==2,"same-page reselect must not allocate transition tweens")
selected("MEMORY")
showPage("AIM")
assert(pageHeader.Text=="Aim" and pageSubHeader.Text=="Targeting, weapon filters and FOV")
assert(tweenCount==4)
selected("AIM")
showPage("HOME")
assert(pageHeader.Text=="Dashboard")
assert(tweenCount==6)
selected("HOME")
showPage("DOES_NOT_EXIST")
assert(pageHeader.Text=="Dashboard" and tweenCount==6)
print("PASS: production Nocturne showPage header, tab state, tween lifecycle and unchanged same-tab behavior")
`;
fs.mkdirSync(".tools",{recursive:true});
fs.writeFileSync(".tools/PerfFixC162.luau",out,"utf8");
console.log("Prepared production-extracted Nocturne showPage Luau regression");
