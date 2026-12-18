arg={}
package.path="./?.lua;./lua/?.lua;./lua/?/init.lua"
package.cpath="./?.dll"
local input=io.read("*a")
local out=print
print=function() end
dofile("HeadlessWrapper.lua")
assert(build and loadBuildFromXML,"PoB startup failed")
-- Use PoB's own reward options, including multiline options. Only opt in for Helper projections.
local rewards={
 ["Beira"]="winter_wolf",["King In The Mists"]="gembloom",Candlemass="candlemass",
 Medallion="clan_relics",["Sisters of Garukhan Shrine"]="garukhan_sisters",
 Ignagduk="gemrot",["Venom Draught"]="venom_draught",Blackjaw="flame_core",
 ["Silent Hall"]="hinekora",["Tribal Medicine"]="karui_lesson",
 ["Tawhoa's Test"]="tawhoa",["Tasalio's Test"]="tasalio",["Ngamahu's Test"]="ngamahu",
 ["Goddess of Justice"]="goddess_justice",["Molten Shrine"]="mysterious_vial",Lythara="gemcrust"
}
local manual
local function applyHub(header)
 local tab=build.configTab
 local picks={}
 for id,n in header:gmatch("([a-z_]+)=(%d+)") do picks[id]=tonumber(n)+1 end
 for _,quest in ipairs(data.questRewards) do
  if quest.useConfig~=false then
   local key="quest"..quest.Description..quest.Area..quest.Info
   local id=rewards[quest.Info]
   if quest.Stat then tab.input[key]=picks[id]==1
   elseif quest.Options then tab.input[key]=quest.Options[picks[id]] or "None" end
   if id then picks[id]=nil end
  end
 end
 local extra={vorana="+5% to all Elemental Resistances",uhtred="+10 to Spirit",medved="5% increased maximum Life\n5% increased maximum Mana"}
 local blocks=tab.configSets[tab.activeConfigSetId].customModsList
 for id,n in pairs(picks) do
  assert(extra[id] and n==1,"Unknown centre reward")
  table.insert(blocks,{title=id,text=extra[id],enabled=true})
 end
 tab:BuildModList()
 build.buildFlag=true
 runCallback("OnFrame")
end
local function load(xml)
 manual=xml:match("^<!%-%-PHHub:([a-z_0-9=,]*)%-%->")
 if manual then xml=xml:gsub("^<!%-%-PHHub:[a-z_0-9=,]*%-%->","") end
loadBuildFromXML(xml,"PoE2 Helper")
runCallback("OnFrame")
if manual then applyHub(manual) end
assert(not __mainObject__.promptMsg,__mainObject__.promptMsg or "Invalid build")
end
local function snapshot(o)
local result={level=build.characterLevel,skill=build.calcsTab.mainEnv.player.mainSkill.activeEffect.grantedEffect.name}
for key in ("Life Mana EnergyShield Armour Evasion Strength Str Dex Int Spirit FireResist ColdResist LightningResist ChaosResist FireResistTotal ColdResistTotal LightningResistTotal ChaosResistTotal BlockChance SpellBlockChance TotalEHP PhysicalMaximumHitTaken AverageDamage Speed Repeats ManaCost ManaCostPerSecond CritChance TotalDPS CombinedDPS FullDPS LifeRegen ManaRegen MovementSpeedMod"):gmatch("%S+") do
 local v=o[key]
 if type(v)=="number" and math.abs(v)<1e15 then result[key]=v end
end
local skill=build.calcsTab.mainEnv.player.mainSkill
result.effectiveLevel=skill.activeEffect.level
result.applied={}
for _,effect in ipairs(skill.effectList or {}) do
 if effect.grantedEffect.support then table.insert(result.applied,effect.grantedEffect.name) end
end
result.items=0
for _,slot in pairs(build.itemsTab.slots) do if (slot.selItemId or 0)>0 then result.items=result.items+1 end end
result.manualHub=manual~=nil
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
-- Independent whole builds, including gems and gear. Do not mix with path overrides.
if input:sub(1,7)=="DRAFTS " then
 local results,pos={},8
 while pos<=#input do
  local first,last,len=input:find("(%d+):",pos)
  assert(first==pos and #results<6 and #len<=7,"Invalid draft header")
  len=tonumber(len)
  assert(len>0 and last+len<=#input,"Invalid draft length")
  local xml=input:sub(last+1,last+len)
  assert(xml:find("<PathOfBuilding2",1,true),"Invalid draft")
  results[#results+1]=calculate(xml)
  pos=last+len+1
 end
 out(json.encode(results))
 return
end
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
