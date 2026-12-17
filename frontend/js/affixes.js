// Spawn weights are ordered. A zero-weight match excludes the base.
const rangeRE=/\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)/g;
function modText(m,values){
 let i=0;
 return (m.stats||[]).join("\n").replace(rangeRE,(_,a,b)=>{
  const rolls=m.rolls||[];
  while(i<rolls.length&&rolls[i].min===rolls[i].max)i++;
  const r=rolls[i],v=values?.[i++];
  if(v==null||!r)return a;
  if(+a===r.min&&+b===r.max)return String(v);
  if(r.min===r.max)return a;
  return String(+((+a)+(b-a)*(v-r.min)/(r.max-r.min)).toFixed(3));
 });
}
function familyKey(m){
 return [m.generationType,...m.stats.map(s=>s.replace(rangeRE,"#").replace(/\d+(?:\.\d+)?/g,"#"))].join("|");
}
function modFamilies(it){
 const base=ITEMDATA.items[it.name],groups=new Map();
 if(it.text||it.plannerStats||base?.rarity!=="normal"||base.modDomain!=="Item"||/unique/i.test(it.rarity))return [];
 const tags=new Set(base.tags);
 for(const [id,m] of Object.entries(ITEMDATA.mods)){
  if(m.domain!=="Item"||!["Prefix","Suffix"].includes(m.generationType)||!m.stats?.length||!m.rolls?.length)continue;
  if(!(m.spawnWeights?.find(w=>tags.has(w.tag))?.weight>0))continue;
  const key=familyKey(m);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({id,m});
 }
 return [...groups.values()].map(group=>group.sort((a,b)=>b.m.level-a.m.level||b.m.tier-a.m.tier)
  .map((x,i)=>({...x,tier:i+1})).filter(x=>x.m.level<=(it.ilvl||80))).filter(g=>g.length);
}
function availableTier({id,m},others){
 const occupied=others.map(x=>ITEMDATA.mods[x.id]).filter(Boolean);
 return occupied.filter(x=>x.generationType===m.generationType).length<3&&!occupied.some(x=>
  x===m||familyKey(x)===familyKey(m)||(m.group&&x.group===m.group)||m.families?.some(f=>x.families?.includes(f)));
}
let MODSLOT,MODFILT,modGroups;
function openModEditor(slot){
 const it=B().items[slot];if(!it||!ITEMDATA)return;
 MODSLOT=slot;MODFILT="all";$("#modFind").value="";
 $("#modTitle").textContent=it.name+" · свойства";
 modGroups=modFamilies(it);
 const level=$("#modLevel");level.value=it.ilvl||80;level.disabled=!!(it.text||it.plannerStats||/unique/i.test(it.rarity));
 level.onchange=()=>{
  if(!level.value||!level.checkValidity()||it.mods?.some(x=>ITEMDATA.mods[x.id]?.level>+level.value)){
   level.value=it.ilvl||80;flash("Проверьте уровень и требования выбранных тиров");return;
  }
  it.ilvl=+level.value;modGroups=modFamilies(it);save();renderModCur();renderModList();
 };
 $("#modNote").textContent=modGroups.length?"Выберите эффект, затем тир и значение. Т1 — старший тир базы.":"Для этой вещи нет проверенного списка обычных аффиксов. Выберите обычную базу для моделирования.";
 document.querySelectorAll(".modFilter button").forEach(b=>b.classList.toggle("on",b.dataset.f==="all"));
 $("#modDone").onclick=()=>{$("#modDlg").close();renderSlots();renderOverview()};
 $("#modDlg").showModal();renderModCur();renderModList();
}
function updateMods(mods){
 const it=B().items[MODSLOT];it.mods=mods;
 if(modGroups.length)it.rarity=mods.length?"Rare":"Normal";
 save();renderModCur();renderModList();renderSlots();renderOverview();
}
function renderModCur(){
 const cur=B().items[MODSLOT].mods||[],box=$("#modCur");box.replaceChildren();
 let pre=0;
 if(!cur.length)box.append(el("small","Выберите эффект из списка."));
 cur.forEach((cm,i)=>{
  const m=ITEMDATA.mods[cm.id],prefix=m?.generationType==="Prefix";
  if(prefix)pre++;
  const others=cur.filter((_,k)=>k!==i),card=el("div","","modCard "+(prefix?"pre":"suf"));
  const head=el("div","","row"),tiers=el("select");
  tiers.setAttribute("aria-label","Тир свойства");
  const pool=modGroups.find(g=>g.some(x=>x.id===cm.id))?.filter(t=>availableTier(t,others))||[];
  for(const {id,m,tier} of pool)tiers.add(new Option("Т"+tier+" · "+m.stats.join(" / ")+" · ур. "+m.level,id));
  tiers.value=cm.id;
  tiers.onchange=()=>{cm.id=tiers.value;cm.values=ITEMDATA.mods[cm.id].rolls.map(x=>x.max);updateMods(cur)};
  const remove=el("button","Убрать","modRm");remove.onclick=()=>updateMods(others);
  head.append(el("small",pool.length?(prefix?"Префикс":"Суффикс"):"Вне доступных тиров"));
  if(pool.length)head.append(tiers);
  head.append(remove);card.append(head,el("div",m?modText(m,cm.values):cm.id,"modLine"));
  const row=el("div","","modVals");
  if(pool.length)m.rolls.forEach(({min,max},k)=>{
   if(min===max)return;
   const input=el("input");Object.assign(input,{type:"number",min,max,value:cm.values[k],step:1});
   input.setAttribute("aria-label","Значение "+(k+1)+" от "+min+" до "+max);
   input.onchange=()=>{
    if(!input.value||!input.checkValidity()){input.value=cm.values[k];flash("Допустимо от "+min+" до "+max);return}
    cm.values[k]=+input.value;save();card.querySelector(".modLine").textContent=modText(m,cm.values);renderSlots();renderOverview();
   };
   row.append(el("small",min+"–"+max),input);
  });
  card.append(row);box.append(card);
 });
 $("#modLimit").textContent="Префиксы "+pre+"/3 · суффиксы "+(cur.length-pre)+"/3";
}
function renderModList(){
 const box=$("#modList"),cur=B().items[MODSLOT].mods||[],q=$("#modFind").value.trim().toLowerCase();
 box.replaceChildren();
 for(const group of modGroups){
  const pool=group.filter(t=>availableTier(t,cur));if(!pool.length)continue;
  const {m,id}=pool[0],label=m.stats.join(" · ").replace(rangeRE,"#").replace(/\d+(?:\.\d+)?/g,"#");
  if((MODFILT!=="all"&&m.generationType!==MODFILT)||!label.toLowerCase().includes(q))continue;
  const row=el("button","","modOpt");
  row.append(el("span",label,"moTxt"),el("small",(m.generationType==="Prefix"?"Префикс":"Суффикс")+" · тиров "+pool.length));
  row.onclick=()=>updateMods([...cur,{id,values:m.rolls.map(x=>x.max)}]);box.append(row);
 }
 if(!box.childElementCount)box.append(el("small","Нет подходящих свойств."));
}
