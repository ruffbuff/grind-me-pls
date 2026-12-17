arg={}
package.path="./?.lua;./lua/?.lua;./lua/?/init.lua"
package.cpath="./?.dll"
local input=io.read("*a")
local out=print
print=function() end
dofile("HeadlessWrapper.lua")
assert(build and loadBuildFromXML,"PoB startup failed")
local function load(xml)
loadBuildFromXML(xml,"PoE2 Helper")
runCallback("OnFrame")
assert(not __mainObject__.promptMsg,__mainObject__.promptMsg or "Invalid build")
end
local function snapshot(o)
local result={level=build.characterLevel,skill=build.calcsTab.mainEnv.player.mainSkill.activeEffect.grantedEffect.name}
for key in ("Life Mana EnergyShield Armour Evasion Strength Str Dex Int Spirit FireResist ColdResist LightningResist ChaosResist FireResistTotal ColdResistTotal LightningResistTotal ChaosResistTotal BlockChance SpellBlockChance TotalEHP PhysicalMaximumHitTaken AverageDamage Speed CritChance TotalDPS CombinedDPS FullDPS LifeRegen ManaRegen MovementSpeedMod"):gmatch("%S+") do
 local v=o[key]
 if type(v)=="number" and math.abs(v)<1e15 then result[key]=v end
end
result.items=0
for _,slot in pairs(build.itemsTab.slots) do if (slot.selItemId or 0)>0 then result.items=result.items+1 end end
result.target=build.configTab.input.enemyIsBoss
result.unparsed=0
for _,slot in pairs(build.itemsTab.slots) do
 local item=build.itemsTab.items[slot.selItemId or 0]
 for _,line in ipairs(item and item.explicitModLines or {}) do
  if line.extra then result.unparsed=result.unparsed+1 end
 end
end
assert(result.Life,"No output")
return result
end
local function calculate(xml)
 load(xml)
 return snapshot(assert(build.calcsTab.mainOutput))
end
local json=require("dkjson")
-- Same node override interface used in the PoB power report. Each call receives the complete set.
local routes,base=input:match("^ROUTES ([%d,;]+)\r?\n(.*)$")
if routes then
 load(base)
 local calc=build.calcsTab:GetMiscCalculator()
 local batch={}
 for path in routes:gmatch("[^;]+") do
  assert(#batch<96 and #path<=100,"Invalid route batch")
  local add,valid={},true
  for id in path:gmatch("%d+") do
   local node=build.spec.nodes[tonumber(id)]
   if not node or node.alloc then valid=false else add[node]=true end
  end
  if valid then
   batch[#batch+1]=snapshot(calc({addNodes=add},true))
  else
   batch[#batch+1]={invalid=true}
  end
 end
 out(json.encode(batch))
 return
end
local header,xml=input:match("^PATHS ([%d,;]+)\r?\n(.*)$")
if not header then out(json.encode(calculate(input))) return end
local batch={}
for path in header:gmatch("[^;]+") do
 assert(#batch<16 and #path<=100,"Invalid path batch")
 local candidate,count=xml:gsub('(<Spec [^>]- nodes=")([%d,]*)"',function(prefix,nodes)
  return prefix..nodes..(nodes=="" and "" or ",")..path..'"'
 end,1)
 assert(count==1,"Missing skill spec")
 local r=calculate(candidate)
 for id in path:gmatch("%d+") do
  if not build.spec.allocNodes[tonumber(id)] then r.invalid=true end
 end
 batch[#batch+1]=r
end
out(json.encode(batch))
