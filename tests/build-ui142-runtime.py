#!/usr/bin/env python3
"""Exercise the actual Nocturne 5.1 windowMetrics in official Luau CLI.

No screenshot or real Roblox GPU/Android interaction is claimed here.
"""
from pathlib import Path
from tempfile import gettempdir

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / "src/06_gui_runtime.lua").read_text(encoding="utf-8")
begin = source.index("local function isReferenceLandscape(view)")
end = source.index("local winWidth, winHeight, _, initialScale = windowMetrics(viewport)", begin)
assert 0 < begin < end
block = source[begin:end]
assert "local marginX = mobile and 14 or 38" in block
assert "local marginY = mobile and 14 or 30" in block
assert "local width = math.min(820" in block

preamble = r'''
local UserInputService = {TouchEnabled=false}
local Vector2 = {new=function(x,y) return {X=x,Y=y} end}
local function uiSafeView(raw) return raw end
local viewport = Vector2.new(1237,683)
'''
checks = r'''
local function check(x,y,touch,expectedWide,expectedSplit)
    UserInputService.TouchEnabled=touch
    local width,height,wide,scale=windowMetrics(Vector2.new(x,y))
    assert(wide==expectedWide, "wide mismatch "..x.."x"..y)
    assert(scale==1, "touch targets must retain native scale")
    assert(width<=x and height<=y, "offscreen frame")
    assert((x-width)/2 >= (touch and 14 or 38) or x<200)
    assert((y-height)/2 >= (touch and 14 or 30) or y<200)
    local available=width-13-13
    assert(available>=160,"content unusable")
    local split=wide and available>=710
    assert(split==expectedSplit,"wrong columns "..x.."x"..y)
    if split then assert((available-12)/2>=349,"half-columns too small") end
    local navWidth=math.clamp(math.floor((width-48-4*6)/5),92,152)
    local navCanvas=navWidth*5+6*4+16
    assert(navCanvas>0 and navWidth>=92)
    return width,height
end

local w,h=check(1237,683,false,true,true)
assert(w==820 and h==545)
check(950,600,false,true,true)
check(900,580,false,true,true)
check(800,600,false,false,false)
check(770,520,false,false,false)
check(490,340,false,false,false)
check(960,540,true,true,true)
check(1280,800,true,true,true)
check(873,393,true,false,false)
check(640,360,true,false,false)
check(390,844,true,false,false)
check(280,500,true,false,false)
print("PASS: actual Nocturne 5.1 windowMetrics 12 viewport cases, margins, split and nav width")
'''
out=Path(gettempdir())/"Army124-UI142.luau"
out.write_text(preamble+"\n"+block+"\n"+checks,encoding="utf-8")
print("wrote:",out)
