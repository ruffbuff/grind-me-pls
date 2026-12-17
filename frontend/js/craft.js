// ---------- Крафт: пулы модов и шансы (веса RePoE, теги основы) ----------
let MODS=[],BASES=[],TARGET=[],GEMSUP=new Map();
// Вес мода для основы: первый совпавший тег из spawn_weights, иначе вес "default"
function modWeight(m,tags){for(const [t,w] of m.sw){if(t!=="default"&&tags.includes(t))return w}
 const d=m.sw.find(x=>x[0]==="default");return d?d[1]:0}
function craftPool(base,ilvl,gen){const tags=base.tags||[],list=[];
 for(const m of MODS){if(m.gen!==gen||m.rl>ilvl)continue;const w=modWeight(m,tags);if(w>0)list.push({m,w})}
 const total=list.reduce((a,x)=>a+x.w,0);
 return list.map(x=>({...x,p:total?x.w/total:0})).sort((a,b)=>b.w-a.w)}
function baseByName(name){const q=String(name||"").trim().toLowerCase();return BASES.find(b=>b.name.toLowerCase()===q)||null}
// Крафт: база плитками (фильтр по классу), основа крупно, моды по префиксам и суффиксам, цель с шансами
let CBASE=null,CCLS="all",CILVL=80;
function craftDbMap(){if(!craftDbMap.m||craftDbMap.n!==DB.length){craftDbMap.m=new Map(DB.map(d=>[d.name,d]));craftDbMap.n=DB.length}return craftDbMap.m}
function renderCraftBasesList(){const q=$("#cFind").value.trim().toLowerCase(),cl=$("#cClasses"),grid=$("#cBases");
 if(!cl.childElementCount){[...new Set(BASES.map(b=>b.cls))].sort().forEach(c=>{const x=el("button",c,"cchip");x.dataset.c=c;x.onclick=()=>{CCLS=c;renderCraftBasesList()};cl.append(x)})}
 [...cl.children].forEach(x=>x.classList.toggle("on",x.dataset.c===CCLS));
 const dbm=craftDbMap();grid.textContent="";const seen=new Set();let shown=0;
 for(const b of BASES){if(seen.has(b.name))continue;if(CCLS!=="all"&&b.cls!==CCLS)continue;if(q&&!b.name.toLowerCase().includes(q))continue;seen.add(b.name);
  if(++shown>200)break;
  const c=el("div","","bcard"+(CBASE&&CBASE.name===b.name?" on":""));const d=dbm.get(b.name);
  c.append(d&&d.img?pic(d.img):el("span","","gicon"),el("b",b.name),el("small",b.cls));
  c.onclick=()=>{CBASE=b;renderCraftSel();renderCraftBasesList();renderCraftMods()};grid.append(c)}
 if(!shown)grid.append(el("small","Ничего не найдено"))}
function renderCraftSel(){const box=$("#cSel");box.textContent="";
 if(!CBASE){box.append(el("small","Выберите базу слева. Пулы модов считаются по её тегам и уровню предмета."));return}
 const d=craftDbMap().get(CBASE.name);
 const head=el("div","","cSelHead");head.append(d&&d.img?pic(d.img):el("span","","gicon"));
 const t=el("div","","cSelText");t.append(el("b",CBASE.name),el("small",`${CBASE.cls} · теги: ${(CBASE.tags||[]).filter(t=>!/^(not_for_sale|demigods|default)$/.test(t)).slice(0,6).join(", ")||"нет"}`));head.append(t);
 const lv=el("label","Уровень предмета","cIlvlLbl");const inp=el("input");inp.type="number";inp.id="cIlvl";inp.value=CILVL;
 inp.oninput=()=>{CILVL=+inp.value||0;renderCraftMods()};lv.append(inp);
 box.append(head,lv)}
function renderCraftMods(){const pre=$("#cPre"),suf=$("#cSuf"),f=($("#cFilter").value||"").trim().toLowerCase();pre.textContent="";suf.textContent="";
 if(!CBASE){renderTarget();return}
 const all={prefix:craftPool(CBASE,CILVL,"prefix"),suffix:craftPool(CBASE,CILVL,"suffix")};
 const maxP=Math.max(0.0001,...all.prefix.map(x=>x.p),...all.suffix.map(x=>x.p));
 const fill=(box,gen)=>{const rows=all[gen].filter(x=>!f||x.m.name.toLowerCase().includes(f)||x.m.text.toLowerCase().includes(f));
  if(!rows.length){box.append(el("small","Нет модов для этого уровня и класса"));return}
  rows.slice(0,150).forEach(({m,w,p})=>{const on=TARGET.some(t=>t.id===m.id&&t.gen===gen);const r=el("div","","modrow"+(on?" on":""));
   r.title=m.text;const body=el("div","","mrBody");body.append(el("span",m.text||m.name),el("small",`ур. ${m.rl} · вес ${w}`));
   const bar=el("div","","mrBar");const fillBar=el("i");fillBar.style.width=Math.max(2,p/maxP*100).toFixed(1)+"%";bar.append(fillBar);
   r.append(body,bar,el("b",(p*100).toFixed(p<0.01?2:1)+"%"));
   r.onclick=()=>{const i=TARGET.findIndex(t=>t.id===m.id&&t.gen===gen);if(i>=0)TARGET.splice(i,1);else TARGET.push({id:m.id,gen,text:m.text||m.name,p});renderCraftMods()};
   box.append(r)})};
 fill(pre,"prefix");fill(suf,"suffix");renderTarget()}
function renderCraft(){renderCraftBasesList();renderCraftSel();renderCraftMods()}
function renderTarget(){const box=$("#cTarget"),out=$("#cOdds");box.textContent="";
 if(!TARGET.length){box.append(el("small","Отметьте моды в списках слева: они появятся здесь с шансами."));out.textContent="";return}
 const N=+$("#cN").value||1;
 TARGET.forEach((t,i)=>{const r=el("div","","trow");
  r.append(el("span",`${t.gen==="prefix"?"Префикс":"Суффикс"} · ${t.text}`),el("small","1 бросок: "+(t.p*100).toFixed(2)+"%"),el("small","за "+N+" бросков: "+((1-(1-t.p)**N)*100).toFixed(1)+"%"));
  const x=el("button","Убрать");x.onclick=()=>{TARGET.splice(i,1);renderCraftMods()};r.append(x);box.append(r)});
 out.textContent=`Ожидаемо ${TARGET.map(t=>t.p>0?Math.round(1/t.p):"∞").join(", ")} бросков на каждый мод, если выпадает именно он. Группы модов и правила валют здесь не учтены.`}
$("#cFind").oninput=renderCraftBasesList;$("#cFilter").oninput=renderCraftMods;$("#cN").oninput=renderTarget;

// ---------- Разбор предмета из игры (Ctrl+C) ----------
function parseItem(text){const blocks=String(text||"").split(/\n\s*-{4,}\s*\n/).map(b=>b.trim()).filter(Boolean);
 const head=(blocks[0]||"").split("\n").map(s=>s.trim()).filter(Boolean);
 let rarity="",cls="";const nameLines=[];
 for(const l of head){if(/^Item Class:/i.test(l))cls=l.replace(/^Item Class:\s*/i,"");else if(/^Rarity:/i.test(l))rarity=l.replace(/^Rarity:\s*/i,"");else nameLines.push(l)}
 const name=nameLines[0]||"Предмет";const base=nameLines[1]||name;
 let ilvl=0;const mods=[];
 for(const b of blocks.slice(1)){for(const l of b.split("\n").map(s=>s.trim()).filter(Boolean)){
  const m=l.match(/^Item Level:\s*(\d+)/i);if(m){ilvl=+m[1];continue}
  if(/^(Requires|Sockets|Quality|Stack Size|Level|Limited|Corrupted|Mirrored|Unidentified)/i.test(l))continue;
  mods.push(l)}}
 return{rarity,cls,name,base,ilvl,mods}}
function renderItemOut(){const box=$("#itemOut");if(!box)return;box.textContent="";const t=$("#itemPaste").value.trim();if(!t)return;
 const it=parseItem(t);
 box.append(el("b",it.name),el("div",`${it.base}${it.rarity?" · "+it.rarity:""}`),el("small",`${it.cls||"Класс не указан"}${it.ilvl?" · уровень предмета "+it.ilvl:""}`));
 it.mods.forEach(m=>box.append(el("div",m,"mline")))}
$("#itemPaste").oninput=renderItemOut;
