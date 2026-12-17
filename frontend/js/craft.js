// ---------- Крафт: пулы модов по семействам (теги основы, уровень предмета) ----------
// PoE2 does not ship real spawn weights in the client: every item mod has weight 1 or 0 (RePoE and the
// game tables agree). So the pool (which families and tiers can roll) is exact, while chances are only
// a rough estimate that assumes every family weighs the same. The UI says so instead of printing fake precision.
let MODS=[],BASES=[],TARGET=[];
// The first spawn tag the base has decides (as the game does), "default" included
function modWeight(m,tags){for(const [t,w] of m.sw){if(t==="default"||tags.includes(t))return w}return 0}
// Families that can roll on the base at this item level: each with its tiers, best tier first
function craftFamilies(base,ilvl,gen){const tags=base.tags||[],fam=new Map();
 for(const m of MODS){if(m.gen!==gen||modWeight(m,tags)<=0)continue;const k=m.grp||m.id;
  if(!fam.has(k))fam.set(k,{grp:k,gen,tiers:[]});fam.get(k).tiers.push(m)}
 const out=[];for(const f of fam.values()){f.tiers.sort((a,b)=>b.rl-a.rl);f.avail=f.tiers.filter(m=>m.rl<=ilvl);if(!f.avail.length)continue;
  f.top=f.avail[0];f.total=f.tiers.length;out.push(f)}
 const n=out.length;out.forEach(f=>f.p=n?1/n:0);
 return out.sort((a,b)=>(a.top.text||"").localeCompare(b.top.text||""))}
function baseByName(name){const q=String(name||"").trim().toLowerCase();return BASES.find(b=>b.name.toLowerCase()===q)||null}
let CBASE=null,CCLS="all",CILVL=82;
function craftDbMap(){if(!craftDbMap.m||craftDbMap.n!==DB.length){craftDbMap.m=new Map(DB.map(d=>[d.name,d]));craftDbMap.n=DB.length}return craftDbMap.m}
// Bases: endgame first (highest drop level), then by name
function sortedBases(){if(sortedBases.n!==BASES.length){sortedBases.list=[...BASES].sort((a,b)=>(b.dl||0)-(a.dl||0)||a.name.localeCompare(b.name));sortedBases.n=BASES.length}return sortedBases.list}
function renderCraftBasesList(){const q=$("#cFind").value.trim().toLowerCase(),cl=$("#cClasses"),grid=$("#cBases");
 if(cl.options.length<2){[...new Set(BASES.map(b=>b.cls))].sort().forEach(c=>cl.append(new Option(c,c)));cl.onchange=()=>{CCLS=cl.value;renderCraftBasesList()}}
 cl.value=CCLS;
 const dbm=craftDbMap();grid.textContent="";const seen=new Set();let shown=0;
 for(const b of sortedBases()){if(seen.has(b.name))continue;if(CCLS!=="all"&&b.cls!==CCLS)continue;if(q&&!b.name.toLowerCase().includes(q))continue;seen.add(b.name);
  if(++shown>200)break;
  const c=el("button","","bcard"+(CBASE&&CBASE.name===b.name?" on":""));c.type="button";c.setAttribute("aria-pressed",String(!!(CBASE&&CBASE.name===b.name)));const d=dbm.get(b.name);
  c.append(d&&d.img?pic(d.img):el("span","","gicon"),el("b",b.name),el("small",`${b.cls}${b.dl?", ур. "+b.dl:""}`));
  c.onclick=()=>{CBASE=b;TARGET=[];renderCraftSel();renderCraftBasesList();renderCraftMods()};grid.append(c)}
 if(!shown)grid.append(el("small","Ничего не найдено"))}
function renderCraftSel(){const box=$("#cSel");box.textContent="";
 if(!CBASE){box.append(el("small","Выберите базу слева. Пулы модов считаются по её тегам и уровню предмета."));return}
 const d=craftDbMap().get(CBASE.name);
 const head=el("div","","cSelHead");head.append(d&&d.img?pic(d.img):el("span","","gicon"));
 const t=el("div","","cSelText");t.append(el("b",CBASE.name),el("small",`${CBASE.cls} · теги: ${(CBASE.tags||[]).filter(t=>!/^(not_for_sale|demigods|default)$/.test(t)).slice(0,6).join(", ")||"нет"}`));head.append(t);
 const lv=el("label","Уровень предмета","cIlvlLbl");const inp=el("input");inp.type="number";inp.id="cIlvl";inp.min=1;inp.max=100;inp.value=CILVL;
 inp.oninput=()=>{CILVL=Math.max(1,Math.min(100,+inp.value||1));renderCraftMods()};lv.append(inp);
 box.append(head,lv)}
function renderCraftMods(){const pre=$("#cPre"),suf=$("#cSuf"),f=($("#cFilter").value||"").trim().toLowerCase();pre.textContent="";suf.textContent="";
 if(!CBASE){renderTarget();return}
 const all={prefix:craftFamilies(CBASE,CILVL,"prefix"),suffix:craftFamilies(CBASE,CILVL,"suffix")};
 const fill=(box,gen)=>{const rows=all[gen].filter(x=>!f||x.tiers.some(m=>(m.text||"").toLowerCase().includes(f)||(m.name||"").toLowerCase().includes(f)));
  box.append(el("small",`${all[gen].length} семейств доступно`));
  if(!rows.length){box.append(el("small","Нет модов для этого уровня и класса"));return}
  rows.forEach(fam=>{const on=TARGET.some(t=>t.grp===fam.grp&&t.gen===gen);const r=el("div","","modrow"+(on?" on":""));
   const tiers=fam.tiers.map((m,i)=>`T${i+1}: ${m.text} (ур. ${m.rl})${m.rl>CILVL?" — недоступен":""}`).join("\n");r.title=tiers;
   const body=el("div","","mrBody");body.append(el("span",fam.top.text||fam.top.name),el("small",`лучший тир T${fam.tiers.indexOf(fam.top)+1} из ${fam.total} · ур. ${fam.top.rl}`));
   const bar=el("div","","mrBar");const fillBar=el("i");fillBar.style.width=(fam.avail.length/fam.total*100).toFixed(0)+"%";bar.title="Доступно тиров на этом уровне";bar.append(fillBar);
   r.append(body,bar,el("b",`${fam.avail.length}/${fam.total}`));
   r.onclick=()=>{const i=TARGET.findIndex(t=>t.grp===fam.grp&&t.gen===gen);if(i>=0)TARGET.splice(i,1);else TARGET.push({grp:fam.grp,gen,text:fam.top.text||fam.top.name});renderCraftMods()};
   box.append(r)})};
 fill(pre,"prefix");fill(suf,"suffix");renderTarget(all)}
function renderCraft(){renderCraftBasesList();renderCraftSel();renderCraftMods()}
// Target: a rough estimate only. One added mod of a kind lands on a given family with ~1/N, N = families of that kind.
function renderTarget(all){const box=$("#cTarget"),out=$("#cOdds");box.textContent="";
 if(!TARGET.length){box.append(el("small","Отметьте семейства модов в списках: здесь появится оценка числа попыток."));out.textContent="";return}
 all=all||(CBASE?{prefix:craftFamilies(CBASE,CILVL,"prefix"),suffix:craftFamilies(CBASE,CILVL,"suffix")}:{prefix:[],suffix:[]});
 const N=Math.max(1,Math.floor(+$("#cN").value||1));
 TARGET.forEach((t,i)=>{const pool=all[t.gen]||[],family=pool.find(f=>f.grp===t.grp),n=pool.length,p=n?1/n:0;const r=el("div","","trow");
  if(!family)r.append(el("span",t.text),el("small","Недоступно на этом уровне предмета"));else r.append(el("span",`${t.gen==="prefix"?"Префикс":"Суффикс"} · ${family.top.text||family.top.name}`),el("small",`≈ 1 из ${n||"?"} за мод`),el("small",`за ${N} попыток ≈ ${((1-(1-p)**N)*100).toFixed(0)}%`));
  const x=el("button","Убрать");x.onclick=()=>{TARGET.splice(i,1);renderCraftMods()};r.append(x);box.append(r)});
 out.textContent="Это грубая оценка: настоящие веса модов в PoE2 скрыты (в данных игры их нет), здесь все семейства считаются равными. На деле частые моды (жизнь, сопротивления) выпадают чаще, редкие и высокие тиры — реже."}
$("#cFind").oninput=renderCraftBasesList;$("#cFilter").oninput=renderCraftMods;$("#cN").oninput=()=>renderTarget();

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
