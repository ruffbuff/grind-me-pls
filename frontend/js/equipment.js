// ---------- Снаряжение ----------
const SLOT_POS={"Weapon 1":["1","1 / span 3"],"Helmet":["3","1"],"Body Armour":["3","2 / span 2"],"Amulet":["4","2"],"Ring 1":["2","3"],"Ring 2":["4","3"],"Gloves":["1 / span 2","4"],"Belt":["3","4"],"Boots":["4 / span 2","4"],"Weapon 2":["1","1 / span 3"],"Offhand 1":["5","1 / span 3"],"Offhand 2":["5","1 / span 3"]};
const SLOT_RU={"Helmet":"Шлем","Amulet":"Амулет","Body Armour":"Броня","Weapon 1":"Оружие 1","Weapon 2":"Оружие 2","Offhand 1":"Вторая рука 1","Offhand 2":"Вторая рука 2","Ring 1":"Кольцо 1","Ring 2":"Кольцо 2","Belt":"Пояс","Gloves":"Перчатки","Boots":"Ботинки"};
const WEAPON_CLS=["One Hand Sword","Two Hand Sword","One Hand Axe","Two Hand Axe","One Hand Mace","Two Hand Mace","Spear","Claw","Dagger","Warstaff","Quarterstaff","Trap","Talisman","Flail","Wand","Staff","Bow","Crossbow","Sceptre","Mace","Sword"];
const OFF_CLS=["Tower Shield","Crest Shield","TowerShield","Targe","CrestShield","Buckler","Focus","Shield","Focii","Quiver"];
const SLOT_CLS={"Helmet":["Helmet"],"Body Armour":["Body Armour"],"Gloves":["Gloves"],"Boots":["Boots"],"Amulet":["Amulet"],"Ring 1":["Ring"],"Ring 2":["Ring"],"Belt":["Belt"],"Weapon 1":WEAPON_CLS,"Weapon 2":WEAPON_CLS,"Offhand 1":OFF_CLS,"Offhand 2":OFF_CLS};
const SRC_RU={maxroll:"Maxroll",guide:"Mobalytics (ссылка)",bp:"Build Planner",pob:"Path of Building",json:"файл JSON"};
// Build sections as one list: each row says what is there and opens its tab. The source sits in the cover kicker.
const plural=(n,one,few,many)=>{const m=n%10,h=n%100;return `${n} ${m===1&&h!==11?one:m>=2&&m<=4&&(h<12||h>14)?few:many}`};
function renderSumChips(b,items,lines,t){const box=$("#sumOut");box.textContent="";
 const extra=Object.keys(b.items||{}).filter(k=>/^(Flask|Charm)/.test(k)&&b.items[k]).length;
 const row=(title,val,tab)=>{const r=el("button","","sumRow");r.type="button";r.append(icon(tab),el("span",title,"sumT"),el("span",val,"sumV"));r.onclick=()=>{GEM_VAR=-1;setTab(tab)};box.append(r)};
 row("Снаряжение",`${items} из ${curSlots(b).length} слотов`+(extra?`, фласки и чармы: ${extra}`:""),"slots");
 row("Дерево",!TREE?"дерево не загружено":t?`${plural(t.main,"очко","очка","очков")}: основа ${t.base}, набор I ${t.set1}, набор II ${t.set2}`+(t.asc?`; асцендант ${t.asc}`:""):"класс не выбран","tree");
 row("Камни",lines?plural(lines,"сетап","сетапа","сетапов"):"пусто","gems");
 if(b.stages&&b.stages.length)row("Прокачка",plural(b.stages.length,"этап","этапа","этапов"),"stages");
 row("Заметки",b.notes?plural(b.notes.trim().split(/\n+/).length,"строка","строки","строк"):"пусто","notes")}
// Фласки (5) и чармы (3): отдельные ряды под раскладкой; список выбора берётся из item-assets (локальные данные)
const FLASK_SLOTS=[1,2].map(n=>`Flask ${n}`),CHARM_SLOTS=[1,2,3].map(n=>`Charm ${n}`);
FLASK_SLOTS.forEach((x,i)=>{SLOT_RU[x]="Фласка "+(i+1);SLOT_CLS[x]=["Flask"]});CHARM_SLOTS.forEach((x,i)=>{SLOT_RU[x]="Чарм "+(i+1);SLOT_CLS[x]=["Charm"]});
const isItemSlot=x=>FLASK_SLOTS.includes(x)||CHARM_SLOTS.includes(x);
function itemPool(cls){if(!ITEMDATA)return[];return Object.entries(ITEMDATA.items).filter(([,v])=>cls.includes(v.classLabel||v.itemClass)).map(([n,v])=>({name:n,cls:v.classLabel||v.itemClass,unique:v.rarity==="unique",img:IMG+v.icon+"?format=png"}))}
// Тултип предмета без текста (выбран из списка): базовые строки игры, без модов, только для обычных предметов
// What a slot item is in the data: a unique or a base by its name, a rare by its base line,
// a magic item by the base inside its name ("Investigator's Amethyst Charm of the Surgeon" -> "Amethyst Charm")
let NAMEIDX=null;
function nameIndex(){const n=DB.length+(ITEMDATA?Object.keys(ITEMDATA.items).length:0);if(NAMEIDX&&NAMEIDX.n===n)return NAMEIDX;
 const db=new Map();for(const d of DB)if(!db.has(d.name)||d.unique)db.set(d.name,d);
 const names=[...new Set([...DB.map(d=>d.name),...(ITEMDATA?Object.keys(ITEMDATA.items):[])])].sort((a,b)=>b.length-a.length);
 return NAMEIDX={n,db,names,magic:new Map()}}
function baseOfName(name){const ix=nameIndex();if(!name)return null;if(ix.db.has(name)||(ITEMDATA&&ITEMDATA.items[name]))return name;
 if(!ix.magic.has(name))ix.magic.set(name,ix.names.find(n=>n.length>3&&name.includes(n))||null);return ix.magic.get(name)}
function itemKeys(it){if(!it)return[];const k=[it.name,it.base];if(it.text){const p=parseItem(it.text);k.push(p.base,p.name)}
 return [...new Set(k.filter(Boolean))]}
function dbItem(it){const ix=nameIndex();for(const k of itemKeys(it)){const d=ix.db.get(k)||ix.db.get(baseOfName(k));if(d)return d}return null}
function dataItem(it){if(!ITEMDATA)return null;for(const k of itemKeys(it)){const v=ITEMDATA.items[k]||ITEMDATA.items[baseOfName(k)];if(v)return v}return null}
function baseTip(it){if(!it||!TT||!ITEMDATA)return null;const v=ITEMDATA.items[it.name];if(!v||v.rarity!=="normal")return null;
 return gameTip({kind:"item",name:it.name,item:v,mods:ITEMDATA.mods,descriptions:ITEMDATA.desc,rarity:"normal"})}
// Фласки и чармы в той же сетке, что и экипировка (как на Maxroll): флаконы по бокам ряда, чармы между ними, ещё три фласки ниже
const FLASK_POS={"Flask 1":["1","5"],"Charm 1":["2","5"],"Charm 2":["3","5"],"Charm 3":["4","5"],"Flask 2":["5","5"]};
function renderFlaskRow(b,g,RO){
 FLASK_SLOTS.concat(CHARM_SLOTS).forEach(x=>{const it=RO?null:b.items[x];const v=it?dataItem(it):null;
  const c=el("button","","pslot fcCard"+(it?" filled":"")+(v&&v.rarity==="unique"?" unique":""));c.style.gridColumn=FLASK_POS[x][0];c.style.gridRow=FLASK_POS[x][1];
  c.append(el("small",SLOT_RU[x],"plbl"));
  if(v&&v.icon){const im=pic(IMG+v.icon+"?format=png");
   // Flask art holds three fill states side by side: show the first one
   if(FLASK_SLOTS.includes(x))im.addEventListener("load",()=>{if(im.naturalWidth>im.naturalHeight*1.5){im.style.aspectRatio=`${im.naturalWidth/3} / ${im.naturalHeight}`;im.style.objectFit="cover";im.style.objectPosition="0 0"}});
   c.append(im)}
  c.append(el("span",it?it.name:"Пусто","pname"));
  if(!RO){c.onclick=()=>openPicker(x);c.onmouseenter=e=>showSlotTip(x,e.clientX,e.clientY);c.onmousemove=e=>positionTip(e.clientX,e.clientY);c.onmouseleave=hideTip}
  g.append(c)})}
// Переключатель набора оружия 1/2: активный набор хранится в билде (b.wset)
function renderWsetBar(b){const box=$("#wsetBar");if(!box)return;box.textContent="";
 const grp=el("div","","wsGrp");grp.append(el("span","Набор оружия:","wsLbl"));
 [1,2].forEach(n=>{const x=el("button",n===1?"I":"II","wsBtn"+(wsOf(b)===n?" on":""));x.title=`Набор ${n}: оружие и вторая рука`;
  x.onclick=()=>{b.wset=n;delete b.wsW;delete b.wsO;save();renderSlots();renderOverview()};grp.append(x)});box.append(grp)}
function renderSlots(){const g=$("#slots");g.textContent="";const b=B();if(GEM_VAR>=(b.variants||[]).length)GEM_VAR=-1;stageSwitch($("#slotStage"),renderSlots);renderWsetBar(b);const RO=GEM_VAR>=0&&b.source!=="pob",HINTS=curHints();
 const itemCount=Object.keys(b.items||{}).length,hints=Object.keys(b.slotHints||{}).length;
 $("#eqNote").textContent=itemCount?`В билде ${itemCount} предм. Нажмите на слот, чтобы заменить.`:(b.source==="bp"?`Файл Build Planner не содержит предметов. ${hints?"Подсказки из файла показаны в слотах.":""} Добавьте предметы вручную или вставьте из игры.`:"Предметов в билде нет. Выберите предмет в слоте или вставьте из игры.");
 curSlots(b).forEach(s=>{const it=RO?null:b.items[s];const found=it?dbItem(it):null;
  const c=el("button","","pslot"+(it?" filled":"")+(found&&found.unique?" unique":"")+(["Amulet","Ring 1","Ring 2"].includes(s)?" narrow":""));c.style.gridColumn=SLOT_POS[s][0];c.style.gridRow=SLOT_POS[s][1];
  c.append(el("small",SLOT_RU[s],"plbl"));
  const hint=HINTS[s];
  const hintName=hint?(hint.name||"").toLowerCase():"";
  const hintItem=!found&&hintName?dbItem({name:hint.name}):null;
  if(found)c.append(pic(found.img));else if(hintItem)c.append(pic(hintItem.img));
  c.append(el("span",it?it.name:(hint&&hint.name?hint.name:"Пусто"),"pname"+(!it&&hint?" hintname":"")));
  c.onclick=e=>{if(!RO){if(e.shiftKey&&it)askSlot(s,it);else openPicker(s)}};
  if(it)c.title="Shift + клик — обсудить предмет";
  c.onmouseenter=e=>showSlotTip(s,e.clientX,e.clientY);
  c.onmousemove=e=>positionTip(e.clientX,e.clientY);
  c.onmouseleave=hideTip;
  g.append(c)});
 renderFlaskRow(b,g,RO);
 $("#db").textContent="Shift + клик по предмету — обсудить с агентом. Клик — заменить или вставить из игры."}
let slot="";
// Подробности слота при наведении: как в игре — название, тип, строки эффектов
function showSlotTip(s,x,y){const it=GEM_VAR>=0&&B().source!=="pob"?null:B().items[s],hint=curHints()[s];
 if(!TIP){TIP=el("div","","tip");TIP.hidden=true;document.body.append(TIP)}
 const gt=it?.plannerStats?null:itemTip(it)||(!it?hintTip(s):baseTip(it));if(gt){TIP.textContent="";TIP.className="tip poe gtip";renderTT(TIP,gt);TIP.append(el("div",it?"Клик — заменить предмет":"Подсказка из файла билда. Клик — выбрать предмет","ts"));TIP.hidden=false;positionTip(x,y);return}
 TIP.textContent="";TIP.className="tip poe slottip";
 const db=it?dbItem(it):null;
 const name=it?it.name:(hint&&hint.name?hint.name:"Пусто");
 TIP.append(el("div",name,"tn"));
 const uv=it?dataItem(it):null;
 TIP.append(el("div",[SLOT_RU[s],uv&&uv.category?uv.category:(db?db.cls:""),(db&&db.unique)||(uv&&uv.rarity==="unique")?"уникальный":""].filter(Boolean).join(" · "),"tk"));
 if(uv&&uv.flavourText&&uv.flavourText.length)uv.flavourText.forEach(f=>TIP.append(el("div",f,"tflav")));
 if(db&&db.unique&&!uv)TIP.append(el("div","Моды этого уникала пока не распознаны по данным: показано только название и класс.","ts"));
 const lines=it?.plannerStats?plannerLines(it).map(l=>l.label+" · "+l.value):it&&it.text?parseItem(it.text).mods:(hint&&hint.text?hint.text.split("\n").map(x=>x.trim()).filter(Boolean):[]);
 if(lines.length){const body=el("div","","tbody");lines.forEach(l=>body.append(el("div",l)));TIP.append(body)}
 TIP.append(el("div",it?"Клик — заменить предмет":(hint?"Подсказка из файла билда. Клик — выбрать предмет":"Клик — выбрать предмет"),"ts"));
 TIP.hidden=false;positionTip(x,y)}
function openPicker(s){slot=s;$("#modBtn").hidden=!B().items[s];$("#slotName").textContent=`${SLOT_RU[s]} · ${s}`;$("#find").value="";$("#pickFilter").value="all";$("#paste").value="";renderPicker();$("#pickDlg").showModal();$("#find").focus()}
function renderPicker(){const box=$("#found");box.textContent="";
 const q=$("#find").value.trim().toLowerCase(),f=$("#pickFilter").value,cls=SLOT_CLS[slot]||[];
 const list=slotPool(cls).filter(d=>cls.includes(d.cls)&&(f==="all"||(f==="unique"?d.unique:!d.unique))&&(!q||d.name.toLowerCase().includes(q)))
  .sort((a,b)=>(b.unique-a.unique)||a.name.localeCompare(b.name));
 $("#pickCount").textContent="";if(!list.length){box.append(el("small","Ничего не найдено. Попробуйте другое название или вставьте предмет из игры."));return}
 list.forEach(d=>{const c=el("button","","pickcard"+(d.unique?" unique":""));
  c.append(pic(d.img),el("span",d.name),el("small",d.unique?"уникальный":d.cls));c.onclick=()=>putItem({name:d.name,rarity:d.unique?"Unique":"Normal"});box.append(c)});
 $("#pickCount").textContent=list.length+" предметов"}
$("#find").oninput=renderPicker;$("#pickFilter").onchange=renderPicker;
const putItem=it=>{if(it)B().items[slot]=it;else delete B().items[slot];save();renderSlots();renderOverview();$("#pickDlg").close()};
$("#usePaste").onclick=()=>{const v=$("#paste").value.trim();if(v){const it=parseItem(v);putItem({name:it.name,text:v,ilvl:it.ilvl,rarity:it.rarity})}};
$("#clear").onclick=()=>putItem();$("#close").onclick=()=>$("#pickDlg").close();
function slotPool(cls){
 const list=DB.filter(d=>cls.includes(d.cls)),seen=new Set(list.map(d=>d.name));
 for(const [name,v] of Object.entries(ITEMDATA?.items||{})){
  const type=[v.classLabel,v.itemClass].find(x=>cls.includes(x));
  if(!type||seen.has(name))continue;
  list.push({name,cls:type,unique:v.rarity==="unique",img:v.icon?IMG+v.icon+"?format=png":""});seen.add(name);
 }
 return list;
}
