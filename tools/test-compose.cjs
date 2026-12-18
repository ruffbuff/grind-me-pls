// Only for the isolated desktop QA profile. No real character or stored credential.
const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
(async()=>{
 const br=await chromium.connectOverCDP("http://127.0.0.1:19466"),p=br.contexts()[0].pages()[0];
 assert.equal(await p.evaluate(()=>window.__TAURI__.app.getIdentifier()),"local.poe2helper.qa30");
 const live=process.argv.includes("--live");
 if(!live){
  const bow=await p.evaluate(async params=>{
   const invalid=await runTool("compose_build",{...params,weapon:"Wand"});
   const valid=await runTool("compose_build",params);
   return [invalid.error,valid.stats?.CombinedDPS,valid.gear?.length];
  },{"name":"Lightning Arrow","class_name":"Ranger","ascendancy":"Deadeye","level":70,"points":75,"asc_points":6,"attribute":"dex","weapon":"Bow","links":["Lightning Arrow + Rapid Attacks I","Lightning Rod"],"gem_level":14,"focus":"lightning,projectile,attack speed,evasion","plan":"test"});
  assert.match(bow[0],/Bow/);assert(bow[1]>0&&bow[2]===12);
  console.log("Ranger bow, quiver, invalid weapon and DPS passed",bow[1]);
 }
 const key=live?await new Promise(resolve=>{
  let value="";process.stdin.setRawMode(true);
  process.stdin.on("data",chunk=>{value+=chunk;if(/[\r\n]/.test(value)){process.stdin.pause();resolve(value.trim());value=""}});
  console.log("QA ready");
 }):"mock";
 const result=await p.evaluate(async({key,live,fixture})=>{
  const original=KEY,provider=SET.provider,model=SET.model,claude=providers.claude;
  try{
   KEY=key;SET.provider="claude";SET.model="claude-sonnet-5-5";
   addBuild(blank("QA draft"));openChat(true);$("#newChat").click();
   const before=JSON.stringify(B()),n=S.builds.length;
   if(!live)providers.claude=async()=>{const r=await runTool("compose_build",fixture);return {text:r.error||"ok",usage:{in:0,out:0}}};
   fillDraft("Собери мне с нуля полный билд ведьмы 70 уровня на Ice Nova для боссов. Сам выбери восхождение, вещи, пассивки на 75 очков и 6 восхождения, связки и вспомогательные умения. Камни 14 уровня. Хочу открыть результат в приложении. Без веб-поиска, объясни в 4 предложениях.");
   await send();
   const trace=[...document.querySelectorAll("#log .calcTrace pre")].map(e=>JSON.parse(e.textContent));
   const summary=trace.filter(x=>x.result?.stats&&x.result?.gear).at(-1)?.result;
   const safe=JSON.stringify(B())===before&&S.builds.length===n;
   await chatSaving;await loadChat();
   const button=$("#log .draftCard button");
   if(!button||!safe)return {safe,errors:trace.map(x=>x.result?.error),answer:(thread.messages.at(-1)?.content||$(".thinking")?.textContent||"").replaceAll(key,"[redacted]").replace(/sk-ant-\S+/g,"[redacted]").slice(0,350)};
   button.click();const b=B();
   const r=await invoke("calculate_pob",{xml:withTarget(pobInput(b,1,summary.gem_level).xml,"Boss")});
   return {guideRead:trace.some(x=>x.result?.guide?.key==="ice-nova"),safe,added:S.builds.length===n+1,repeat:r.CombinedDPS,gear:r.items,unparsed:r.unparsed,summary};
  }finally{KEY=original;SET.provider=provider;SET.model=model;providers.claude=claude}
 },{key,live,fixture:{"name":"Ice Nova","class_name":"Witch","ascendancy":"Lich","level":70,"points":75,"asc_points":6,"attribute":"int","weapon":"Wand","links":["Ice Nova + Controlled Destruction + Spell Echo","Frostbolt"],"gem_level":14,"focus":"cold,spell damage,energy shield,cast speed","plan":"test"}});
 console.log(result);assert(result.added&&result.safe&&result.gear>=11&&!result.unparsed);
 assert.equal(result.repeat,result.summary.stats.CombinedDPS);
 const comparisons=result.summary.review.compared;console.table(comparisons);assert(comparisons.length>=2&&comparisons.filter(x=>x.selected).length===1);assert(result.repeat>=comparisons[0].dps);if(live)assert(result.guideRead);assert(result.repeat>0);
 assert(result.summary.links.includes("\n"));assert.equal(result.summary.points,75);assert.equal(result.summary.asc_points,6);
 process.exit();
})().catch(e=>{console.error(e.name);process.exit(1)});
