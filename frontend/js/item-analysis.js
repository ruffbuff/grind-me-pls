// Static item and tree bonuses. Do not mix in conditional modifiers or base character values.
const BONUS_KEYS={
 life:'Здоровье',mana:'Мана',str:'Сила',dex:'Ловкость',int:'Интеллект',
 fire:'Огонь %',cold:'Холод %',lightning:'Молния %',chaos:'Хаос %',spirit:'Дух'
};
const PLANNER_KEYS={base_maximum_life:'life',base_maximum_mana:'mana',additional_strength:'str',additional_dexterity:'dex',additional_intelligence:'int','base_fire_damage_resistance_%':'fire','base_cold_damage_resistance_%':'cold','base_lightning_damage_resistance_%':'lightning','base_chaos_damage_resistance_%':'chaos','base_resist_all_elements_%':'elements',additional_all_attributes:'attributes'};
function addBonus(out,key,n){
 if(!Number.isFinite(n))return;
 const keys=key==='elements'?['fire','cold','lightning']:key==='attributes'?['str','dex','int']:[key];
 for(const k of keys)if(Object.hasOwn(BONUS_KEYS,k))out[k]=(out[k]||0)+n;
}
function readBonus(out,line){
 const text=line.trim().replace(/\s+\((implicit|crafted|enchant|rune|fractured|неявное)\)$/i,'').toLowerCase();
 const m=text.match(/^([+-]?\d+)(%?) (?:to |к )?(.+)$/);
 if(!m)return;
 const key=(m[2]?{
 'fire resistance':'fire','cold resistance':'cold','lightning resistance':'lightning','chaos resistance':'chaos','all elemental resistances':'elements',
 'сопротивлению огню':'fire','сопротивлению холоду':'cold','сопротивлению молнии':'lightning','сопротивлению хаосу':'chaos','всем сопротивлениям стихиям':'elements'
 }:{'maximum life':'life','maximum mana':'mana','strength':'str','dexterity':'dex','intelligence':'int','all attributes':'attributes','spirit':'spirit',
 'максимуму здоровья':'life','максимуму маны':'mana','силе':'str','ловкости':'dex','интеллекту':'int','всем характеристикам':'attributes','духу':'spirit'})[m[3]];
 if(key)addBonus(out,key,+m[1]);
}
function plannerLines(it){
 const result=[];
 for(const [source,stats] of Object.entries(it?.plannerStats||{})){
  for(const [id,value] of Object.entries(stats||{})){
   const k=PLANNER_KEYS[id],label=BONUS_KEYS[k]||({elements:"Все стихии %",attributes:"Все характеристики"})[k]||id.replaceAll("_"," ");
   result.push({source,key:k,value,label});
  }
 }
 return result;
}
function characterBonuses(b){
 const gear={},tree={},unknown=[],set=wsOf(b);
 for(const slot of curSlots(b)){
  const it=b.items[slot];if(!it)continue;
  if(it.text)parseItem(it.text).mods.forEach(line=>readBonus(gear,line));
  else if(it.plannerStats)for(const m of plannerLines(it))addBonus(gear,m.key,m.value);
  else if(it.mods?.length&&ITEMDATA)for(const m of it.mods)modText(ITEMDATA.mods[m.id]||{},m.values).split("\n").forEach(line=>readBonus(gear,line));
  else unknown.push(slot);
 }
 if(TREE&&DATAX&&CORE){
  const t=b.tree,a={allocated:t.nodes.map(Number),ascendId:t.asc||undefined,classId:t.cls,attributeChoices:t.attr||{},variantChoices:t.variants||{},weaponSets:t.ws||{}};
  for(const id of new Set(a.allocated)){
   if([1,2].includes(a.weaponSets[id])&&a.weaponSets[id]!==set)continue;
   const node=CORE.shownNode(DATAX,id,a);
   if(!node||node.isAscendancyStart||node.classesStart?.length)continue;
   for(const line of node.stats.flatMap(s=>s.split('\n')))readBonus(tree,line);
  }
 }
 const total={...gear};for(const [k,v] of Object.entries(tree))addBonus(total,k,v);
 return {set,gear,tree,total,unknown,scope:"Только распознанные безусловные прибавки. Без базовых значений, штрафов, процентов увеличения, бафов и пределов."};
}
function renderBonuses(b){
 const box=$("#bonusSummary"),data=characterBonuses(b);box.replaceChildren();
 box.append(el("h3","Прибавки · комплект "+data.set));
 const grid=el("div","","bonusGrid");
 for(const [key,label] of Object.entries(BONUS_KEYS)){
  if(!Object.hasOwn(data.total,key))continue;
  const tile=el("div","","bonusTile");
  tile.append(el("small",label),el("b",(data.total[key]>0?"+":"")+data.total[key]),el("small","Вещи "+(data.gear[key]||0)+" · дерево "+(data.tree[key]||0)));
  grid.append(tile);
 }
 if(grid.children.length)box.append(grid,el("small",data.scope));
 else box.append(el("small","Добавьте предмет с текстом из игры или выберите пассивы с прибавками к характеристикам."));
 if(data.unknown.length)box.append(el("small","Без текста модов: "+data.unknown.join(", ")));
 for(const slot of curSlots(b)){
  const it=b.items[slot],lines=plannerLines(it);if(!lines.length)continue;
  const disclosure=el("details");disclosure.append(el("summary",slot+" · "+it.name+" · Maxroll"));
  for(const l of lines)disclosure.append(el("div",l.label+" · "+l.value+" ("+l.source+")"));
  box.append(disclosure);
 }
}
function tradeSearch(it,leagueName){
 const unique=/^(unique|уникальн)/i.test(it.rarity);
 const query={status:{option:"online"}};
 if(unique)query.name=it.name;
 else query.type=it.base;
 if(!unique&&/^(rare|редк)/i.test(it.rarity))query.filters={type_filters:{filters:{rarity:{option:"rare"}}}};
 const host=/[а-яё]/i.test(it.rarity)?"ru":"www";
 const url="https://"+host+".pathofexile.com/trade2/search/poe2/"+encodeURIComponent(leagueName)+"?q="+encodeURIComponent(JSON.stringify({query,sort:{price:"asc"}}));
 return {url,what:(unique?"Уникальный предмет · "+it.name:"База · "+it.base)+" · "+leagueName+". Моды и их значения в поиск не входят."};
}
function initTrade(){
 const btn=$("#tradeOpen"),float=$("#tradeFloat"),key=$("#tradeKey"),input=$("#itemPaste");
 function refresh(){
  estimateItem(input.value,league());const item=parseItem(input.value);btn.disabled=!item.rarity||item.name==="Предмет";
  $("#tradeHint").textContent=btn.disabled?"Скопируйте вещь из игры и вставьте её в поле.":tradeSearch(item,league()).what;
 }
 input.addEventListener("input",refresh);refresh();
 btn.onclick=()=>openExternal(tradeSearch(parseItem(input.value),league()).url);
 float.disabled=key.disabled=!TAURI;if(!TAURI)return;
 const show=text=>invoke("show_trade",{text,league:league()}).catch(e=>flash(String(e)));
 float.onclick=()=>show(input.value);
 const enable=async enabled=>{
  try{await invoke("trade_hotkey",{enabled});SET.tradeKey=key.checked=enabled}
  catch(e){key.checked=!!SET.tradeKey&&!enabled;SET.tradeKey=key.checked;$("#tradeKeyInfo").textContent="Горячая клавиша недоступна: "+e}
 };
 window.__TAURI__.event.listen("trade-item",e=>show(e.payload)).then(()=>{if(SET.tradeKey)enable(true)});
 key.onchange=async()=>{await enable(key.checked);saveSettings()};
}

function parseItem(text){const blocks=String(text||"").split(/\n\s*-{4,}\s*\n/).map(b=>b.trim()).filter(Boolean);
 const head=(blocks[0]||"").split("\n").map(s=>s.trim()).filter(Boolean);
 let rarity="",cls="";const nameLines=[];
 for(const l of head){if(/^(?:Item Class|Класс предмета|Класс предметов):/i.test(l))cls=l.replace(/^(?:Item Class|Класс предмета|Класс предметов):\s*/i,"");else if(/^(?:Rarity|Редкость):/i.test(l))rarity=l.replace(/^(?:Rarity|Редкость):\s*/i,"");else nameLines.push(l)}
 const name=nameLines[0]||"Предмет";const base=nameLines[1]||name;
 let ilvl=0;const mods=[];
 for(const b of blocks.slice(1)){for(const l of b.split("\n").map(s=>s.trim()).filter(Boolean)){
  const m=l.match(/^(?:Item Level|Уровень предмета):\s*(\d+)/i);if(m){ilvl=+m[1];continue}
  if(/^(Требования|Гнёзда|Качество|Уровень:|Requires|Sockets|Quality|Stack Size|Level|Limited|Corrupted|Mirrored|Unidentified)/i.test(l))continue;
  mods.push(l)}}
 return{rarity,cls,name,base,ilvl,mods}}
