"use strict";
const fs=require("node:fs");
const assert=require("node:assert/strict");
const move=fs.readFileSync("src/08_ui_controls.lua","utf8");
const booster=fs.readFileSync("src/04_lighting_and_booster.lua","utf8");
function extract(source,a,b,offset=0){
  const first=source.indexOf(a,offset),last=source.indexOf(b,first+a.length);
  assert.ok(first>=0&&last>first,"Missing production fragment: "+a);
  return source.slice(first,last);
}
const access=extract(move,"function movement.readCollision(obj)","function movement.startNoclip(character)");
const stepFrom=move.indexOf("function movement.step()");
const collisionLoop=extract(move,"            for part in pairs(movement.collisionOriginals) do",
  "        end\n    elseif movement.noclipCharacter then",stepFrom);
const restoration=extract(booster,"boosterPro.protectedRestoreQueue = {}",
  "local function setBooster(enabled");
const code=String.raw`
do
    local movement={collisionOriginals=setmetatable({}, {__mode="k"})}
    ${access}
    local parts={}
    local writes=0
    local function newPart()
        local value=true
        local obj={Parent={}}
        function obj:IsA(class) return class=="BasePart" end
        setmetatable(obj,{
            __index=function(_,key) if key=="CanCollide" then return value end end,
            __newindex=function(self,key,newValue)
                if key=="CanCollide" then
                    writes=writes+1
                    value=newValue
                else
                    rawset(self,key,newValue)
                end
            end
        })
        return obj
    end
    for i=1,128 do
        parts[i]=newPart()
        assert(movement.recordPart(parts[i]))
        assert(parts[i].CanCollide==false)
    end
    assert(writes==128)
    local began=os.clock()
    for cycle=1,120 do
        ${collisionLoop}
    end
    local sampleMs=(os.clock()-began)*1000
    assert(writes==128,"steady-state pass must not rewrite unchanged collisions")
    for _,obj in ipairs(parts) do
        assert(movement.collisionOriginals[obj]==true)
    end
    print(string.format("PASS: extracted Noclip 128 parts x 120 passes; %.2f ms synthetic Luau CPU (not Roblox FPS)",sampleMs))
end
do
    local alive=true
    local marker={}
    local savedGraphics={[marker]={keep=true}}
    local pending=nil
    local starts,waits=0,0
    local visited={}
    local boosterPro={workers={avatar=0}}
    boosterPro.restoreObject=function() error("Unexpected snapshot rollback") end
    local task={
        spawn=function(fn) starts=starts+1; pending=fn end,
        wait=function() waits=waits+1 end,
    }
    local CONFIG={BoosterLowFpsSliceMs=1000000}
    ${restoration}
    local late=nil
    local function newNode(id)
        local node={Parent={},id=id}
        function node:GetChildren()
            visited[#visited+1]=self.id
            if self.id==1 and late then
                boosterPro.restoreProtectedTree(late)
                late=nil
            end
            return {}
        end
        return node
    end
    local roots={}
    for i=1,320 do roots[i]=newNode(i) end
    late=newNode(321)
    for i=1,320 do boosterPro.restoreProtectedTree(roots[i]) end
    boosterPro.restoreProtectedTree(roots[1])
    assert(starts==1 and boosterPro.protectedRestoreTail==320)
    assert(type(pending)=="function")
    pending()
    assert(#visited==321,"FIFO lost an avatar while re-basing its cursor")
    for i=1,321 do
        assert(visited[i]==i,"FIFO order changed at "..tostring(i))
    end
    assert(waits>=20,"many small models must yield between bounded outer slices")
    assert(boosterPro.protectedRestoreHead==1 and boosterPro.protectedRestoreTail==0)
    assert(next(boosterPro.protectedRestoreQueue)==nil)
    assert(not boosterPro.protectedRestoreRunning and boosterPro.workers.avatar==0)
    boosterPro.restoreProtectedTree(roots[1])
    local nextWorker=pending
    alive=false
    nextWorker()
    assert(not boosterPro.protectedRestoreRunning)
    assert(next(boosterPro.protectedRestoreQueue)==nil)
    print("PASS: 320+1 avatar FIFO ordering, enqueue during drain, bounded outer yields, cleanup on abort")
end
`;
fs.mkdirSync(".tools",{recursive:true});
fs.writeFileSync(".tools/PerfAudit162.luau",code,"utf8");
console.log("Generated production Noclip workload + Booster FIFO fault/streaming Luau harness");
