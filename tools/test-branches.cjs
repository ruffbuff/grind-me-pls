// Requires the isolated QA build and matching engine.
const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
(async()=>{
 const br=await chromium.connectOverCDP("http://127.0.0.1:19466"),p=br.contexts()[0].pages()[0];
 assert.equal(await p.evaluate(()=>window.__TAURI__.app.getIdentifier()),"local.poe2helper.qa30");
 await p.waitForFunction(()=>!!CLS_JSON&&!!TREE&&typeof routePlan==="function",null,{timeout:60000});
 await p.evaluate(async()=>{
  const b=blank("QA Witch");b.level=70;b.gems="Ice Nova";b.tree.cls=CLS_JSON.find(x=>x.name==="Witch").id;
  addBuild(b);await loadItemData();setTab("tree");setView("tools");selectTool("pob");$("#labOpen").click();
  $("#labLevel").value="14";$("#labType").value="tree";$("#labBudget").value="5";$("#labWidth").value="3";
  $("#labAttr").value="";$("#minShield").value=10;resetLab();$("#labRun").click();
 });
 async function selectFork(){
  await p.waitForFunction(()=>!$("#labRun").disabled,null,{timeout:240000});
  const result=await p.evaluate(()=>{
   const pick=$("#routePick");
   if($("#labActions").hidden)throw Error($("#labStatus").textContent);
   for(let i=0;i<pick.options.length;i++){
    pick.selectedIndex=i;pick.onchange();
    const d=currentRoutes();
    if(routeKey(d.selected.nodes.map(n=>n.id))==="1755,4739,18845,22419,44871")
     return {r:d.selected,checked:d.checked,multi:d.multiBranchChecked,cheaper:d.cheaper};
   }
   throw Error("missing shared path");
  });
  assert.equal(result.r.points,5);assert.equal(result.r.branches.length,3);assert.deepEqual(result.r.sharedNodes,["4739"]);
  assert.equal(result.r.stats.EnergyShield,10);assert.equal(result.r.stats.CombinedDPS,76.048);
  console.log("Checked",result.checked,"including",result.multi,"multi-branch sets");
  return result;
 }
 const first=await selectFork();assert.equal(first.cheaper.points,4);
 if(process.argv.includes("--png")){
  await p.evaluate(()=>$("#labPNG").click());
  await p.waitForFunction(()=>$("#labStatus").textContent.startsWith("Сохранено"));
  console.log(await p.evaluate(()=>$("#labStatus").textContent));
 }
 const cheap=await p.evaluate(()=>{$("#cheaper").click();return currentRoutes().selected});
 assert.equal(cheap.points,4);assert(cheap.stats.CombinedDPS>=first.r.stats.CombinedDPS);
 await p.evaluate(()=>{$("#labAttr").value="str";$("#labRun").click()});
 const second=await selectFork();assert.equal(second.r.stats.Str,12);
 const check=await p.evaluate(async()=>{
  $("#labApply").click();
  const b=B(),xml=pobInput(b,1,14).xml.replace("</PathOfBuilding2>",'<Config activeConfigSet="1"><ConfigSet id="1"><Input name="enemyIsBoss" string="Boss"/></ConfigSet></Config></PathOfBuilding2>');
  const actual=await invoke("calculate_pob",{xml});
  const strength=b.tree.attr["22419"];undoTree();
  return {strength,actual:routeStats(actual),reverted:!allocSet.has("22419")&&!B().tree.attr["22419"]};
 });
 assert.equal(check.strength,"str");assert(check.reverted);assert.deepEqual(check.actual,second.r.stats);
 console.log("Shared branches, cheaper route, Strength, full PoB parity, undo passed");process.exit();
})().catch(e=>{console.error(e);process.exit(1)});
