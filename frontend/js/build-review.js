// Curated summaries, not copied character imports. No numerical bonus comes from a guide.
const playbooks=[
 {key:"ice-nova",skill:"Ice Nova",title:"Ice Nova · прокачка Sorceress",author:"Fubgun",updated:"2026-12-11",url:"https://mobalytics.gg/poe-2/profile/fubgun/builds/fubgun-ice-nova-sorcerer",
  mapping:"Ice Nova замораживает группы. Snap расходует заморозку. Проверьте запас инфузий.",
  boss:"Frost Bomb для Exposure, Freezing Mark для заморозки. После заморозки используйте Frost Wall и разрушайте кристаллы. Отдельно проверяйте инфузии и условия.",
  gear:"Сравнить уровни заклинаний на оружии и фокусе с уроном и скоростью чар.",extras:["Frost Bomb","Freezing Mark","Frost Wall","Snap"],candidates:["Controlled Destruction","Cold Mastery","Concentrated Area","Rapid Casting II"],
  caveat:"Источник про прокачку чародейки. Для другого класса применимы лишь отдельные механики. DPS Ice Nova не суммирует взрывы стены."},
 {key:"lightning-arrow",skill:"Lightning Arrow",title:"Lightning Arrow · Deadeye",author:"Fubgun",updated:"2026-12-15",url:"https://mobalytics.gg/poe-2/builds/lightning-arrow-farmer-fubgun",
  mapping:"Проверьте зачистку Lightning Arrow и скорость атак отдельно от комбинации для босса.",
  boss:"Разместите Lightning Rod до атаки. Проверьте Electrocuting Arrow и Voltaic Mark, затем атакуйте Lightning Arrow.",
  gear:"Сравнить плоский урон лука, скорость атак и уровни снарядов. Проверить сопротивления.",extras:["Lightning Rod","Voltaic Mark","Electrocuting Arrow"],candidates:["Rapid Attacks II","Elemental Armament II"],
  caveat:"DPS стрелы не включает всю последовательность срабатываний Lightning Rod. Не умножать результат на число стержней."},
 {key:"navira",skill:"Navira",title:"Cold Disciple of Varashta · Frozen Popcorn",author:"Camaroni",updated:"2026-12-18",url:"https://mobalytics.gg/poe-2/builds/camaroni-n-cheese-navira-s-frozen-popcorn",
  mapping:"Нужны враги на охлаждённой земле и её постоянное создание. Проверить источники инфузий, радиус и конфликт Persistent Ground II/III.",
  boss:"Проверить Exposure, заморозку от Navira и разрушение брони через Kelari. Уточнить вариант гайда и доступные гнёзда.",
  gear:"До замены вещей запросить скриншоты связок триггеров и резерва духа.",extras:[],candidates:[],
  caveat:"Диагностика механики, без симуляции цепочки взрывов. Не подменять урон джиннов DPS одного Ice Nova."}
];
TOOLS.push({name:"build_playbook",description:"Практики из гайдов PoE2 1.0 для сборки и диагностики. Возвращает источник, дату, ротации, ограничения. Для Navira только диагностика.",params:{key:{type:"string",enum:playbooks.map(p=>p.key)}},required:["key"],run:({key})=>({patch:"1.0",guide:playbooks.find(p=>p.key===key)||null,verify:"Проверить соответствие патчу, классу и стадии. Не выдавать за данные персонажа."})});
function recipeFor(b){
 const main=b.gems.split(/[+\n]/)[0].trim();
 return playbooks.find(x=>x.skill===main&&x.candidates.length);
}
function reviewGear(b,spell){
 const copy=structuredClone(b);
 for(const slot of ["Weapon 1","Offhand 1","Amulet"]){
  const it=copy.items[slot];if(!it||!it.mods||it.text||it.plannerStats)continue;
  const groups=modFamilies(it);
  const preferred=spell?["level of all spell skills","more spell damage","increased spell damage","increased cast speed","as extra cold damage"]:["increased physical damage","lightning damage","increased attack speed","level of all projectile skills","physical damage"];
  // Preserve all defensive affixes. Replace only the draft weapon's generic offence.
  if(slot==="Weapon 1")it.mods=it.mods.filter(x=>/resistance|maximum life|maximum mana/i.test(ITEMDATA.mods[x.id]?.stats.join(" ")));
  for(const key of preferred){
   const tier=groups.find(g=>g[0].m.stats.join(" ").toLowerCase().includes(key)&&availableTier(g[0],it.mods))?.[0];
   if(!tier||it.mods.length>=5)continue;
   const {id,m}=tier;
   it.mods.push({id,values:m.rolls.map(r=>Math.floor((r.min+r.max)/2))});
  }
 }
 return copy;
}
function reviewCandidates(b,weapon,mode,allowGear){
 const guide=recipeFor(b),choices=[{label:"Исходный вариант",build:b}],lines=b.gems.split("\n"),main=lines[0].split("+").map(x=>x.trim());
 const spell=GEMDATA.gems[GEM_NAME.get(main[0].toLowerCase())]?.tags?.includes("Spell");
 const pool=guide?.candidates||(spell?["Rapid Casting II","Controlled Destruction"]:["Rapid Attacks II","Elemental Armament II"]);
 const add=(supports,label)=>{
  if(supports.length!==main.length-1||!supports.length)return;
  const copy=structuredClone(b);
  try{
   const first=[main[0],...supports].join(" + ");
   draftLinks([first],weapon,true);
   const other=new Set(lines.slice(1).flatMap(l=>l.split("+").slice(1).map(s=>s.trim())));
   if(supports.some(s=>other.has(s)))return;
   copy.gems=[first,...lines.slice(1)].join("\n");
  }catch{return}
  if(!choices.some(x=>x.build.gems===copy.gems))choices.push({label,build:copy});
 };
 const supports=main.slice(1),pos=Math.max(0,supports.indexOf("Spell Echo"));
 for(const alt of pool){
  if(supports.includes(alt)||alt==="Concentrated Area"&&mode==="mapping")continue;
  const changed=supports.slice();changed[pos]=alt;
  add(changed,supports[pos]+" → "+alt);
 }
 if(pool.length>=supports.length)add(pool.filter(x=>mode!=="mapping"||x!=="Concentrated Area").slice(0,supports.length),"Альтернативная связка");
 if(allowGear){
  const gear=reviewGear(b,spell);
  choices.push({label:"Другие моды экипировки",build:gear,gear:true});
 }
 return choices;
}
function validateSnapshot(b,r,projected,target){
 const active=b.gems.split("\n")[0].split("+").map(x=>x.trim());
 if(r.items!==projected.items||r.target!==target||r.skill?.toLowerCase()!==active[0].toLowerCase()||r.unparsed||!Number.isFinite(r.CombinedDPS)||r.CombinedDPS<=0)return "PoB не подтвердил умение, вещи или урон";
 if(!Array.isArray(r.applied))return "Не подтверждены поддержки. Проверьте версию папки engine";
 const missing=active.slice(1).filter(x=>!r.applied.includes(x));
 if(missing.length)return "PoB не применил: "+missing.join(", ");
 for(const it of Object.values(b.items)){
  const req=ITEMDATA.items[it.name]?.req;
  for(const [k,stat] of [["str","Str"],["dex","Dex"],["int","Int"]])if(req?.[k]>r[stat])return "Не хватает "+stat+" для "+it.name;
 }
}
async function scoreDrafts(choices,level,target,signal){
 const inputs=choices.map(x=>pobInput(x.build,1,level)),encoder=new TextEncoder();
 const payload=inputs.map(o=>{
  if(o.missing.length)throw Error("Неполная проекция предметов: "+o.missing.join(", "));
  const xml=withTarget(o.xml,target);return encoder.encode(xml).length+":"+xml;
 });
 signal?.throwIfAborted();
 const results=await invoke("calculate_pob",{xml:"DRAFTS "+payload.join("")});
 signal?.throwIfAborted();
 if(!Array.isArray(results)||results.length!==choices.length)throw Error("Неполный ответ PoB");
 return choices.map((x,i)=>({...x,r:results[i],error:validateSnapshot(x.build,results[i],inputs[i],target)}));
}
// Conservative scenario only: one cost per listed cast, no flask/leech or other skills.
function manaModel(r){
 const spend=r.ManaCost*r.Speed;
 if(!(spend>0)||!Number.isFinite(r.ManaRegen)||r.ManaRegen<0||r.Repeats>1)return null;
 return {per_second:spend,regen:r.ManaRegen,regen_only_dps:r.CombinedDPS*Math.min(1,r.ManaRegen/spend)};
}
function chooseDraft(rows){
 const base=rows[0];if(base.error)throw Error(base.error);
 for(const x of rows.slice(1)){
  if(x.error)continue;
  const losses=["Life","EnergyShield","FireResist","ColdResist","LightningResist","ChaosResist","PhysicalMaximumHitTaken"].filter(k=>base.r[k]!=null&&!(x.r[k]>=base.r[k]));
  if(losses.length)x.error="Потери защиты: "+losses.join(", ");
 }
 const baseMana=manaModel(base.r);
 for(const x of rows.slice(1)){
  const mana=manaModel(x.r);
  if(!x.error&&baseMana&&mana&&mana.regen_only_dps<baseMana.regen_only_dps)x.error="Падает DPS при питании только от регенерации маны";
 }
 return rows.reduce((best,x)=>!x.error&&x.r.CombinedDPS>best.r.CombinedDPS?x:best,base);
}
async function reviewDraft(b,a){
 const signal=chatRequest?.signal,guide=recipeFor(b),mode=a.mode==="mapping"?"mapping":"boss",target=mode==="mapping"?"None":"Boss";
 const options=reviewCandidates(b,a.weapon,mode,a.gear_budget!=="basic");
 const rows=await scoreDrafts(options,a.gem_level,target,signal);
 let best=chooseDraft(rows);
 const alternative=chooseDraft(rows.filter(x=>!x.gear));
 const gear=options.find(x=>x.gear);
 if(gear&&alternative!==rows[0]){
  const combined=structuredClone(gear.build);combined.gems=alternative.build.gems;
  rows.push(...await scoreDrafts([{build:combined,gear:true,label:"Связка и экипировка"}],a.gem_level,target,signal));
  best=chooseDraft(rows);
 }
 const xml=withTarget(pobInput(best.build,1,a.gem_level).xml,target);
 const check=await invoke("calculate_pob",{xml});signal?.throwIfAborted();
 if(validateSnapshot(best.build,check,pobInput(best.build,1,a.gem_level),target)||Object.keys(routeStats(check)).some(k=>check[k]!==best.r[k]))throw Error("Одиночный пересчёт не подтвердил результат сравнения");
 const optionsReport=rows.map(x=>({label:x.label,dps:x.r.CombinedDPS,level:x.r.effectiveLevel,mana:manaModel(x.r),selected:x===best,rejected:x.error}));
 const changes=[];
 for(const slot of Object.keys(b.items)){
  const before=b.items[slot],after=best.build.items[slot];
  if(JSON.stringify(before.mods)===JSON.stringify(after.mods))continue;
  const stats=it=>(it.mods||[]).map(x=>modText(ITEMDATA.mods[x.id],x.values));
  changes.push({slot,item:after.name,before:stats(before),after:stats(after)});
 }
 const tradeoffs=[];
 if(best.gear)tradeoffs.push("Нужны другие моды на вещах. Их стоимость не проверена.");
 if(best.build.gems.includes("Concentrated Area"))tradeoffs.push("Concentrated Area уменьшает радиус.");
 if(rows.some(x=>x.r.Repeats>1))tradeoffs.push("PoB показывает повторы отдельно. Число попаданий по цели не подтверждено.");
 const mana=manaModel(check);
 if(mana&&mana.per_second>mana.regen)tradeoffs.push("Расход ≈ "+mana.per_second.toFixed(1)+" маны/с, регенерация "+mana.regen.toFixed(1)+". Только на регенерации ≈ "+Math.round(mana.regen_only_dps)+" DPS без флаконов, похищения и других затрат.");
 if(!mana)tradeoffs.push("Для этой связки длительный расход маны не подтверждён.");
 return {winner:best.build,r:check,target,review:{gear_changes:changes,mana_model:manaModel(check),compared:optionsReport,tradeoffs,main_skill_only:true,average_hit:check.AverageDamage,speed:check.Speed,effective_level:check.effectiveLevel,applied:check.applied,mana_cost:check.ManaCost,mana_regen:check.ManaRegen,guide:guide&&{title:guide.title,url:guide.url,updated:guide.updated,scope:guide.caveat,rotation:guide[mode]}}};
}
TOOLS.push({name:"review_supports",description:"Сравнивает замены поддержек первой связки открытого билда, сохраняя вещи, дерево и число гнёзд. Укажите уровень камней и boss либо mapping. Отдельная копия только при улучшении.",params:{gem_level:{type:"integer"},mode:{type:"string",enum:["boss","mapping"]}},required:["gem_level","mode"],run:async a=>{
 if(!TAURI||!B().level||!Number.isInteger(a.gem_level)||a.gem_level<1||a.gem_level>40)throw Error("Нужны приложение, уровень персонажа и камней");
 const b=structuredClone(B()),stamp=JSON.stringify(b),trace=calculationTrace;
 if(!b.gems?.split("\n")[0].includes("+"))throw Error("Первая связка должна содержать поддержку");
 const run=async()=>{
  await Promise.all([loadItemData(),loadGemData()]);
  const {winner,r,target,review}=await reviewDraft(b,{...a,gear_budget:"basic"});
  if(stamp!==JSON.stringify(B()))throw Error("Билд изменился. Повторите проверку.");
  const changed=winner.gems!==b.gems;
  if(changed&&trace&&trace===calculationTrace){
   const next={...winner,id:uid(),name:b.name+" · поддержки",group:"own"};
   const counts=countTree(next.tree.nodes,next.tree.cls,next.tree.asc,next.tree.ws);
   const summary={name:next.name,ascendancy:b.tree.asc||"Класс",level:b.level,points:counts.base,asc_points:counts.asc,gear:Object.keys(b.items),target,review,stats:routeStats(r),limitations:"Изменена редакторская связка. Исходный XML остаётся прежним."};
   trace.draft={b:next,summary};
  }
  return {changed,first_link:winner.gems.split("\n")[0],target,gem_level:a.gem_level,quality:0,review};
 };
 const job=agentCalcQueue.then(run);agentCalcQueue=job.catch(()=>{});return job;
}});
