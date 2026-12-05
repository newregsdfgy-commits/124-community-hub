"use strict";
const fs=require("node:fs");
const assert=require("node:assert/strict");
const movement=fs.readFileSync("src/08_ui_controls.lua","utf8");
const services=fs.readFileSync("src/02_state_and_services.lua","utf8");
function extract(text,from,to){
 const start=text.indexOf(from),end=text.indexOf(to,start+from.length);
 assert.ok(start>=0&&end>start,"Production block missing: "+from);
 return text.slice(start,end);
}
const scan=extract(movement,"function movement.startNoclip(character)","function movement.retryAutoRotates()");
const instrument=extract(services,"function perfCounters.cpu.instrument(name, fn)","function perfCounters.cpu.summary()");
const code=String.raw`
do
    local alive=true
    local state={noclip=true}
    local CONFIG={MiscNoclipInitBatch=2,MiscNoclipInitSliceMs=1000}
    local queued, frameWaits=nil,0
    local task={
        spawn=function(fn) queued=fn end,
        wait=function() frameWaits=frameWaits+1 end,
    }
    local movement={noclipScanRevision=0,noclipCharacter=nil,noclipAdded=nil}
    local visited={}
    movement.restoreCollision=function()
        movement.noclipScanRevision=movement.noclipScanRevision+1
        movement.noclipCharacter=nil
    end
    movement.recordPart=function(part)
        visited[#visited+1]=part
        return true
    end
    ${scan}
    local function makeCharacter()
        local signal={}
        function signal:Connect(callback)
            self.callback=callback
            return {Disconnect=function() end}
        end
        local function newNode(isPart)
            local n={Parent=true,items={},DescendantAdded=signal}
            function n:IsA(class) return isPart and class=="BasePart" end
            function n:GetChildren() return self.items end
            return n
        end
        local root=newNode(false)
        for i=1,10 do root.items[i]=newNode(true) end
        return root
    end
    local character=makeCharacter()
    movement.startNoclip(character)
    assert(#visited==1, "first slice should not process all 10 parts synchronously")
    assert(type(queued)=="function", "remaining work needs a worker")
    local worker=queued
    worker()
    assert(#visited==10, "remaining parts must eventually be visited")
    assert(frameWaits>=1, "sliced worker must yield between batches")
    local added={Parent=true}
    function added:IsA(class) return class=="BasePart" end
    character.DescendantAdded.callback(added)
    assert(#visited==11, "late parts must be watched immediately")
    local nextCharacter=makeCharacter()
    queued=nil
    movement.startNoclip(nextCharacter)
    local cancelledWorker=queued
    assert(type(cancelledWorker)=="function")
    local before=#visited
    state.noclip=false
    movement.noclipScanRevision=movement.noclipScanRevision+1
    cancelledWorker()
    assert(#visited==before, "old scan must stop after OFF")
    print("PASS: bounded initial traversal, late child events, stale worker cancellation")
end
do
    local state={moduleCpuMonitor=true}
    local perfCounters={cpu={entries={}}}
    function perfCounters.cpu.record(name,ms)
        assert(type(ms)=="number" and ms>=0)
        perfCounters.cpu.entries[name]=(perfCounters.cpu.entries[name] or 0)+1
    end
    ${instrument}
    local okCallback=perfCounters.cpu.instrument("success",function(value) return value+1 end)
    assert(okCallback(4)==5)
    local badCallback=perfCounters.cpu.instrument("failure",function() error("expected-error") end)
    local success,message=pcall(badCallback)
    assert(not success and tostring(message):find("expected-error",1,true))
    assert(perfCounters.cpu.entries.success==1 and perfCounters.cpu.entries.failure==1)
    state.moduleCpuMonitor=false
    okCallback(7)
    assert(perfCounters.cpu.entries.success==1,"disabled profiler must not add samples")
    print("PASS: CPU measurement includes exceptions and preserves error propagation")
end
`;
fs.mkdirSync(".tools",{recursive:true});
fs.writeFileSync(".tools/DoubleAudit162.luau",code,"utf8");
console.log("Generated source-extracted Noclip and CPU audit tests");
