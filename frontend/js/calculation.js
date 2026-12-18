// Path of Building Community PoE2 v0.26.0. Preserve original XML separately from the editable projection.
const POB_CLASS={Witch:1,Ranger:2,Duelist:3,Shadow:4,Warrior:6,Sorceress:7,Huntress:8,Mercenary:9,Monk:10,Druid:11};
const xmlEscape=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
function pobInput(b,skill=1,level=20){
 const t=b.tree,c=CLS_JSON.find(x=>x.id===t.cls),a=c?.ascendancies.find(x=>x.id===t.asc);
 if(!POB_CLASS[c?.name])throw Error("Выберите класс в дереве");
 const nodes=t.nodes.filter(x=>/^\d+$/.test(x)),xml=[],slots=[],missing=[];
 for(const [key,slot] of Object.entries(POB_SLOT_MAP)){
  const it=b.items[slot];if(!it)continue;
  const p=it.text?parseItem(it.text):null;
  const rarity=(p?.rarity||it.rarity||"Normal").toUpperCase(),name=p?.name||it.name,base=p?.base||it.plannerBase||name;
  if(!/^(NORMAL|MAGIC|RARE|UNIQUE)$/.test(rarity)||/[а-яё]/i.test(base)){missing.push(slot);continue}
  const rare=rarity==="RARE"||rarity==="UNIQUE";
  if(rarity==="UNIQUE"&&name===base&&!p){missing.push(slot);continue}
  const mods=[...(p?.mods||[]).filter(x=>! /^(Armour|Energy Shield|Evasion Rating|Physical Damage|Attacks per Second|Critical Hit Chance|Elemental Damage|Quality|Requirements|[A-Za-z]+):/i.test(x)).map(x=>x.replace(/ \((implicit|crafted|rune|enchant|fractured)\)$/i,""))];
  for(const m of it.mods||[]){const d=ITEMDATA?.mods[m.id];if(d)mods.push(modText(d,m.values))}
  if(it.plannerStats){
   const lines=plannerLines(it),label={life:"to maximum Life",mana:"to maximum Mana",str:"to Strength",dex:"to Dexterity",int:"to Intelligence",fire:"% to Fire Resistance",cold:"% to Cold Resistance",lightning:"% to Lightning Resistance",chaos:"% to Chaos Resistance",elements:"% to all Elemental Resistances",attributes:"to all Attributes"};
   for(const l of lines)if(label[l.key])mods.push((l.value>=0?"+":"")+l.value+(label[l.key].startsWith("%")?"":" ")+label[l.key]);
   if(lines.some(l=>!label[l.key]))missing.push(slot+" (часть модов)");
  }
  const lines=["Rarity: "+rarity,...(rare?[name===base?"Helper Item":name,base]:[base]),"Item Level: "+(it.ilvl||80),"Implicits: 0",...mods];
  const id=xml.length+1;xml.push('<Item id="'+id+'">'+xmlEscape(lines.join("\n"))+'</Item>');slots.push('<Slot name="'+xmlEscape(key)+'" itemId="'+id+'"/>');
 }
 const groups=(b.gems||"").split("\n").filter(x=>x.trim()).map((line,i)=>'<Skill enabled="true" includeInFullDPS="'+(i===skill-1)+'">'+line.split("+").map(x=>x.trim()).filter(Boolean).map(n=>'<Gem nameSpec="'+xmlEscape(n)+'" level="'+level+'" quality="0" enabled="true"/>').join("")+'</Skill>').join("");
 const ws=[1,2,3].map(i=>'<WeaponSet'+i+' nodes="'+nodes.filter(id=>t.ws?.[id]===i).join(",")+'"/>').join("");
 const attrs=["str","dex","int"].map(k=>k+'Nodes="'+nodes.filter(id=>t.attr?.[id]===k).join(",")+'"').join(" ");
 const variants=nodes.filter(id=>Number.isInteger(t.variants?.[id])).map(id=>'<VariantOverride nodeId="'+id+'" effectId="'+t.variants[id]+'"/>').join("");
 const spec='<Spec treeVersion="1_0" classInternalId="'+POB_CLASS[c.name]+'" ascendancyInternalId="'+xmlEscape(a?.internalId)+'" nodes="'+nodes.join(",")+'">'+ws+'<Overrides><AttributeOverride '+attrs+'/>'+variants+'</Overrides></Spec>';
 return {xml:hubInput(t)+'<PathOfBuilding2><Build targetVersion="0_1" className="'+xmlEscape(c.name)+'" level="'+Math.min(100,Math.max(1,+b.level||1))+'" characterLevelAutoMode="false" mainSocketGroup="'+skill+'"/><Tree activeSpec="1">'+spec+'</Tree><Items activeItemSet="1" weaponSet="'+wsOf(b)+'">'+xml.join("")+'<ItemSet id="1" weaponSet="'+wsOf(b)+'">'+slots.join("")+'</ItemSet></Items><Skills activeSkillSet="1"><SkillSet id="1">'+groups+'</SkillSet></Skills></PathOfBuilding2>',missing,items:xml.length};
}
let engineRun=0;
function setupCalculation(){
 engineRun++;const b=B(),mode=$("#calcMode"),skill=$("#calcSkill");
 $("#calcName").textContent=b.name;$("#calcResult").replaceChildren();$("#runCalc").disabled=false;
 mode.replaceChildren(new Option("Текущий билд","current"));if(b.pobXml){mode.add(new Option("Оригинал PoB","original"));mode.value="original"}
 const lines=(b.gems||"").split("\n").filter(x=>x.trim());skill.replaceChildren(...(lines.length?lines:["Базовая атака"]).map((x,i)=>new Option(x.split("+")[0],i+1)));
 mode.onchange=()=>{const orig=mode.value==="original";skill.disabled=$("#calcLevel").disabled=orig;
 $("#calcHint").textContent=orig?"Исходный XML с экипировкой, уровнями, условиями и навыками автора. Правки в Helper здесь не учитываются.":"Уровень персонажа "+(b.level||"1 (не указан)")+" · комплект "+wsOf(b)+" · "+(b.tree.hubManual?"награды из центра":"награды PoB по умолчанию")+" · качество камней 0%. Используются известные моды, пассивы и стандартные условия PoB. Для полного импорта выберите оригинал PoB.";$("#calcResult").replaceChildren()};
 mode.onchange();skill.onchange=$("#calcLevel").onchange=()=>{$("#calcResult").replaceChildren()};
}
$("#calcJump").onclick=()=>{S.tool="pob";setView("tools")};
$("#runCalc").onclick=async()=>{
 const b=B(),box=$("#calcResult"),btn=$("#runCalc"),id=++engineRun;
 btn.disabled=true;box.textContent="Path of Building рассчитывает характеристики…";
 try{
  if(!TAURI)throw Error("Запустите десктопную сборку с папкой engine");
  const original=$("#calcMode").value==="original",level=Math.min(40,Math.max(1,Math.trunc(+$("#calcLevel").value)||20));
  const input=original?{xml:b.pobXml,missing:[]}:pobInput(b,+$("#calcSkill").value,level);
  const r=await invoke("calculate_pob",{xml:input.xml});if(id!==engineRun||b!==B())return;
  if(!original&&r.manualHub!==!!b.tree.hubManual)throw Error("Нужен движок 0.9.0");
  box.replaceChildren(el("h3",r.skill+" · уровень "+r.level+" · предметов "+r.items));
  if(!original&&(input.missing.length||r.items<input.items))box.append(el("small","Неполные данные предметов: "+(input.missing.join(", ")||"часть предметов не распознана PoB")));
  if(r.Spirit===1)box.append(el("small","PoB показывает минимум 1 ед. духа. В игре может быть 0."));
  if(r.skill==="Punch"&&b.gems)box.append(el("small","PoB выбрал базовую атаку. Проверьте основное умение, оружие и уровень камней."));
  for(const [title,fields] of [["Защита",{Life:"Здоровье",Mana:"Мана",EnergyShield:"Энергетический щит",Spirit:"Дух",Armour:"Броня",Evasion:"Уклонение",BlockChance:"Блок %",TotalEHP:"Эффективное здоровье",PhysicalMaximumHitTaken:"Макс. физический удар"}],["Сопротивления и атрибуты",{FireResist:"Огонь %",ColdResist:"Холод %",LightningResist:"Молния %",ChaosResist:"Хаос %",Str:"Сила",Dex:"Ловкость",Int:"Интеллект"}],["Урон",{CombinedDPS:"Суммарный DPS умения",FullDPS:"Full DPS",AverageDamage:"Средний удар",Speed:"Действий в секунду",CritChance:"Крит. шанс %",TotalDPS:"DPS ударов"}]]){
   const group=el("div","","calcGroup");for(const [k,name] of Object.entries(fields))if(Number.isFinite(r[k])){
    const tile=el("div","","bonusTile");tile.append(el("small",name),el("b",r[k].toLocaleString("ru",{maximumFractionDigits:2})));group.append(tile)
   }
   box.append(el("h3",title),group);
  }
  box.append(el("small","Path of Building Community · PoE2 0.26.0. Full DPS учитывает только отмеченные группы."));
 }catch(e){if(id===engineRun)box.textContent=String(e.message||e)}finally{if(id===engineRun)btn.disabled=false}
};
