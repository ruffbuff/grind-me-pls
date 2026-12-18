// ---------- Камни ----------
const GEM_COLOR={r:"красный",g:"зелёный",b:"синий",w:"белый"},GEM_TYPE={active:"умение",support:"поддержка",meta:"мета",spirit:"дух"};
function gemMeta(gm){return [GEM_TYPE[gm.t]||gm.t,GEM_COLOR[gm.c]||gm.c].filter(Boolean).join(" · ")}
let GEM_VAR=-1; // -1 — текущий билд; иначе индекс стадии из b.variants
function stageSwitch(box,onPick){if(!box)return;box.textContent="";const vars=B().variants||[];if(!vars.length){box.hidden=true;return}
 box.hidden=false;
 if(box.id==="treeStage"||vars.length>4){
  const select=el("select");select.setAttribute("aria-label","Стадия");select.add(new Option("Текущий билд",-1));
  vars.forEach((v,i)=>select.add(new Option(v.name,i)));select.value=String(GEM_VAR);
  select.onchange=()=>{GEM_VAR=Number(select.value);onPick()};box.append(select);return;
 }
 box.append(el("span","Стадия:","wsLbl"));
 [["Текущий билд",-1]].concat(vars.map((v,i)=>[v.name,i])).forEach(([t,i])=>{const x=el("button",t,"wsBtn"+(GEM_VAR===i?" on":""));x.onclick=()=>{GEM_VAR=i;onPick()};box.append(x)})}
// Подсказки слотов текущей стадии: для стадии — из её файла, иначе — из билда
function curHints(){const v=(B().variants||[])[GEM_VAR];return GEM_VAR>=0&&v?(v.slotHints||{}):(B().slotHints||{})}
function gemSrc(){const v=B().variants||[];return GEM_VAR>=0&&v[GEM_VAR]?v[GEM_VAR].gems:B().gems}
function gemLines(){return (gemSrc()||"").split("\n").map(l=>l.trim()).filter(Boolean)}
// Сетапы камней: основной камень крупно, поддержки плитками с иконками; пометка, если камня нет в базе
function renderGems(){const g=$("#gview");g.textContent="";
 const vars=B().variants||[];if(GEM_VAR>=vars.length)GEM_VAR=-1;
 const bar=el("div","","stageBar");g.append(bar);stageSwitch(bar,renderGems);
 const lines=gemLines();const target=$("#gemTarget"),old=target.value;
 target.replaceChildren(new Option("Поддержка → последняя связка",""));
 lines.forEach((v,i)=>target.add(new Option((i+1)+" · "+v.split("+")[0],i)));if(old&&lines[old])target.value=old;
 const ro=GEM_VAR>=0;$("#gems").readOnly=ro;if($("#gems").value!==gemSrc())$("#gems").value=gemSrc()||"";
 if(!lines.length){g.append(el("small","Нажмите «Добавить камень» и выберите умение. Поддержки можно добавлять прямо из его карточки."));return}
 const top=el("div","","gtop");top.append(el("b",`Сетапов: ${lines.length}`));
 if(B().source)top.append(el("span","Источник: "+(SRC_RU[B().source]||""),"tag"));
 g.append(top);
 lines.forEach((line,idx)=>{const parts=line.split("+").map(s=>s.trim()).filter(Boolean);
  const main=parts[0]||"";const gm=knownGem(main.toLowerCase());
  const card=el("div","","gcard");
  const head=el("div","","ghead");
  head.append(el("span",`Сетап ${idx+1}`,"gnum"));
  if(!ro){const x=el("button","Удалить","gx quiet");x.title="Удалить сетап";
  x.onclick=()=>{const b=B(),before=b.gems;const apply=v=>{b.gems=v;save();if(B()===b){$("#gems").value=v;renderGems();renderOverview()}};
   apply(lines.filter((_,i)=>i!==idx).join("\n"));undoFlash(`Сетап ${idx+1} удалён`,()=>apply(before))};
  head.append(x)}
  const ask=el("button","Обсудить","askGem");ask.onclick=()=>askContext("Разбери связку «"+line+"». Проверь совместимость поддержек и объясни слабые места.");head.insertBefore(ask,head.children[1]||null);
  card.append(head);
  const m=el("div","","gmain");
  m.append(gm?pic(gm.icon):el("span","","gicon"));
  const mt=el("div","","gmeta");mt.append(el("b",main),el("small",gm?gemMeta(gm):"нет в базе данных"));
  if(!gm)mt.classList.add("gmiss");
  m.append(mt);card.append(m);gemHover(m,main);
  if(parts.length>1){card.append(el("div","Поддержки","glabel"));
   const tiles=el("div","","gtiles");
   parts.slice(1).forEach((n,j)=>{const sg=knownGem(n.toLowerCase());const t=el("div","","gtile"+(sg?"":" gmiss"));
    t.append(sg?pic(sg.icon):el("span","","gicon"));const nm=el("span",n,"gtname");nm.title=n+(sg?"":" (нет в базе)");t.append(nm);
    if(!ro){
     const del=el("button","×","removeSupport");del.title="Убрать "+n;del.setAttribute("aria-label",del.title);
     del.onclick=()=>{
      const b=B(),before=b.gems,copy=lines.slice();
      copy[idx]=parts.filter((_,k)=>k!==j+1).join(" + ");
      const apply=value=>{b.gems=value;save();if(B()===b){renderGems();renderOverview()}};
      hideTip();apply(copy.join("\n"));undoFlash("Камень убран",()=>apply(before));
     };
     t.append(del);
    }
    gemHover(t,n);tiles.append(t)});
   card.append(tiles)}
  if(!ro){
   const add=el("button","＋ Поддержка","linkSupport");
   add.onclick=()=>{$("#gemTarget").value=String(idx);$("#gemKind").value="support";$("#gemTag").value="";$("#gsearch").value="";$("#gemPicker").showPopover()};
   card.append(add);
  }
  g.append(card)})}
function addGem(name,toLast){if(GEM_VAR>=0)return flash("Чтобы добавить камень, выберите «Текущий билд»");const t=$("#gems");let lines=t.value.split("\n");
 if(toLast&&lines.some(l=>l.trim())){let i=$("#gemTarget").value!==""?+$("#gemTarget").value:lines.length-1;while(i>0&&!lines[i].trim())i--;lines[i]=lines[i].trim()+" + "+name}
 else lines=[...lines.filter(l=>l.trim()),name];
 t.value=lines.join("\n");B().gems=t.value;save();renderGems();renderOverview()}
$("#gems").oninput=e=>{B().gems=e.target.value;save();renderGems();renderOverview()};

// ---------- Этапы прокачки ----------
function renderStages(){const box=$("#stages");box.textContent="";
 if(B().variants?.length){
  box.append(el("h3","Стадии из импорта"));
  B().variants.forEach((v,i)=>{const row=el("div","","row");row.append(el("b",v.name));
   for(const [tab,title] of [["tree","Дерево"],["gems","Камни"],["slots","Снаряжение"]]){
    const button=el("button",title);button.onclick=()=>{GEM_VAR=i;setTab(tab)};row.append(button)
   }box.append(row)});
  box.append(el("h3","Свои этапы"));
 }
 if(!B().stages.length)box.append(el("small","Добавьте задачу для нужного уровня персонажа."));
 B().stages.forEach((st,i)=>{const r=el("div","","stage");
  const lv=el("input");lv.type="number";lv.placeholder="ур.";lv.value=st.lvl||"";lv.title="Уровень персонажа";lv.setAttribute("aria-label","Уровень персонажа");
  const tx=el("input");tx.placeholder="Что сделать на этом этапе";tx.setAttribute("aria-label","Что сделать на этом этапе");tx.value=st.text||"";
  lv.oninput=()=>{st.lvl=lv.value;save()};tx.oninput=()=>{st.text=tx.value;save()};
  const x=el("button","×","quiet");x.title="Удалить этап";x.setAttribute("aria-label","Удалить этап");
  x.onclick=()=>{const b=B(),[gone]=b.stages.splice(i,1);save();renderStages();undoFlash("Этап удалён",()=>{b.stages.splice(i,0,gone);save();if(B()===b)renderStages()})};
  r.append(lv,tx,x);box.append(r)})}
$("#addStage").onclick=()=>{B().stages.push({lvl:"",text:""});save();renderStages()};
function knownGem(key){const g=GEMMAP.get(key);if(g)return g;const local=Object.values(GEMDATA?.gems||{}).find(x=>x.name?.toLowerCase()===key);return local&&{t:local.kind,icon:local.icon?IMG+local.icon+"?format=png":""}}
let gemIndex;
function renderCatalog(){
 const q=$("#gsearch").value.trim().toLowerCase(),kind=$("#gemKind").value,tags=$("#gemTag"),f=$("#gfound");
 if(!gemIndex||gemIndex.source!==GEMS||gemIndex.data!==GEMDATA){
 const pool=new Map(GEMS.map(g=>[g.name.toLowerCase(),{...g,kind:g.t,tags:[]}]));
 for(const [id,g] of Object.entries(GEMDATA?.gems||{})){
  if(!g.name)continue;
  const k=g.name.toLowerCase(),entry=pool.get(k);
  pool.set(k,{...entry,name:g.name,seg:id,kind:g.kind,tags:g.tags||[],icon:entry?.icon||(g.icon?IMG+g.icon+"?format=png":"")});
 }
 const sorted=[...pool.values()].sort((a,b)=>a.name.localeCompare(b.name));
 for(const g of sorted)g.search=[g.name,...g.tags].join(" ").toLowerCase();
 gemIndex={source:GEMS,data:GEMDATA,pool,sorted};
 }
 const {pool,sorted}=gemIndex;
 if(tags.options.length===1&&GEMDATA)for(const t of [...new Set([...pool.values()].flatMap(x=>x.tags))].sort())tags.add(new Option(t,t));
 const list=sorted.filter(g=>(!kind||kind===g.kind)&&(!tags.value||g.tags.includes(tags.value))&&(!q||g.search.includes(q)));
 f.replaceChildren();f.scrollTop=0;$("#gemCount").textContent=list.length+" из "+pool.size;
 let index=0;
 function more(){
  for(const g of list.slice(index,index+60)){
   const row=el("button","","catalogRow"),support=g.kind==="support";
   row.append(g.icon?pic(g.icon):el("span","","gicon"));
   const label=el("span");label.append(el("b",g.name),el("small",[GEM_TYPE[g.kind]||g.kind,...g.tags.slice(0,3)].filter(Boolean).join(" · ")));
   row.append(label,el("span",support?"+ в связку":"+ связка","gemAction"));
   row.onclick=()=>{if(support&&!gemLines().length)return flash("Сначала выберите активное умение");addGem(g.name,support);hideTip();$("#gemPicker").hidePopover()};
   gemHover(row,g.name);f.append(row);
  }
  index+=60;
 }
 more();f.onscroll=()=>{if(index<list.length&&f.scrollTop+f.clientHeight>=f.scrollHeight-160)more()};
 if(!list.length)f.append(el("small",pool.size?"Нет совпадений. Измените фильтры.":"Загружаю каталог…"));
}
$("#gsearch").oninput=renderCatalog;$("#gemTag").onchange=renderCatalog;$("#gemKind").onchange=renderCatalog;
