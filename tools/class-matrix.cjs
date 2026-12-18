// Paid generation is opt-in. Synthetic requests only, exact Haiku ID, no fallback.
const {chromium}=require("playwright-core"),fs=require("fs"),http=require("http"),path=require("path"),cp=require("child_process"),{models,readKey}=require("./qa-model.cjs");
const dir=path.resolve(process.env.TEMP,"poe-helper-qa","matrix14"),model="claude-haiku-5-5";
fs.mkdirSync(dir,{recursive:true});
const engine=path.join(dir,"engine");
function makeRunner(){
 const src=fs.readFileSync("tools/pob-engine/calculate.lua","utf8");
 const prefix=src.slice(0,src.indexOf("-- Independent whole builds")).replace('local input=io.read("*a")','');
 if(!fs.existsSync(path.join(engine,"calc.exe")))throw Error("Copy debug engine to TEMP/poe-helper-qa/matrix14/engine before replay");
 fs.writeFileSync(path.join(engine,"calculate.lua"),prefix+`
for request in io.lines() do
 local ok,r=pcall(function()
  local data=json.decode(request)
  local results={}
  for i,xml in ipairs(data) do results[i]=calculate(xml) end
  return json.encode(results)
 end)
 io.write(ok and r or json.encode({error=tostring(r)}),"\\n")
 io.flush()
 collectgarbage("collect")
end
`);
 const child=cp.spawn(path.join(engine,"calc.exe"),[],{cwd:engine,windowsHide:true,stdio:["pipe","pipe","inherit"]});
 const lines=require("node:readline").createInterface({input:child.stdout})[Symbol.asyncIterator]();
 return {close:()=>child.stdin.end(),async calculate(xml){
  const batch=xml.startsWith("DRAFTS "),list=[];
  if(batch){let b=Buffer.from(xml.slice(7));while(b.length){const i=b.indexOf(58),n=Number(b.subarray(0,i));if(i<1||!n)throw Error("bad frame");list.push(b.subarray(i+1,i+1+n).toString());b=b.subarray(i+1+n)}}
  else list.push(xml);
  child.stdin.write(JSON.stringify(list)+"\n");
  const reply=await lines.next();if(reply.done)throw Error("engine stopped");
  const data=JSON.parse(reply.value);if(data.error)throw Error(data.error);
  return batch?data:data[0];
 }};
}
const specs={
 cold:["Wand","int","Ice Nova","Frostbolt","Cold Mastery","Controlled Destruction","Rapid Casting II"],
 spark:["Wand","int","Spark","Orb of Storms","Lightning Mastery","Rapid Casting II","Controlled Destruction"],
 fire:["Wand","int","Fireball","Flame Wall","Controlled Destruction","Rapid Casting II","Elemental Focus"],
 arrow:["Bow","dex","Lightning Arrow","Lightning Rod","Rapid Attacks I","Lightning Mastery","Elemental Armament II"],
 spear:["Spear","dex","Lightning Spear","Spear Throw","Rapid Attacks I","Lightning Mastery","Elemental Armament II"],
 mace:["Two Hand Mace","str","Rolling Slam","Boneshatter","Rapid Attacks I","Heavy Swing","Brutality I"],
 quake:["One Hand Mace","str","Earthquake","Rolling Slam","Rapid Attacks I","Heavy Swing","Brutality I"],
 staff:["Quarterstaff","dex","Ice Strike","Glacial Cascade","Rapid Attacks I","Cold Mastery","Elemental Armament II"],
 bolt:["Crossbow","dex","Permafrost Bolts","Flash Grenade","Rapid Attacks I","Cold Mastery","Elemental Armament II"],
 flurry:["Quarterstaff","dex","Tempest Flurry","Storm Wave","Rapid Attacks I","Lightning Mastery","Elemental Armament II"]
};
const cases={Witch:["cold","fire"],Ranger:["arrow","spear"],Duelist:["mace","spear"],Shadow:["spark","arrow"],Warrior:["quake","mace"],Sorceress:["spark","cold"],Huntress:["spear","arrow"],Mercenary:["bolt","arrow"],Monk:["staff","flurry"],Druid:["quake","fire"]};
const read=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f,"utf8")):{};
const responses=path.join(dir,"inputs.json"),answers=read(responses);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function ask(key,job,tool){
 const {id,base,options}=job;
 const [weapon,attr,main,extra,...support]=options;
 const prompt="PoE2 1.0. Собери "+JSON.stringify(base)+". Строго используй эти параметры. Оружие "+weapon+", attribute "+attr+". Основной "+main+" с двумя разными поддержками на выбор из "+support.join(", ")+". Вторая строка "+extra+" без поддержек. Выбери приоритеты статов и дай одно предложение по игре с учётом класса и цели.";
 for(let tries=0;tries<4;tries++){
  const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"x-api-key":key,"anthropic-version":"2023-06-01","content-type":"application/json"},body:JSON.stringify({model,max_tokens:600,messages:[{role:"user",content:prompt}],tools:[tool],tool_choice:{type:"tool",name:tool.name}}),signal:AbortSignal.timeout(90000)});
  if(res.status===429||res.status===529){await wait(Math.max(5,Number(res.headers.get("retry-after"))||15)*1000);continue}
  if(!res.ok)throw Error("HTTP "+res.status);
  const d=await res.json(),input=d.content.find(x=>x.type==="tool_use")?.input;
  if(!input)throw Error("No tool input");
  answers[id]={input,model:d.model,usage:d.usage};fs.writeFileSync(responses,JSON.stringify(answers));
  console.log(Object.keys(answers).length,id);return;
 }
 throw Error("Rate limit");
}
(async()=>{
 const srv=http.createServer((req,res)=>{
 let file=path.resolve("frontend","."+new URL(req.url,"http://localhost").pathname);
 if(file===path.resolve("frontend"))file=path.join(file,"index.html");
 if(!file.startsWith(path.resolve("frontend")+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 res.setHeader("content-type",({js:"text/javascript",css:"text/css",html:"text/html",json:"application/json",png:"image/png"})[file.split(".").pop()]||"application/octet-stream");
 if(file.endsWith("core.js")&&file===path.resolve("frontend/js/core.js"))res.end(fs.readFileSync(file,"utf8").replace("core.invoke:null;","core.invoke:window.qaCalc;"));
 else fs.createReadStream(file).pipe(res);
 });
 await new Promise(r=>srv.listen(0,"127.0.0.1",r));
 const br=await chromium.launch({channel:"chrome",headless:true}),p=await br.newPage();
 let runner;
 await p.exposeFunction("qaCalc",async(cmd,{xml})=>{
  if(cmd!=="calculate_pob"||!xml.includes("<PathOfBuilding2")||xml.length>8000000)throw Error("bad request");
  runner??=makeRunner();return runner.calculate(xml);
 });
 await p.route("https://**/*",r=>r.abort());await p.goto("http://127.0.0.1:"+srv.address().port);
 await p.waitForFunction(()=>typeof TREE!=="undefined"&&TREE?.classes?.length&&typeof TOOLS!=="undefined"&&typeof ADJ!=="undefined"&&ADJ?.size);
 const {classes,tool}=await p.evaluate(async()=>{
  await Promise.all([loadItemData(),loadGemData()]);
  const t=TOOLS.find(x=>x.name==="compose_build");
  return {classes:TREE.classes.map(c=>[c.name,["",...c.ascs.map(x=>x.name)]]),tool:{name:t.name,description:t.description,input_schema:{type:"object",properties:t.params,required:t.required}}};
 });
 const jobs=[];
 for(const [cls,ascs] of classes)for(const asc of ascs)for(const [i,spec] of cases[cls].entries()){
  const mode=i?"mapping":"boss",id=cls+"/"+(asc||"base")+"/"+mode;
  jobs.push({id,base:{class_name:cls,ascendancy:asc,mode,gear_budget:"basic",points:i?58:75,level:i?55:70,gem_level:i?11:14,asc_points:asc?(i?4:6):0},options:specs[spec]});
 }
 console.log("cases",jobs.length);
 if(process.argv.includes("--live")){
  const key=await readKey();if(!(await models(key)).includes(model))throw Error("Haiku unavailable");
  const pending=jobs.filter(j=>!answers[j.id]);
  if(pending.length>72)throw Error("Test budget exceeded");
  const worker=async()=>{while(pending.length)await ask(key,pending.shift(),tool)};
  await Promise.all([worker(),worker()]);
 }
 if(process.argv.includes("--generate-only")){await br.close();srv.close();return}
 const results=path.join(dir,"runs.json"),runs=process.argv.includes("--resume")?read(results):{};
 for(const j of jobs){
  if(!answers[j.id]||runs[j.id]?.ok)continue;
  const r=await p.evaluate(async({job,a,pre})=>{
   try{
    const mismatch=Object.keys(job.base).filter(k=>a[k]!==job.base[k]);
    if(mismatch.length||a.weapon!==job.options[0]||a.links[0].split("+")[0].trim()!==job.options[2])throw Error("input mismatch "+mismatch.join(","));
    if(pre){
     const c=TREE.classes.find(x=>x.name===a.class_name),b=blank("QA");b.level=a.level;b.tree.cls=c.id;b.tree.asc=a.ascendancy;
     validatedDraftLinks(a);draftPath(b.tree,["damage"],a.attribute,a.points,a.asc_points);draftGear(b,a.weapon,a.attribute,["damage"]);
     return {ok:true};
    }
    const {summary:s}=await composeDraft(a);
    if(!(s.stats.CombinedDPS>0)||s.points!==a.points||s.asc_points!==a.asc_points||s.gear.length<11)throw Error("invalid summary");
    return {ok:true,dps:s.stats.CombinedDPS,gear:s.gear.length,points:s.points,asc:s.asc_points,links:s.links,variants:s.review.compared.length,warnings:s.review.tradeoffs};
   }catch(e){return {ok:false,error:String(e.message||e).slice(0,200)}}
  },{job:j,a:answers[j.id].input,pre:process.argv.includes("--pre")});
  runs[j.id]=r;if(!process.argv.includes("--pre"))fs.writeFileSync(results,JSON.stringify(runs,null,2));
  if(!r.ok||!process.argv.includes("--pre"))console.log(j.id,r.dps||r.error);
 }
 runner?.close();console.log("passed",Object.values(runs).filter(x=>x.ok).length,"of",jobs.length);
 await br.close();srv.close();
})().catch(e=>{console.error(e.message.slice(0,200));process.exit(1)});
