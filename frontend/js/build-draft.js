// Tools produce a detached candidate. Only the explicit preview button adds it to the library.
const draftWeapons={
 Wand:"Focus",Sceptre:"Focus",Bow:"Quiver","One Hand Mace":"Crest Shield",Spear:"Buckler",
 "Two Hand Mace":null,Staff:null,Quarterstaff:null,Crossbow:null
};
function draftLinks(lines,weapon,allowSingle=false){
 if(!Array.isArray(lines)||lines.length<(allowSingle?1:2)||lines.length>8)throw Error("Нужна основная связка и минимум одно дополнительное умение, всего 2–8 строк");
 const seen=new Set(),pool=Object.values(GEMDATA.gems);
 return lines.map((line,index)=>{
  const parts=String(line).split("+").map(x=>x.trim());
  if(parts.length>6||(!index&&parts.length<2))throw Error("Для основной связки укажите умение и 1–5 поддержек");
  const gems=parts.map((n,i)=>{
   const g=GEMDATA.gems[GEM_NAME.get(n.toLowerCase())];
   if(!g||(g.kind==="support")!==!!i||(!i&&!["active","spirit","meta"].includes(g.kind))){
    const word=n.split(" ")[0].toLowerCase();
    throw Error("Проверьте камень "+n+". Варианты: "+pool.filter(x=>(x.kind==="support")===!!i&&x.name?.toLowerCase().includes(word)).slice(0,8).map(x=>x.name).join(", "));
   }
   if(seen.has(g.name))throw Error("Повтор камня "+g.name);
   seen.add(g.name);return g;
  });
  const allowed=gems[0].weaponRequirement?.itemClasses;
  if(weapon&&allowed?.length&&![weapon,weapon==="Quarterstaff"?"Warstaff":weapon,draftWeapons[weapon]].some(k=>allowed.includes(k)))throw Error(gems[0].name+" требует "+allowed.join(" / "));
  const types=new Set(gems[0].skillTypes?.types||[]);
  for(const g of gems.slice(1)){
   const rule=g.supportRule;if(!rule||!types.size)continue;
   const match=seq=>{
    const stack=[];
    for(const t of seq||[]){
     if(t==="NOT")stack.push(!stack.pop());
     else if(t==="OR"||t==="AND"){const a=stack.pop(),b=stack.pop();stack.push(t==="AND"?a&&b:a||b)}
     else stack.push(types.has(t));
    }
    return stack.some(Boolean);
   };
   if((rule.requires?.length&&!match(rule.requires))||match(rule.excludes)||gems[0].skillTypes?.cannotBeSupported)throw Error("Несовместимая поддержка "+g.name+" для "+gems[0].name+". Смените поддержку.");
   for(const t of rule.adds||[])types.add(t);
  }
  return gems.map(g=>g.name).join(" + ");
 }).join("\n");
}
function draftGear(b,weapon,attr,words,secondary=20){
 const pool=Object.entries(ITEMDATA.items).filter(([,v])=>v.rarity==="normal"&&v.modDomain==="Item"&&v.dropLevel<=b.level);
 const ilvl=Math.min(82,b.level),rot=["Fire Resistance","Cold Resistance","Lightning Resistance"];
 for(const slot of curSlots(b)){
  const cls=slot==="Weapon 1"?weapon:slot==="Offhand 1"?draftWeapons[weapon]:SLOT_CLS[slot][0];
  if(!cls)continue;
  const options=pool.filter(([,v])=>v.classLabel===cls&&Object.entries(v.req||{}).every(([k,n])=>!n||n<=(k===attr?Math.max(20,b.level):secondary)));
  options.sort((a,b)=>b[1].dropLevel-a[1].dropLevel);
  if(!options.length)throw Error("Нет подходящей базы "+cls+" для этих требований. Смените оружие или атрибут.");
  const it={name:options[0][0],rarity:"rare",ilvl,mods:[]};
  const groups=modFamilies(it);
  const preferred=slot==="Weapon 1"?[...words,"cast speed","attack speed","physical damage"]:["maximum life",...rot,"movement speed","maximum mana","energy shield"];
  for(const key of preferred){
   const group=groups.find(g=>g[0].m.stats.join(" ").toLowerCase().includes(key.toLowerCase())&&availableTier(g[0],it.mods));
   if(!group)continue;
   const {id,m}=group[Math.min(2,group.length-1)];
   if(availableTier({id,m},it.mods))it.mods.push({id,values:m.rolls.map(r=>Math.floor((r.min+r.max)/2))});
   if(it.mods.length>=3)break;
  }
  b.items[slot]=it;rot.push(rot.shift());
 }
 for(const [i,cls] of ["LifeFlask","ManaFlask"].entries()){
  const entry=Object.entries(ITEMDATA.items).filter(([,v])=>v.rarity==="normal"&&v.itemClass===cls&&v.dropLevel<=b.level).sort((a,b)=>b[1].dropLevel-a[1].dropLevel)[0];
  if(entry)b.items["Flask "+(i+1)]={name:entry[0],rarity:"normal",ilvl};
 }
}
function draftPath(t,words,attr,points,ascPoints){
 const start=TREE.starts[t.cls],asc=TREE.ascStart[t.asc],taken=new Set([start,asc].filter(Boolean));t.attr={};
 function grow(limit,special){
  const frontier=new Set();
  const expand=id=>{for(const x of ADJ.get(id)||[])if(!taken.has(x))frontier.add(x)};
  expand(special?asc:start);
  for(let i=0,steps=0;i<limit&&steps++<limit+12;){
   const cur={allocated:[...taken].map(Number),weaponSets:{},variantChoices:{},attributeChoices:t.attr};
   const graph=CORE.buildTreeGraph(DATAX,+start,new Set(cur.allocated));
   const candidates=[...frontier].map(id=>{
    const n=TREE.nodes[id];if(!n||taken.has(id)||(special?n.a!==t.asc||!["ascendancyNormal","ascendancyNotable"].includes(n.k):n.a||!["normal","attribute","notable"].includes(n.k)))return null;
    const desc=(n.n+" "+n.st).toLowerCase();
    const cost=special?countTree([id],t.cls,t.asc,{}).asc:1;
    if(!cost&&n.n!=="Sanguimancy"&&n.n!=="Smith's Masterwork")return null;
    const score=words.filter(w=>desc.includes(w)).length*5+(/notable/i.test(n.k)?2:0)+(n.k==="attribute"?1:0);
    return {id,n,score,cost};
   }).filter(Boolean).sort((a,b)=>b.score-a.score);
   const pick=candidates.find(({id})=>{
    const out=special?CORE.ascendancyOutcome(DATAX,t.asc,cur,+id,+start,graph):CORE.allocationOutcome(DATAX,+start,cur,+id,0,graph);
    return out?.add?.length===1&&!out.remove?.length&&!out.promote?.length;
   });
   if(!pick)break;
   i+=pick.cost;taken.add(pick.id);frontier.delete(pick.id);expand(pick.id);
   if(pick.n.k==="attribute")t.attr[pick.id]=attr;
  }
 }
 grow(points,false);if(asc)grow(ascPoints,true);
 t.nodes=[...taken].filter(x=>x!==start&&x!==asc);
 const count=countTree(t.nodes,t.cls,t.asc,{});
 if(!count||count.base!==points||count.asc!==ascPoints||!count.base)throw Error("Невозможно подтвердить бюджет дерева");
 return count;
}
function distinctDraftLinks(lines){
 if(!Array.isArray(lines)||typeof lines[0]!=="string")return lines;
 const main=lines[0].split("+")[0].trim().toLowerCase();
 return lines.filter((s,i)=>!i||String(s).split("+")[0].trim().toLowerCase()!==main);
}
function validatedDraftLinks(a){
 const lines=distinctDraftLinks(a.links);
 try{return draftLinks(lines,a.weapon)}
 catch(first){
  if(Array.isArray(lines)&&typeof lines[0]==="string"){
   const main=lines[0].split("+")[0].trim().toLowerCase();
   for(const alt of a.links.slice(1,8)){
    if(String(alt).split("+")[0].trim().toLowerCase()!==main)continue;
    try{return draftLinks([alt,...lines.slice(1)],a.weapon)}catch{}
   }
  }
  throw first;
 }
}
async function composeDraft(a){
 await Promise.all([loadItemData(),loadGemData()]);
 const cls=TREE.classes.find(x=>x.name.toLowerCase()===String(a.class_name).toLowerCase());
 const asc=cls?.ascs.find(x=>x.name.toLowerCase()===String(a.ascendancy).toLowerCase());
 const baseOnly=a.ascendancy===""&&a.asc_points===0;
 if(!cls||!asc&&!baseOnly)throw Error("Класс и восхождение: "+TREE.classes.map(c=>c.name+" / "+c.ascs.map(x=>x.name).join(", ")).join("; "));
 if(!Object.hasOwn(draftWeapons,a.weapon)||!["str","dex","int"].includes(a.attribute))throw Error("Укажите допустимое оружие и атрибут");
 if(![a.level,a.points,a.gem_level].every(Number.isInteger)||a.level<10||a.level>100||a.points<1||a.points>a.level+23||a.gem_level<1||a.gem_level>20)throw Error("Проверьте уровень 10–100, очки 1…уровень+23, камни 1–20");
 const words=String(a.focus).toLowerCase().split(",").map(x=>x.trim()).filter(x=>x.length>2).slice(0,10);
 const b=blank(String(a.name||a.ascendancy||a.class_name).slice(0,90),"own");b.level=a.level;b.gems=validatedDraftLinks(a);
 Object.assign(b.tree,{cls:cls.id,asc:asc?.id||"",total:a.points});
 const counts=draftPath(b.tree,words,a.attribute,a.points,Math.min(8,Math.max(0,Math.floor(+a.asc_points||0))));
 draftGear(b,a.weapon,a.attribute,words);
 let comparison;
 try{comparison=await reviewDraft(b,a)}
 catch(e){
  if(!/^Не хватает (Str|Dex|Int) для /.test(e.message))throw e;
  b.items={};draftGear(b,a.weapon,a.attribute,words,5);
  comparison=await reviewDraft(b,a);
  comparison.review.tradeoffs.push("Из-за требований к атрибутам выбраны более простые базы.");
 }
 const {winner,r,target,review}=comparison;
 Object.assign(b,winner);
 const summary={name:b.name,class:cls.name,ascendancy:asc?.name||cls.name,level:b.level,points:counts.base,asc_points:counts.asc,links:b.gems,gear:Object.entries(b.items).map(([k,v])=>k+" · "+v.name),stats:routeStats(r),review,target,gem_level:a.gem_level,quality:0,limitations:"Модельные редкие вещи. Бюджет, требования атрибутов, доступность предметов, все поддержки и защиту проверьте перед покупкой. Дерево эвристическое."};
 b.notes=[String(a.plan||"").slice(0,3000),"Итоговая связка после проверки PoB: "+b.gems.split("\n")[0],"PoB · "+target+" · камни "+a.gem_level+" / 0% · DPS "+r.CombinedDPS,review.guide?.rotation,review.guide?.scope,review.guide?.url,...review.tradeoffs,summary.limitations].filter(Boolean).join("\n\n");
 return {b,summary};
}
const strField={type:"string"},intField={type:"integer"};
const draftFields={mode:{type:"string",enum:["boss","mapping"]},gear_budget:{type:"string",enum:["basic","flexible"]},name:strField,class_name:strField,ascendancy:strField,level:intField,points:intField,asc_points:intField,attribute:{type:"string",enum:["int","dex","str"]},weapon:{type:"string",enum:Object.keys(draftWeapons)},links:{type:"array",items:strField},gem_level:intField,focus:strField,plan:strField};
TOOLS.push({name:"compose_build",description:"Создаёт новый отдельный черновик с деревом, редкими предметами, флаконами и сравнением в PoB. mode boss или mapping. Для стартового бюджета basic сохраняет исходные три мода на вещь, flexible проверяет более дорогую экипировку. Для Ice Nova и Lightning Arrow запроси build_playbook, добавь умения ротации. Заполняй все параметры. Класс и восхождение по-английски. Без восхождения передай пустую строку и asc_points 0. Для Warstaff используй Quarterstaff. points до уровня+23, asc_points 0–8. links — строки 'Ice Nova + Controlled Destruction + Spell Echo', каждое активное умение строго один раз, никаких альтернативных строк, первой основная связка с поддержкой, обязательно добавь минимум одно дополнительное умение отдельной строкой. Только точные названия из search_gems. focus — приоритеты статов по-английски через запятую. plan — инструкция по игре и прокачке по-русски.",params:draftFields,required:Object.keys(draftFields),run:async a=>{
 if(!TAURI)return {error:"Для создания нужен локальный PoB в приложении Windows"};
 const trace=calculationTrace;const run=()=>composeDraft(a);const job=agentCalcQueue.then(run);agentCalcQueue=job.catch(()=>{});const {b,summary}=await job;
 if(trace&&trace===calculationTrace&&!chatRequest?.signal.aborted)trace.draft={b,summary};
 return summary;
}});
function showDraft(container,{b,summary:s}){
 const card=el("div","","draftCard"),saveBtn=el("button","Добавить в мои билды","primary");
 card.append(el("small","ЧЕРНОВИК · PoB / "+s.target),el("strong",b.name),el("span",s.ascendancy+" · ур. "+b.level+" · "+s.points+" + "+s.asc_points+" очк."),el("span",s.gear.length+" предметов · "+s.stats.CombinedDPS+" DPS"),el("small",s.limitations),saveBtn);
 if(s.review){
  const area=el("details");area.append(el("summary","Сравнение PoB · "+s.review.compared.length+" вариантов"));
  for(const x of s.review.compared)area.append(el("p",(x.selected?"✓ ":"")+x.label+" · "+Number(x.dps).toLocaleString("ru-RU")+" DPS"+(x.rejected?" · "+x.rejected:"")));
  for(const item of s.review.gear_changes||[])area.append(el("p",item.item+" · "+item.after.join(" · ")));
  card.insertBefore(area,saveBtn);
  for(const note of s.review.tradeoffs)card.insertBefore(el("small",note),saveBtn);
 }
 const existing=S.builds.some(x=>x.id===b.id);
 if(existing){saveBtn.textContent="Уже в библиотеке";saveBtn.disabled=true}
 saveBtn.onclick=()=>{if(busy||S.builds.some(x=>x.id===b.id))return;saveBtn.disabled=true;addBuild(structuredClone(b));saveBtn.textContent="Добавлено";openChat(false)};
 container.append(card);
}
