// Only use the QA Tauri window. Synthetic Witch, no account data.
const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
(async()=>{
 const br=await chromium.connectOverCDP("http://127.0.0.1:19466"),page=br.contexts()[0].pages()[0];
 assert.equal(await page.evaluate(()=>window.__TAURI__.app.getIdentifier()),"local.poe2helper.qa30");
 await page.waitForFunction(()=>!!CLS_JSON&&!!TREE&&typeof routeRank==="function",null,{timeout:60000});
 await page.evaluate(async()=>{
  const b=blank("QA Witch");b.level=70;b.gems="Ice Nova";b.tree.cls=CLS_JSON.find(x=>x.name==="Witch").id;
  addBuild(b);await loadItemData();setTab("tree");setView("tools");selectTool("pob");$("#labOpen").click();
  $("#labWidth").value="1";$("#labLevel").value="14";$("#labType").value="tree";$("#labBudget").value="6";$("#labScope").value="24";
  resetLab();$("#labRun").click();
 });
 async function result(){
  await page.waitForFunction(()=>!$("#labRun").disabled,null,{timeout:300000});
  const data=await page.evaluate(()=>[currentRoutes(),$("#labStatus").textContent]);
  console.log(data[1],data[0].metric,data[0].selected?.gain);
  assert(data[0].selected);return data[0];
 }
 const partial=await result();assert.equal(partial.checked,24);assert(partial.available>24);
 await page.evaluate(()=>{$("#labScope").value="0";$("#labRun").click()});
 const all=await result();assert.equal(all.checked,partial.available);assert(all.selected.gain>=partial.selected.gain);
 await page.evaluate(()=>{$("#labMetric").value="EnergyShield";$("#guardDps").checked=true;$("#labRun").click()});
 const defense=await result();assert(defense.selected.stats.CombinedDPS>=defense.before.CombinedDPS);
 assert(defense.selected.stats.EnergyShield>defense.before.EnergyShield);
 assert(await page.evaluate(()=>{
  $("#routePick").selectedIndex=1;$("#routePick").dispatchEvent(new Event('change'));
  const r=currentRoutes(),b=B();b.level++;const stale=!!currentRoutes().error;b.level--;
  return stale&&r.selected.nodes.at(-1).id===$("#routePick").selectedOptions[0].text.match(/№ (\d+)/)[1];
 }));
 await page.evaluate(()=>{$("#labMetric").value="CombinedDPS";$("#guardDps").checked=false;$("#labOrder").value="point";$("#labRun").click()});
 const efficient=await result();assert(efficient.selected.perPoint>=all.selected.perPoint);
 console.log("Coverage, defense, alternate, stale data and efficiency passed");
 process.exit();
})().catch(e=>{console.error(e);process.exit(1)});
