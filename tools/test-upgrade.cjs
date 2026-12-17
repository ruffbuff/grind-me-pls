// Run against an isolated QA profile with the 0.6.0 engine.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const br=await chromium.connectOverCDP("http://127.0.0.1:19466"),p=br.contexts()[0].pages()[0];
 assert.equal(await p.evaluate(()=>window.__TAURI__.app.getIdentifier()),"local.poe2helper.qa30");
 await p.waitForFunction(()=>!!CLS_JSON&&!!TREE&&typeof lab!=="undefined");
 await p.evaluate(async prices=>{
  if(lab.open)lab.close();
  const b=blank("QA Witch");b.level=70;b.gems="Ice Nova";b.tree.cls=CLS_JSON.find(x=>x.name==="Witch").id;addBuild(b);await loadItemData();setTab("tree");setView("tools");selectTool("pob");$("#labOpen").click();$("#labType").value="gear";resetLab();$("#labSlot").value="Boots";$("#labLevel").value="14";$("#labItem").value="Rarity: Rare\nIron Step\nIron Greaves\n--------\nItem Level: 80\n--------\n+85 to maximum Life\n+23% to Cold Resistance";
  $("#labPrice").checked=prices;
  $("#labRun").click();
 },process.argv.includes("--prices"));
 async function result(){
  await p.waitForFunction(()=>!$("#labRun").disabled,null,{timeout:210000});
  const state=await p.evaluate(()=>[$("#labStatus").textContent,$("#labActions").hidden,$("#labExplain").textContent]);
  console.log(state);assert.equal(state[1],false);
 }
 await result();
 if(process.argv.includes("--png")){
  await p.evaluate(()=>$("#labPNG").click());
  await p.waitForFunction(()=>$("#labStatus").textContent.startsWith("Сохранено"));
  console.log(await p.evaluate(()=>$("#labStatus").textContent));
 }
 const report=await p.evaluate(()=>{$("#labAsk").click();return $("#q").value});
 assert.match(report,/Холод % -50 → -27/);assert.match(report,/59,58 → 59,58/);
 console.log(report);
 await p.evaluate(()=>{
  $("#agent").classList.remove("on");$("#q").value="";$("#labOpen").click();
  $("#labType").value="tree";resetLab();$("#labRun").click();
 });
 await result();
 assert.deepEqual(await p.evaluate(()=>{
  $("#labApply").click();const allocated=allocSet.has("4739");undoTree();return [allocated,allocSet.has("4739")];
 }),[true,false]);
 console.log("Upgrade, agent draft, route and undo passed");
 process.exit();
})().catch(e=>{console.error(e);process.exit(1)});
