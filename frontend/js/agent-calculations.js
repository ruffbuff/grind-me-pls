// Only return computed statistics, never raw XML, private notes or the user's credential.
function hubInput(t){
 if(!t.hubManual)return "";
 if(!HUB.length)throw Error("Награды центра ещё не загружены");
 const picks=Object.entries(t.hub||{}).map(([id,index])=>{
  const h=HUB.find(h=>h.id===id);
  if(!Number.isInteger(index)||!h?.options[index])throw Error("Неизвестный вариант награды центра");
  return id+"="+index;
 });
 return "<!--PHHub:"+picks.join(",")+"-->";
}
function hubContext(t){
 return {mode:t.hubManual?"selected_only":"PoB_defaults",selected:HUB.filter(h=>Number.isInteger(t.hub?.[h.id])).map(h=>({name:h.name,effects:h.options[t.hub[h.id]]}))};
}
function withTarget(xml,target){
 if(!["None","Boss","Pinnacle"].includes(target))throw Error("Неизвестный противник");
 return xml.replace("</PathOfBuilding2>",'<Config activeConfigSet="1"><ConfigSet id="1"><Input name="enemyIsBoss" string="'+target+'"/></ConfigSet></Config></PathOfBuilding2>');
}
let agentCalcQueue=Promise.resolve();
function agentPoB(params){
 const stamp=JSON.stringify(B()),b=structuredClone(B());
 const run=async()=>{
  if(!TAURI)throw Error("Нужна десктопная версия с движком PoB");
  const {source,skill,gem_level,target}=params;
  if(!["current","original"].includes(source))throw Error("Укажите источник расчёта");
  const original=source==="original";
  let xml,projected;
  if(original){
   if(!b.pobXml)throw Error("У билда нет исходного XML PoB");
   if(skill||target||gem_level!=null)throw Error("Исходный XML использует собственные условия. Для изменений выберите current");
   xml=b.pobXml;
  }else{
   if(!b.level||b.level<1||b.level>100)throw Error("Нужен уровень персонажа от 1 до 100");
   const names=(b.gems||"").split("\n").filter(l=>l.trim()).map(l=>l.split("+")[0].trim());
   const hits=names.map((n,i)=>n.toLowerCase()===String(skill).trim().toLowerCase()?i+1:0).filter(Boolean);
   if(hits.length!==1)return {error:"Укажите одно существующее активное умение без дубликатов",available:names};
   if(!Number.isInteger(gem_level)||gem_level<1||gem_level>40)throw Error("Нужен уровень камней 1–40");
   await loadItemData();
   projected=pobInput(b,hits[0],gem_level);
   if(projected.missing.length)return {error:"Неполные данные предметов",missing:projected.missing};
   xml=withTarget(projected.xml,target);
  }
  const check=()=>{if(stamp!==JSON.stringify(B()))throw Error("Билд изменился во время расчёта. Повторите запрос")};
  check();
  const r=await invoke("calculate_pob",{xml});check();
  if(!original&&(r.items!==projected.items||r.target!==target||r.skill?.toLowerCase()!==skill.trim().toLowerCase()||r.manualHub!==!!b.tree.hubManual))
   return {error:"PoB не подтвердил умение, цель, центр или экипировку",actual_skill:r.skill};
  if(r.unparsed||!Number.isFinite(r.CombinedDPS))return {error:"PoB не распознал часть модов или DPS",unparsed:r.unparsed};
  return {source,engine:"PoB Community PoE2 0.26.0",tree_patch:TREE_VER?.patch,league:league(),skill:r.skill,level:r.level,target:r.target,
   gem_level:original?"из XML":gem_level,quality:original?"из XML":0,centre:original?"из XML":hubContext(b.tree),
   stats:routeStats(r),Mana:r.Mana,Spirit:r.Spirit,spirit_floor:r.Spirit===1?"PoB ограничивает итог снизу единицей. Фактическое значение может быть нулевым.":undefined,CritChance:r.CritChance,Speed:r.Speed,applied_supports:r.applied,effective_level:r.effectiveLevel,average_damage:r.AverageDamage,repeats:r.Repeats,mana_cost:r.ManaCost,
   scope:original?"Исходный XML без правок Helper":"Одна выбранная связка, одинаковый уровень всех камней, только распознанные эффекты"};
 };
 const result=agentCalcQueue.then(run);agentCalcQueue=result.catch(()=>{});return result;
}
function simpleDps(hit,aps,chance,bonus){
 if(![hit,aps,chance,bonus].every(x=>Number.isFinite(x)&&x>=0)||chance>100)return {error:"Проверьте значения DPS и шанс крита от 0 до 100"};
 const dps=hit*aps*(1+chance/100*bonus/100);
 return Number.isFinite(dps)?{dps:+dps.toPrecision(14),rounded:Math.round(dps)}:{error:"Значения слишком велики"};
}
function craftProbability({chance_pct,attempts}){
 if(!Number.isFinite(chance_pct)||chance_pct<=0||chance_pct>100||!Number.isSafeInteger(attempts)||attempts<1)return {error:"Нужен шанс (0, 100] и целое число попыток от 1"};
 const p=chance_pct/100,expected=1/p;
 if(!Number.isFinite(expected))return {error:"Слишком малая вероятность"};
 const logFail=Math.log1p(-p),pct=-Math.expm1(attempts*logFail)*100;
 return {expected_attempts:+expected.toPrecision(12),chance_to_succeed_pct:pct===100&&p<1?"<100":pct,
  attempts_for_95_pct:p===1?1:Math.ceil(Math.log(.05)/logFail),assumption:"Независимые попытки с одинаковым шансом. Среднее число не гарантирует успех."};
}
