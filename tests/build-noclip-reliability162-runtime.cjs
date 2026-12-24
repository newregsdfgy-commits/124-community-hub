"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync("src/08_ui_controls.lua","utf8");
function extract(start,end) {
 const a=src.indexOf(start),b=src.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a);return src.slice(a,b);
}
const prelude=`
local movement = {collisionOriginals={},noclipScanRevision=0,noclipAdded=nil,noclipCharacter=nil}
local function part(v)
  local object={CanCollide=v,Parent={}}
  function object:IsA(class) return class=="BasePart" end
  return object
end
movement.readCollision=function(obj) return obj.CanCollide end
movement.disableCollision=function(obj) obj.CanCollide=false end
`;
const cases=`
local a=part(false)
assert(movement.recordPart(a)==true)
assert(a.CanCollide==false)
assert(movement.collisionOriginals[a]==false)
a.CanCollide=true -- game-side change
assert(movement.recordPart(a)==true)
assert(a.CanCollide==false)
assert(movement.collisionOriginals[a]==true)
assert(movement.restoreCollision()==true)
assert(a.CanCollide==true)
local b=part(true)
assert(movement.recordPart(b)==true and b.CanCollide==false)
assert(movement.restoreCollision()==true and b.CanCollide==true)
local c=part(false)
assert(movement.recordPart(c)==true)
assert(movement.restoreCollision()==true and c.CanCollide==false)
print("PASS: Noclip production Luau collision restoration")
`;
fs.mkdirSync(".tools",{recursive:true});
fs.writeFileSync(".tools/NoclipReliability162.luau",
 prelude+extract("function movement.restoreCollision()","function movement.pending()")+"\n"+
 extract("function movement.recordPart(obj)","function movement.startNoclip(character)")+"\n"+cases);
console.log("PASS: extracted real production Noclip logic");
