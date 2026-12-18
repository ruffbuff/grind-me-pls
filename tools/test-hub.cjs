const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
(async()=>{
 const br=await chromium.connectOverCDP("http://127.0.0.1:19466"),p=br.contexts()[0].pages()[0];
 assert.equal(await p.evaluate(()=>window.__TAURI__.app.getIdentifier()),"local.poe2helper.qa30");
 await p.waitForFunction(()=>!!CLS_JSON&&HUB.length===19);
 await p.evaluate(()=>{addBuild(blank("Hub clicks"));setTab("tree")});
 for(const i of [0,3,5,8,14,16]){
  const pos=await p.evaluate(i=>{
   const r=treeCanvas.getBoundingClientRect();
   VIEW.tx=r.width/2;VIEW.ty=r.height/2;VIEW.scale=Math.min(r.width,r.height)/4100;
   queueDraw();const p=CORE.projectPoint(VIEW,hubPos(i));
   return [r.left+p.x,r.top+p.y];
  },i);
  await p.mouse.click(...pos);
  assert(await p.evaluate(i=>B().tree.hub?.[HUB[i].id]===0&&!$("#tUndo").disabled,i),"click sector "+i);
  if(i%2)await p.locator("#tUndo").click();else await p.keyboard.press("Control+z");
  assert(await p.evaluate(i=>B().tree.hub?.[HUB[i].id]===undefined&&$("#tUndo").disabled,i),"undo sector "+i);
 }
 await p.evaluate(()=>{toggleHub(8);toggleHub(8);$("#hubMode").click();save()});
 await p.waitForTimeout(1000);await p.reload();await p.waitForFunction(()=>!!TREE&&HUB.length===19);
 assert(await p.evaluate(()=>B().tree.hubManual&&B().tree.hub.venom_draught===1));
 console.log("Six canvas sectors, button and Ctrl+Z, persisted reward and choice passed");
 process.exit();
})().catch(e=>{console.error(e);process.exit(1)});
