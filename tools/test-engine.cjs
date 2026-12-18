// Run from the repository with node tools/test-engine.cjs <engine directory>
const {execFileSync}=require("node:child_process");
const assert=require("node:assert/strict");
const path=require("node:path");
const cwd=path.resolve(process.argv[2]);
const input="<PathOfBuilding2><Build targetVersion=\"0_1\" className=\"Witch\" level=\"70\" characterLevelAutoMode=\"false\" mainSocketGroup=\"1\"/><Tree activeSpec=\"1\"><Spec treeVersion=\"1_0\" classInternalId=\"1\" ascendancyInternalId=\"\" nodes=\"\"/></Tree><Items activeItemSet=\"1\" weaponSet=\"1\"><Item id=\"1\">Rarity: RARE\nStorm Steps\nIron Greaves\nItem Level: 78\nImplicits: 0\n+85 to maximum Life\n+23% to Cold Resistance</Item><ItemSet id=\"1\" weaponSet=\"1\"><Slot name=\"Boots\" itemId=\"1\"/></ItemSet></Items><Skills activeSkillSet=\"1\"><SkillSet id=\"1\"><Skill enabled=\"true\" includeInFullDPS=\"true\"><Gem nameSpec=\"Ice Nova\" enabled=\"true\" level=\"14\" quality=\"0\"/></Skill></SkillSet></Skills></PathOfBuilding2>";
function calculate(xml){
 return JSON.parse(execFileSync(path.join(cwd,"calc.exe"),[],{cwd,input:xml,encoding:"utf8",timeout:45000}));
}
const examples=path.resolve(cwd,"../examples"),fs=require("node:fs");
if(fs.existsSync(path.join(examples,"Ice-Nova-Reviewed.xml"))){
 for(const [name,dps,level] of [["Ice-Nova-Lich-QA",436.5675,15],["Ice-Nova-Reviewed",2840.74425,21]]){
  const r=calculate(fs.readFileSync(path.join(examples,name+".xml"),"utf8"));
  assert.equal(r.CombinedDPS,dps);assert.equal(r.effectiveLevel,level);assert.equal(r.target,"Boss");
  assert.equal(r.items,12);assert.equal(r.applied.length,3);assert.equal(r.unparsed,0);
 }
 console.log("Both Ice Nova exports and effective levels passed");
}
const equipped=calculate(input);
assert.equal(equipped.skill,"Ice Nova");
assert.equal(equipped.items,1);
assert.equal(equipped.Life,1024);
assert.equal(equipped.ColdResist,-27);
assert.ok(Math.abs(equipped.CombinedDPS-42.56)<0.001);
const changed=calculate(input.replace("+23% to Cold Resistance","+17% to Cold Resistance"));
assert.equal(changed.ColdResist,-33);
assert.equal(changed.CombinedDPS,equipped.CombinedDPS);
const paths=Array.from({length:12},(_,i)=>i%2?"44871":"4739");
const batch=calculate("PATHS "+paths.join(";")+"\n"+input);
assert.equal(batch.length,12);
for(const [i,row] of batch.entries()){
 assert.ok(!row.invalid);
 assert.equal(row.EnergyShield,i%2?10:0);
 assert.equal(row.CombinedDPS,i%2?42.56:46.76);
}
const single=calculate(input.replace('nodes=""','nodes="4739"'));
assert.deepEqual(batch[0],single);
const combos=["4739","44871","4739,44871","44871,4739"];
const fast=calculate("ROUTES "+combos.join(";")+"\n"+input);
const exact=calculate("PATHS "+combos.join(";")+"\n"+input);
assert.deepEqual(fast,exact);
assert.deepEqual(fast[2],fast[3]);
assert.equal(fast[2].EnergyShield,10);
assert.equal(fast[2].CombinedDPS,46.76);
const bare=calculate("<!--PHHub:-->"+input);
const selected=calculate("<!--PHHub:winter_wolf=0,gembloom=0,candlemass=0,ngamahu=0-->"+input);
assert.equal(bare.manualHub,true);
assert.equal(selected.Str,bare.Str+5);
// PoB CalcDefence.doActorLifeManaSpirit clamps the final value to 1, not the base.
assert.equal(bare.Spirit,1);
assert.equal(selected.Spirit,30);
assert.equal(selected.ColdResist,bare.ColdResist+10);
assert.equal(selected.Life,bare.Life+30);
const custom=calculate("<!--PHHub:vorana=0,uhtred=0,medved=0-->"+input);
assert.equal(custom.Spirit,10);
assert.equal(custom.FireResist,bare.FireResist+5);
assert(custom.Life>bare.Life);
console.log("PoB batch parity, manual campaign rewards and extra boons passed");
