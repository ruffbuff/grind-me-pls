// Both sides are calculated from the same immutable snapshot of the editable build.
const lab=el("dialog");lab.id="upgradeLab";
lab.innerHTML=`<div class="row"><h2>Проверить улучшение</h2><button id="labClose">Закрыть</button></div>
<div class="labGrid"><section>
<label>Умение<select id="labSkill"></select></label>
<div class="row"><label>Уровень камней<input type="number" id="labLevel" min="1" max="40" value="20"></label>
<label>Противник<select id="labTarget"><option value="Boss">Босс</option><option value="None">Обычный</option><option value="Pinnacle">Вершинный босс</option></select></label></div>
<label>Что проверить<select id="labType"><option value="gear">Замена снаряжения</option><option value="tree">Путь по дереву</option></select></label>
<div id="labGear"><select id="labSlot" aria-label="Слот"></select><textarea id="labItem" rows="6" placeholder="Вставьте предмет из игры на английском или перетащите текст"></textarea>
<label class="inl"><input type="checkbox" id="labPrice">Запросить цену на рынке GGG</label></div>
<div id="labTree" hidden><label>Бюджет очков<select id="labBudget"><option>1</option><option>2</option><option>3</option></select></label>
<small>Проверяем до 10 кратчайших путей на основном дереве. Критерий — DPS выбранного умения. Каждый вариант требует отдельного расчёта.</small></div>
<div class="row"><button id="labRun" class="primary">Сравнить</button><button id="labStop" hidden>Остановить</button></div>
<small id="labStatus" role="status"></small></section>
<section><canvas id="labCanvas" width="1080" height="800" hidden></canvas>
<div id="labExplain">Используется текущий билд, включая правки. У всех камней один уровень и качество 0%. Проверьте класс, уровень персонажа и активный комплект. Оригинальный XML PoB не меняется.</div>
<div id="labActions" hidden><button id="labPNG">Сохранить PNG</button> <button id="labAsk">Обсудить с агентом</button> <button id="labApply" class="primary">Применить путь</button></div></section></div>`;
document.body.append(lab);
let labSeq=0;
function resetLab(){
 labSeq++;$("#labCanvas").hidden=$("#labActions").hidden=$("#labStop").hidden=true;
 $("#labRun").disabled=false;$("#labStatus").textContent="";
 $("#labExplain").textContent="Текущий билд · уровень "+(B().level||1)+" · комплект "+wsOf(B())+" · качество камней 0%. Исходный XML PoB не используется. Расчёт учитывает только распознанные эффекты.";
 $("#labTree").hidden=$("#labType").value!=="tree";$("#labGear").hidden=!$("#labTree").hidden;
}
lab.oninput=resetLab;lab.onclose=resetLab;
$("#labClose").onclick=()=>lab.close();
$("#labStop").onclick=()=>{resetLab();$("#labStatus").textContent="Отменено. Текущий вызов PoB может ещё завершаться."};
$("#labOpen").onclick=()=>{
 $("#labSkill").replaceChildren(...Array.from($("#calcSkill").options,o=>new Option(o.text,o.value)));
 $("#labSkill").value=$("#calcSkill").value;$("#labLevel").value=$("#calcLevel").value;
 $("#labSlot").replaceChildren(...curSlots(B()).map(k=>new Option(SLOT_RU[k]+" · "+(B().items[k]?.name||"пусто"),k)));
 $("#labItem").value="";resetLab();lab.showModal();
};
function passivePaths(b,budget){
 const t=b.tree,start=Number(TREE.starts[t.cls]),allocated=new Set([...t.nodes.map(String),String(start)]);
 const cur={attributeChoices:t.attr||{},variantChoices:t.variants||{},allocated:[...allocated].map(Number),weaponSets:t.ws||{}};
 const graph=CORE.buildTreeGraph(DATAX,start,new Set(cur.allocated)),seen=new Set(allocated),paths=[];
 const limit=+$("#tTotal").value||((DATAX.points?.basic||123)+CORE.passivePointBonus(DATAX,cur.allocated,cur.variantChoices));
 let frontier=[...allocated];
 for(let depth=1;depth<=budget;depth++){
  const next=[];
  for(const from of frontier)for(const id of ADJ.get(from)||[]){
   if(seen.has(id)||TREE.nodes[id]?.a||!TREE.nodes[id])continue;
   seen.add(id);next.push(id);
   const out=CORE.allocationOutcome(DATAX,start,cur,+id,0,graph);
   if(!out?.add?.length||out.add.length>budget||out.remove?.length)continue;
   const path=out.add.map(String);
   if(path.some(x=>allocated.has(x)||!TREE.nodes[x]||TREE.nodes[x].a||TREE.nodes[x].k==="classStart"))continue;
   if(countTree([...allocated,...path],t.cls,t.asc,t.ws).base<=limit)paths.push(path);
  }
  frontier=next;
 }
 return paths;
}
const labFmt=x=>Number.isFinite(x)?x.toLocaleString("ru",{maximumFractionDigits:2}):"—";
function labDelta(a,b){
 if(!Number.isFinite(a)||!Number.isFinite(b))return "—";
 const d=b-a;
 return (d>0?"+":"")+labFmt(d)+(a>0?" ("+(d>0?"+":"")+labFmt(100*d/a)+"%)":"");
}
function drawLab(a,b,caption,settings,price,icon){
 const canvas=$("#labCanvas"),c=canvas.getContext("2d");canvas.hidden=false;
 const grad=c.createLinearGradient(0,0,1080,800);grad.addColorStop(0,"#202a3f");grad.addColorStop(1,"#090d16");c.fillStyle=grad;c.fillRect(0,0,1080,800);
 const ink="#edf2fc",gold="#f6ce88",dim="#abbdd5";
 function label(text,x,y,size,color=ink,max=978){
  c.fillStyle=color;c.font="600 "+size+"px Segoe UI";c.fillText(String(text),x,y,max);
 }
 c.fillStyle="#d6aa63";c.fillRect(0,0,8,800);
 if(icon)c.drawImage(icon,52,29,60,60);
 label("POE2 HELPER    /    "+a.skill,icon?132:52,68,34,gold,875);
 label(settings,52,116,24,dim);label(caption,52,174,31);
 const lines=[];
 [["DPS","CombinedDPS"],["Здоровье","Life"],["Энерг. щит","EnergyShield"],["Макс. физ. удар","PhysicalMaximumHitTaken"],["Огонь %","FireResist"],["Холод %","ColdResist"],["Молния %","LightningResist"],["Хаос %","ChaosResist"]].forEach(([name,k],i)=>{
  const y=248+i*60,x=a[k],v=b[k],change=labDelta(x,v);
  const delta=i?change.split(" (")[0]:change;
  c.fillStyle="#ffffff16";c.fillRect(52,y+16,976,1);
  label(name,52,y,i?25:34,dim);label(labFmt(x),322,y,27,ink,164);label("→",498,y,27,dim);
  label(labFmt(v),561,y,27,ink,176);label(delta,751,y,26,v>x?"#72e2bf":v<x?"#ff938c":dim,275);
  lines.push(name+" "+labFmt(x)+" → "+labFmt(v)+"  "+delta);
 });
 label(price,52,742,23,gold);label("PoB Community 0.26.0   ·   Модель текущего билда   ·   Только распознанные эффекты",52,780,20,dim);
 return [a.skill,settings,caption,...lines,price].join("\n");
}
async function labPrice(item,leagueName,gain){
 const {query,unique,matched}=await comparableQuery(item,invoke);
 const data=await invoke("estimate_trade",{league:leagueName,query}),s=marketSummary(data);
 if(!s)return "Нет объявлений";
 return (unique?"По имени":matched.length?"Похожие моды":"Только база")+" · "+(s.count<3?"мало данных":"медиана")+" "+labFmt(s.median)+" "+s.currency+" · "+s.count+" объявл. · "+new Date().toLocaleDateString("ru")+(s.count>=3&&matched.length&&s.median>0&&gain>0?" · +"+labFmt(gain/s.median)+" DPS / "+s.currency:"");
}
$("#labPNG").onclick=async()=>{
 if(TAURI){try{const file=await invoke("save_comparison",{png:$("#labCanvas").toDataURL().split(",")[1]});$("#labStatus").textContent="Сохранено в "+file}catch(e){$("#labStatus").textContent=String(e)}return}
 const link=el("a");link.download="PoE2-Helper.png";link.href=$("#labCanvas").toDataURL("image/png");link.click();
};
$("#labRun").onclick=async()=>{
 resetLab();const seq=labSeq,b=structuredClone(B()),stamp=JSON.stringify(b),tree=!$("#labTree").hidden;
 const target=$("#labTarget").value,skill=+$("#labSkill").value,level=+$("#labLevel").value;
 const status=$("#labStatus"),slot=$("#labSlot").value,text=$("#labItem").value.trim();
 const active=()=>seq===labSeq&&lab.open;
 function check(){if(!active()||JSON.stringify(B())!==stamp)throw Error("Билд изменился. Повторите сравнение.")}
 async function calc(copy){
  check();const input=pobInput(copy,skill,level);
  if(input.missing.length)throw Error("Неполные данные предметов · "+input.missing.join(", "));
  const xml=input.xml.replace("</PathOfBuilding2>",'<Config activeConfigSet="1"><ConfigSet id="1"><Input name="enemyIsBoss" string="'+target+'"/></ConfigSet></Config></PathOfBuilding2>');
  const r=await invoke("calculate_pob",{xml});check();
  if(r.target!==target||r.items!==input.items||r.unparsed!==0)throw Error("Проверьте папку engine, предметы и моды. PoB не подтвердил все данные.");
  if(!Number.isFinite(r.CombinedDPS)||r.skill==="Punch"||!r.skill)throw Error("Не удалось подтвердить DPS умения.");
  return r;
 }
 try{
  $("#labRun").disabled=true;$("#labStop").hidden=false;
  if(!TAURI||!b.gems?.trim()||!$("#labLevel").checkValidity()||!level)throw Error("Нужны десктопная версия, умение и уровень камней 1–40.");
  await loadItemData();check();
  if(!b.level||b.level<1||b.level>100)throw Error("Укажите уровень персонажа от 1 до 100 в обзоре.");
  let item,paths,caption,price="Цена не запрашивалась",path,after;
  if(tree){
   if(!TREE||GEM_VAR>=0)throw Error("Откройте текущее дерево и выберите класс.");
   paths=passivePaths(b,+$("#labBudget").value);
   if(!paths.length)throw Error("Нет доступных путей. Проверьте класс и лимит очков.");
  }else{
   item=parseItem(text);
   if(!/^(rare|normal|unique)$/i.test(item.rarity)||!slotPool(SLOT_CLS[slot]).some(d=>d.name===item.base))throw Error("Нужна английская база выбранного слота. Поддерживаются обычные, редкие и уникальные вещи.");
   caption=SLOT_RU[slot]+" · "+item.name;
  }
  status.textContent="Рассчитываю исходный билд…";
  const before=await calc(b);
  if(tree){
   const count=Math.min(paths.length,10);
   for(let i=0;i<count;i++){
    status.textContent="Путь "+(i+1)+" / "+count+" · доступно "+paths.length;
    const candidate=structuredClone(b);candidate.tree.nodes.push(...paths[i]);
    const r=await calc(candidate);
    if(r.skill!==before.skill)throw Error("Изменилось активное умение.");
    if(!after||r.CombinedDPS>after.CombinedDPS){after=r;path=paths[i]}
   }
   price="Проверено "+count+" из "+paths.length+" путей"+(count<paths.length?" · неполный поиск":"");
   if(after.CombinedDPS<=before.CombinedDPS)throw Error(price+". Рост DPS не найден. Защитные эффекты не ранжировались.");
   caption=path.map(id=>TREE.nodes[id].n||id).join(" → ");
  }else{
   const candidate=structuredClone(b);
   candidate.items[slot]={text,name:item.name,rarity:item.rarity,ilvl:item.ilvl};
   status.textContent="Рассчитываю замену…";after=await calc(candidate);
   if(after.skill!==before.skill)throw Error("После замены изменилось умение. Сравнение невозможно.");
   if($("#labPrice").checked){status.textContent="Ищу объявления…";price=await labPrice(item,league(),after.CombinedDPS-before.CombinedDPS).catch(()=>"Цена недоступна");check()}
  }
  const settings=$("#labTarget").selectedOptions[0].text+" · ур. "+before.level+" · камни "+level+" / 0% · комплект "+wsOf(b);
  let icon=null;
  const gem=knownGem(before.skill.toLowerCase());
  if(gem?.icon)try{
   const url=await timeout(imgSrc(gem.icon),1500);
   if(url.startsWith("data:image/"))icon=await timeout(loadImg(url),1000);
  }catch{}
  check();
  const report=drawLab(before,after,caption,settings,price,icon);
  $("#labActions").hidden=false;$("#labApply").hidden=!tree;
  $("#labExplain").textContent=tree?caption+" · "+path.length+" очк.":"Сравнение без изменения билда. Проверьте условия и требования предмета в игре.";
  status.textContent="Расчёт завершён";
  $("#labAsk").onclick=()=>{
   if(JSON.stringify(B())!==stamp)return resetLab();
   lab.close();$("#agent").classList.add("on");
   $("#q").value="Объясни результат PoB, потери защиты и ограничения. Не меняй билд. Данные расчёта\n"+report;$("#q").focus();
  };
  $("#labApply").onclick=()=>{
   if(!tree||JSON.stringify(B())!==stamp||GEM_VAR>=0)return resetLab();
   lab.close();setView("build");setTab("tree");pushHist();path.forEach(id=>allocSet.add(id));commitTree();fitTo(path.at(-1),4000);
  };
 }catch(e){if(active())status.textContent=String(e.message||e)}
 finally{if(active()){$("#labRun").disabled=false;$("#labStop").hidden=true}}
};
