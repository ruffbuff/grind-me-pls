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
<div id="labTree" hidden>
<div class="row"><label>Очки<select id="labBudget"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label>
<label>Поиск<select id="labScope"><option value="0">Все найденные</option><option value="24">Первые 24</option><option value="60">Первые 60</option></select></label></div>
<div class="row"><label>Ветки<select id="labWidth"><option value="1">Одна</option><option value="2" selected>До двух</option><option value="3">До трёх</option></select></label>
<label>Новые атрибуты<select id="labAttr"><option value="">Как в PoB</option><option value="str">Сила</option><option value="dex">Ловкость</option><option value="int">Интеллект</option></select></label></div>
<label>Цель<select id="labMetric"></select></label>
<label>Сортировка<select id="labOrder"><option value="total">Общий прирост</option><option value="point">Прирост за очко</option></select></label>
<fieldset><legend>Не снижать</legend>
<label class="inl"><input type="checkbox" id="guardDps">DPS</label>
<label class="inl"><input type="checkbox" id="guardHit">Макс. физ. удар</label>
<label class="inl"><input type="checkbox" id="guardRes">Сопротивления</label></fieldset>
<label class="inl">Мин. щит <input id="minShield" type="number" min="0" max="999999" placeholder="Без порога"></label><small>Общие узлы стоят одно очко. Используются кратчайшие пути, до 1 800 вариантов.</small>
<progress id="routeProgress" hidden></progress></div>
<div class="row"><button id="labRun" class="primary">Сравнить</button><button id="labStop" hidden>Остановить</button></div>
<small id="labStatus" role="status"></small></section>
<section><label id="routeChoice" hidden>Результаты<select id="routePick"></select></label><div id="branchDetails" hidden></div><canvas id="labCanvas" width="1080" height="800" hidden></canvas>
<div id="labExplain">Используется текущий билд, включая правки. У всех камней один уровень и качество 0%. Проверьте класс, уровень персонажа и активный комплект. Оригинальный XML PoB не меняется.</div>
<button id="cheaper" hidden></button><div id="labActions" hidden><button id="labPNG">Сохранить PNG</button> <button id="labAsk">Обсудить с агентом</button> <button id="labApply" class="primary">Применить путь</button></div></section></div>`;
document.body.append(lab);
for(const [key,name] of Object.entries(routeMetrics))$("#labMetric").add(new Option(name,key));
let labSeq=0,baseCache=null;
function resetLab(){
 labSeq++;$("#cheaper").hidden=true;$("#branchDetails").hidden=true;$("#routeProgress").hidden=$("#routeChoice").hidden=true;$("#labCanvas").hidden=$("#labActions").hidden=$("#labStop").hidden=true;
 $("#labRun").disabled=false;$("#labStatus").textContent="";
 $("#labExplain").textContent="Текущий билд · уровень "+(B().level||1)+" · комплект "+wsOf(B())+" · качество камней 0%. Исходный XML PoB не используется. Расчёт учитывает только распознанные эффекты.";
 $("#labTree").hidden=$("#labType").value!=="tree";$("#labGear").hidden=!$("#labTree").hidden;
}
lab.oninput=e=>{if(e.target.id!=="routePick"){routeReport=null;resetLab()}};lab.onclose=resetLab;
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
 const limit=+t.total||((DATAX.points?.basic||123)+CORE.passivePointBonus(DATAX,cur.allocated,cur.variantChoices));
 let frontier=[...allocated];
 for(let depth=1;depth<=budget;depth++){
  const next=[];
  for(const from of frontier)for(const id of ADJ.get(from)||[]){
   if(seen.has(id)||TREE.nodes[id]?.a||!TREE.nodes[id])continue;
   seen.add(id);next.push(id);
   const out=CORE.allocationOutcome(DATAX,start,cur,+id,0,graph);
   if(out?.promote?.length||!out?.add?.length||out.add.length>budget||out.remove?.length)continue;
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
 const attr=$("#labAttr").value,width=+$("#labWidth").value;
 const target=$("#labTarget").value,skill=+$("#labSkill").value,level=+$("#labLevel").value;
 const status=$("#labStatus"),slot=$("#labSlot").value,text=$("#labItem").value.trim();
 const active=()=>seq===labSeq&&lab.open;
 function check(){if(!active()||JSON.stringify(B())!==stamp)throw Error("Билд изменился. Повторите сравнение.")}
 async function calc(copy,paths){
  check();const input=pobInput(copy,skill,level);
  if(input.missing.length)throw Error("Неполные данные предметов · "+input.missing.join(", "));
  let xml=input.xml.replace("</PathOfBuilding2>",'<Config activeConfigSet="1"><ConfigSet id="1"><Input name="enemyIsBoss" string="'+target+'"/></ConfigSet></Config></PathOfBuilding2>');
  if(paths&&attr){
   const ids=routeAttr([...new Set(paths.flat())],attr);
   if(ids.length)xml=xml.replace(attr+'Nodes="',attr+'Nodes="'+ids.join(",")+',');
  }
  const payload=paths?"ROUTES "+paths.map(p=>p.join()).join(";")+"\n"+xml:xml;
  const raw=await invoke("calculate_pob",{xml:payload});check();
  if(paths&&(!Array.isArray(raw)||raw.length!==paths.length))throw Error("Для поиска нужна папка engine из версии 0.8.0.");
  for(const r of paths?raw:[raw]){
  if(paths&&r.invalid)continue;
  if(r.target!==target||r.items!==input.items||r.unparsed!==0)throw Error("Проверьте папку engine, предметы и моды. PoB не подтвердил все данные.");
  if((!Number.isFinite(r.CombinedDPS)||r.skill==="Punch"||!r.skill)&&!paths)throw Error("Не удалось подтвердить DPS умения.");
  }
  return raw;
 }
 try{
  $("#labRun").disabled=true;$("#labStop").hidden=false;
  if(!TAURI||!b.gems?.trim()||!$("#labLevel").checkValidity()||!level)throw Error("Нужны десктопная версия, умение и уровень камней 1–40.");
  await loadItemData();check();
  if(!b.level||b.level<1||b.level>100)throw Error("Укажите уровень персонажа от 1 до 100 в обзоре.");
  routeReport=null;let ranking,item,paths,caption,price="Цена не запрашивалась",path,after;
  if(tree){
   if(!TREE||GEM_VAR>=0)throw Error("Откройте текущее дерево и выберите класс.");
   if(!$("#minShield").checkValidity())throw Error("Проверьте порог щита");
   paths=routePlan(b,+$("#labBudget").value,width);
   if(!paths.length)throw Error("Нет доступных путей. Проверьте класс и лимит очков.");
  }else{
   item=parseItem(text);
   if(!/^(rare|normal|unique)$/i.test(item.rarity)||!slotPool(SLOT_CLS[slot]).some(d=>d.name===item.base))throw Error("Нужна английская база выбранного слота. Поддерживаются обычные, редкие и уникальные вещи.");
   caption=SLOT_RU[slot]+" · "+item.name;
  }
  status.textContent="Рассчитываю исходный билд…";
  const baseKey=tree?JSON.stringify([stamp,skill,level,target,pobInput(b,skill,level).xml]):null;
  const before=tree&&baseCache?.key===baseKey?baseCache.value:await calc(b);
  if(tree)baseCache={key:baseKey,value:before};
  if(tree){
   const key=baseKey+":"+attr;
   ranking=await optimizeRoutes(paths,calc,b,check,status,before,key);
   price=ranking.coverage;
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
  let report;
  function show(index){
   let summary="";
   if(ranking){
    const row=ranking.rows[index],metric=ranking.metric;
    $("#routePick").title=row.path.map(id=>"№ "+id+" · "+routeNode(id)+"\n"+TREE.nodes[id].st).join("\n");
    after=row.r;path=row.path;caption=branchLabel(path);routeBreakdown(path);
    summary=routeMetrics[metric]+" "+labFmt(before[metric])+" → "+labFmt(after[metric])+" · +"+labFmt(row.gain/path.length)+" за очко";
    price=path.length+" очк. · "+summary+" · "+ranking.coverage;
    const cheaper=cheaperRoute(ranking,row),btn=$("#cheaper");
    btn.hidden=!cheaper;
    if(cheaper){
     btn.textContent="Сэкономить "+(path.length-cheaper.path.length)+" очк. · сравнить";
     btn.title="Цель, DPS, здоровье, щит, физический удар и сопротивления не ниже. Другие эффекты могут отличаться.";
     btn.onclick=()=>{const pick=$("#routePick");pick.selectedIndex=ranking.rows.indexOf(cheaper);pick.onchange()};
    }
    routeReport={stamp,data:{skill:before.skill,settings,metric,maxBranches:width,attribute:attr,minShield:ranking.minShield,truncated:ranking.truncated,multiBranchChecked:ranking.multi,guards:ranking.guards,perPoint:ranking.perPoint,checked:ranking.count,available:ranking.total,excluded:ranking.excluded,before:routeStats(before),scope:ranking.coverage,improvements:ranking.rows.length,cheaper:cheaper?routeSummary(cheaper):null,selected:routeSummary(row),alternatives:ranking.rows.filter(x=>x!==row).slice(0,3).map(routeSummary)}};
   }
   report=drawLab(before,after,caption,settings+(tree&&routeAttr(path,attr).length?" · "+$("#labAttr").selectedOptions[0].text:""),price,icon);
   $("#labActions").hidden=false;$("#labApply").hidden=!tree;
   $("#labExplain").textContent=tree?(branchesOf(path).length>1?branchesOf(path).length+" ветки":caption)+" · "+path.length+" очк. · "+summary:"Сравнение без изменения билда. Проверьте условия и требования предмета в игре.";
   status.textContent=ranking?ranking.details:"Расчёт завершён";
  }
  if(ranking){
   const pick=$("#routePick");$("#routeChoice").hidden=false;
   pick.replaceChildren(...ranking.rows.map((row,i)=>new Option((i+1)+". "+(branchesOf(row.path).length===1?routeNode(row.path.at(-1))+" № "+row.path.at(-1):branchesOf(row.path).length+" ветки · "+branchLabel(row.path))+" · "+row.path.length+" очк. · +"+labFmt(row.gain)+" "+routeMetrics[ranking.metric]+(ranking.perPoint?" · "+labFmt(row.score)+" за очко":""),i)));
   pick.onchange=()=>show(+pick.value);
  }
  show(0);
  $("#labAsk").onclick=()=>{
   if(JSON.stringify(B())!==stamp)return resetLab();
   lab.close();$("#agent").classList.add("on");
   $("#q").value=(tree?"Вызови optimizer_results и сравни выбранный путь с альтернативами. ":"")+"Объясни результат PoB, потери защиты и ограничения. Не меняй билд. Данные расчёта\n"+report;$("#q").focus();
  };
  $("#labApply").onclick=()=>{
   if(!tree||JSON.stringify(B())!==stamp||GEM_VAR>=0)return resetLab();
   lab.close();setView("build");setTab("tree");pushHist();path.forEach(id=>allocSet.add(id));for(const id of routeAttr(path,attr))(B().tree.attr??={})[id]=attr;commitTree();fitTo(path.at(-1),4000);
  };
 }catch(e){if(active())status.textContent=String(e.message||e)}
 finally{if(active()){$("#labRun").disabled=false;$("#labStop").hidden=true}}
};
