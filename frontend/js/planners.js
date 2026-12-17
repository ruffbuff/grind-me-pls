// Public links only. Guide references do not describe the player's equipment.
const GUIDE_LINKS=[
 [
  "Cold Disciple of Varashta · Frozen Popcorn",
  "https://mobalytics.gg/poe-2/builds/camaroni-n-cheese-navira-s-frozen-popcorn?ws-ngf5-f7d82102-7e77-4a44-ad24-33b67e8ae7bf=activeVariantId%2Cf5edf35d-544a-4d5b-a8ee-5a0a39eb7c32"
 ],
 [
  "Shadow · Leveling",
  "https://mobalytics.gg/poe-2/builds/shadow-league-starter-leveling-guide"
 ],
 [
  "EDC Blackflame Infernalist",
  "https://mobalytics.gg/poe-2/builds/edc-blackflame-infernalist-league-starter-to-endgame"
 ],
 [
  "Chaos Trapper Chayula",
  "https://mobalytics.gg/poe-2/builds/chaos-trapper-chayula-league-starter"
 ],
 [
  "Cyclone Duelist",
  "https://mobalytics.gg/poe-2/builds/cyclone-duelist-build-leveling-starter"
 ],
 [
  "Minion Army Lich",
  "https://maxroll.gg/poe2/planner/56dw80q4"
 ],
 [
  "Earthshatter Titan",
  "https://maxroll.gg/poe2/planner/8k3mqg02"
 ],
 [
  "Storm Shaman",
  "https://maxroll.gg/poe2/planner/bf605h02"
 ]
];
function plannerLink(raw){
 const s=raw.trim().replace(/^https\\:/,'https:').replace(/active\s+VariantId/,'activeVariantId');
 if(!/^(?:https?:\/\/)?(?:www\.)?(?:mobalytics\.gg|maxroll\.gg)\//i.test(s))return null;
 const u=new URL(/^https?:/i.test(s)?s:'https://'+s);
 if(u.username||u.password||u.port)throw Error('Некорректная ссылка');
 u.protocol='https:';u.hostname=u.hostname.replace(/^www\./,'');
 const path=u.pathname.replace(/\/$/,'');
 if(u.hostname==='maxroll.gg'&&/^\/poe2\/planner\/[\w-]+$/.test(path))return {type:'maxroll',url:u.href};
 if(u.hostname==='mobalytics.gg'&&/^\/poe-2\/builds\/[\w-]+$/.test(path)){
  const name=GUIDE_LINKS.find(([,link])=>new URL(link).pathname===path)?.[0]||path.split('/').pop().replaceAll('-',' ');
  return {type:'guide',url:u.href,name};
 }
 if(u.hostname==='mobalytics.gg')throw Error('Нужна ссылка на гайд PoE 2');
 return null;
}
function decodePlanner(html){
 // Read JSON strings only. Never execute embedded page scripts.
 const start=html.indexOf('"poe2-planner-by-id":');
 if(start<0)throw Error('Maxroll не вернул данные планировщика');
 const part=html.slice(start);
 function field(key){
  const pos=part.indexOf('"'+key+'":');
  if(pos<0)throw Error('Нет поля Maxroll '+key);
  const s=part.slice(pos+key.length+3).trimStart();
  if(s[0]==='"')for(let i=1;i<s.length;i++){
   if(s[i]==='\\')i++;
   else if(s[i]==='"')return JSON.parse(s.slice(0,i+1));
  }
  throw Error('Повреждено поле Maxroll '+key);
 }
 const d=JSON.parse(field('data'));
 if(!Array.isArray(d?.profiles)||!d.profiles.length)throw Error('В планировщике нет профилей');
 return {...d,title:field('name')};
}
function plannerTree(history,nodes){
 const ids=new Set(),ws={};
 function add(x){const id=String(x?.id??x);if(!/^\d+$/.test(id))throw Error('Неизвестный формат узла Maxroll');
  ids.add(id);if([1,2,3].includes(x.set))ws[id]=x.set;else delete ws[id]}
 for(const x of history){
  if(x?.remove||x?.add){
   for(const v of x.remove||[]){const id=String(v.id??v);ids.delete(id);delete ws[id]}
   for(const v of x.add||[])add(v);
  }else add(x);
 }
 const found=[...ids].filter(id=>nodes[id]);
 for(const id in ws)if(!nodes[id])delete ws[id];
 return {nodes:found,ws,skipped:ids.size-found.length};
}
function maxrollBuild(d,index,step,link,group,bases){
 const p=d.profiles[index],b=blank(d.title+' · '+p.name,group);
 const c=CLS_JSON.find(c=>c.ascendancies.some(a=>a.internalId===p.ascendancy));
 if(!c)throw Error('Не найден класс Maxroll для '+p.ascendancy);
 const asc=c.ascendancies.find(a=>a.internalId===p.ascendancy);
 const t=plannerTree(p.passives.variants[p.passives.active??0].history,TREE.nodes);
 b.source='maxroll';b.link=link;b.level=p.level;b.pobSkipped=t.skipped;
 Object.assign(b.tree,{cls:c.id,asc:asc.id,nodes:t.nodes,ws:t.ws});
 const setup=p.skills.steps[step];
 b.gems=setup.skills.map(s=>s.gems.filter(Boolean).map(g=>{
  const id=segOf(g.id);return GEMDATA?.gems[id]?.name||GEMSEG2NAME[id]||id;
 }).join(' + ')).filter(Boolean).join('\n');
 const slots={Helm:'Helmet',BodyArmour:'Body Armour',Weapon:'Weapon 1',Weapon2:'Weapon 2',Offhand:'Offhand 1',Offhand2:'Offhand 2',Ring:'Ring 1',Ring2:'Ring 2'};
 for(const [key,id] of Object.entries(p.equipment.variants[p.equipment.active??0].items)){
  const slot=Object.hasOwn(slots,key)?slots[key]:key.replace(/^(Flask|Charm)(\d)$/,'$1 $2');
  const it=d.items[id];if(!it||!ALL_SLOTS.includes(slot)&&!/^(Flask|Charm) [123]$/.test(slot))continue;
  const base=bases[it.base]?.name||segOf(it.base);
  const name=it.rarity==='unique'&&it.name?it.name:base;
  b.items[slot]={name,ilvl:it.ilvl,rarity:it.rarity,text:'',plannerBase:base,plannerStats:it.stats};
 }
 b.notes='Maxroll · '+p.name+' · '+(setup.name||'Камни')+'. Предметы показаны по базе или уникальному имени. Моды сохранены как данные Maxroll, без пересчёта. Выбор атрибутов и самоцветы дерева не перенесены.';
 return b;
}
let pendingPlanner=null;
function resetPlanner(){
 pendingPlanner=null;$('#plannerOptions').hidden=true;$('#guideText').hidden=true;
 $('#impGo').textContent='Импортировать';$('#impStatus').textContent='';
}
function fillPlannerSelect(id,rows,active){
 const select=$(id);select.replaceChildren(...rows.map((p,i)=>new Option(p.name||String(i+1),String(i))));
 select.selectedIndex=rows[active]?Number(active):0;
}
function plannerSteps(){
 const s=pendingPlanner.profiles[$('#plannerProfile').value].skills;
 fillPlannerSelect('#plannerStep',s.steps,s.step);
}
async function importLinkOrCode(raw,group){
 const link=plannerLink(raw);
 if(!link)return importPoB(raw,group);
 if(link.type==='guide'){
  const b=blank(link.name,group);b.source='guide';b.link=link.url;b.notes=$('#guideText').value.trim();return b;
 }
 if(!TAURI)throw Error('Для Maxroll нужен десктопный режим');
 if(!pendingPlanner){
  const d=decodePlanner(await invoke('fetch_pob',{link:link.url}));
  pendingPlanner=d;fillPlannerSelect('#plannerProfile',d.profiles,d.activeProfile);plannerSteps();
  $('#plannerOptions').hidden=false;$('#impStatus').textContent='Выберите профиль и камни. Дерево и вещи берутся из активных наборов профиля. Атрибуты и самоцветы дерева не переносятся.';
  $('#impGo').textContent='Добавить профиль';return null;
 }
 await Promise.all([TREE||loadTreeBundle(),loadGemData()]);
 const bases=await timeout(fetchJSON("base_items"),10000).catch(()=>({}));
 return maxrollBuild(pendingPlanner,$('#plannerProfile').value,$('#plannerStep').value,link.url,group,bases);
}
function initPlannerLinks(){
 const select=$('#guideLinks');
 GUIDE_LINKS.forEach(([name,url])=>select.add(new Option((url.includes('maxroll.gg')?'Maxroll · ':'Mobalytics · ')+name,url)));
 select.onchange=()=>{$('#pobCode').value=select.value;updatePlannerInput()};
 $('#pobCode').oninput=()=>{select.value='';updatePlannerInput()};
 $('#plannerProfile').onchange=plannerSteps;
}
function updatePlannerInput(){
 resetPlanner();$('#guideText').value='';
 try{const link=plannerLink($('#pobCode').value);
 if(link?.type==='guide'){
  $('#guideText').hidden=false;$('#impGo').textContent='Сохранить гайд';
  $('#impStatus').textContent='Сохраним ссылку с вариантом и ваш текст. Дерево, камни и вещи с сайта не загружаются.';
 }else if(link)$('#impGo').textContent='Загрузить профили';
 }catch(e){$('#impStatus').textContent=e.message}
}
initPlannerLinks();
