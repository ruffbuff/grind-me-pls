// Isolated WebView2 fixture. Never use a real profile or store the test key.
const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
(async()=>{
 const br=await chromium.connectOverCDP("http://127.0.0.1:19466"),p=br.contexts()[0].pages()[0];
 assert.equal(await p.evaluate(()=>window.__TAURI__.app.getIdentifier()),"local.poe2helper.qa30");
 const xml='<PathOfBuilding2><Build className="Witch" level="70"/><Tree><Spec classId="0" nodes=""/></Tree><Items activeItemSet="1"><Item id="1">Rarity: NORMAL\nIron Greaves\nItem Level: 60\nImplicits: 0\n+89 to maximum Life</Item><Item id="2">Rarity: NORMAL\nDriftwood Wand</Item><ItemSet id="1" weaponSet="2"><Slot name="Boots" itemId="1"/><Slot name="Weapon 1 Swap" itemId="2"/></ItemSet><ItemSet id="2"><Slot name="Boots" itemId="1"/></ItemSet></Items></PathOfBuilding2>';
 await p.evaluate(()=>{openChat(false);setView("build");setTab("overview");$("#realImport").click()});
 await p.setInputFiles("#xmlFile",{name:"qa.xml",mimeType:"text/xml",buffer:Buffer.from(xml)});
 await p.waitForFunction(()=>!$("#impDlg").open&&B().importReport?.sets?.length===2);
 await p.evaluate(()=>setTab("slots"));
 assert.equal(await p.locator("#slots .pslot.filled").count(),2);
 await p.evaluate(()=>{setTab("overview");const s=$("#diagnosis select");s.selectedIndex=1;s.onchange();$("#diagnosis > button:last-child").click()});
 await p.waitForFunction(()=>B().importReport?.setId==="2");
 assert.equal(await p.evaluate(()=>Object.keys(B().items).length),1);
 await p.evaluate(()=>{$(".slotGaps button").click()});
 assert(await p.evaluate(()=>$("#pickDlg").open&&document.activeElement===$("#paste")));
 await p.evaluate(()=>{$("#pickDlg").close();setTab("overview")});
 await p.evaluate(async()=>{
  B().name="QA image";$("#gameFacts").value="На мне ботинки. Смотрю на характеристики в городе.";
  $("#gameFacts").dispatchEvent(new Event("input"));$("#reviewBuild").click();
  const c=document.createElement("canvas");c.width=650;c.height=200;
  const g=c.getContext("2d");g.fillStyle="#101821";g.fillRect(0,0,c.width,c.height);
  g.fillStyle="#fff";g.font="32px Arial";g.fillText("Maximum Life   1547",30,70);g.fillText("Cold Resistance   37%",30,142);
  await addScreens([await new Promise(r=>c.toBlob(r))]);
 });
 assert(await p.evaluate(()=>$("#attachBuild").checked&&attachments.length===1&&draft.value.includes("билд")&&buildContext(B()).player_observations.includes("ботинки")));
 console.log("XML, equipped items, alternate set copy, player facts and image ready");
 if(!process.argv.includes("--live"))process.exit();
 const key=await new Promise(resolve=>{
  let value="";process.stdin.setRawMode(true);
  process.stdin.on("data",chunk=>{value+=chunk;if(/[\r\n]/.test(value)){process.stdin.pause();resolve(value.trim());value=""}});
  console.log("QA ready");
 });
 const result=await p.evaluate(async key=>{
  if(B().name!=="QA image")throw Error("wrong fixture");
  const original=KEY,provider=SET.provider,model=SET.model;
  try{
   KEY=key;SET.provider="claude";SET.model="claude-sonnet-5-5";
   fillDraft("Сверь снимок и мой билд. Назови оба числа на снимке, что надето по импорту и где я смотрю характеристики. Уточни, чего не хватает для DPS. Без веб-поиска, до 4 предложений.");
   await send();
   return (thread.messages.at(-1)?.content||$(".thinking")?.textContent||"").replaceAll(key,"[redacted]").replace(/sk-ant-\S+/g,"[redacted]");
  }finally{KEY=original;SET.provider=provider;SET.model=model}
 },key);
 console.log(result.slice(0,700));assert(result.replace(/\s/g,"").includes("1547")&&result.includes("37"));process.exit();
})().catch(e=>{console.error(e.name,e.stack.split("\n").find(x=>x.includes("test-profile.cjs")));process.exit(1)});
