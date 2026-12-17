// ---------- Conquerors of Wraeclast: the castle war (official GGG data, web.poecdn.com) ----------
// A schematic map by the castles' atlas blocks: links are adjacency, fill is the owner's faction,
// size is relative strength. Your own castles (account from the field) get a gold ring.
const FACTIONS={Ezomyte:["Эзомиты","#4f7fbf"],Maraketh:["Маракеты","#c99a3a"],Karui:["Каруи","#b5523b"]};
// Flag keys come as "UnderAttack", "BloodMoon"; normalised to lowercase without separators
const FLAG_RU={underattack:"под атакой",bloodmoon:"кровавая луна"};
const flagText=f=>Object.keys(f||{}).filter(k=>f[k]).map(k=>FLAG_RU[k.toLowerCase().replace(/[^a-z]/g,"")]||k.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/_/g," ").toLowerCase());
let castleData=null,castleAt=0;
async function loadCastles(force){
 if(!force&&castleData&&castleData.league===league()&&Date.now()-castleAt<60e3)return castleData;
 if(!TAURI)throw new Error("данные GGG доступны только в десктопной сборке");
 const d=await invoke("fetch_castles",{league:league()}).catch(e=>{throw new Error(String(e))});
 if(!d||!Array.isArray(d.data))throw new Error("GGG вернул неожиданный формат");
 castleData={league:league(),list:d.data,updated:d.meta?.last_update||null};castleAt=Date.now();return castleData}
function castleMap(list,me){
 const NS="http://www.w3.org/2000/svg",S=18,pad=14;
 const xs=list.map(c=>c.block_x),ys=list.map(c=>c.block_y),minX=Math.min(...xs),minY=Math.min(...ys);
 const w=(Math.max(...xs)-minX)*S+pad*2,h=(Math.max(...ys)-minY)*S+pad*2;
 const at=c=>[pad+(c.block_x-minX)*S,pad+(Math.max(...ys)-c.block_y)*S];
 const svg=document.createElementNS(NS,"svg");svg.setAttribute("viewBox",`0 0 ${w} ${h}`);svg.setAttribute("class","cmap");
 svg.setAttribute("role","group");svg.setAttribute("aria-label","Схема замков атласа по фракциям");
 const byIdx=new Map(list.map(c=>[c.index,c]));const seen=new Set();
 for(const c of list)for(const j of c.adjacent_castle_indices||[]){const o=byIdx.get(j);const k=Math.min(c.index,j)+":"+Math.max(c.index,j);
  if(!o||seen.has(k))continue;seen.add(k);const[a,b]=[at(c),at(o)];const l=document.createElementNS(NS,"line");
  l.setAttribute("x1",a[0]);l.setAttribute("y1",a[1]);l.setAttribute("x2",b[0]);l.setAttribute("y2",b[1]);
  l.dataset.ends=[c.index,j].join(",");l.setAttribute("class",c.faction===o.faction?"cl":"cl front");svg.append(l)}
 for(const c of list){const[x,y]=at(c),g=document.createElementNS(NS,"circle");
  g.setAttribute("cx",x);g.setAttribute("cy",y);g.setAttribute("r",(3+5*Math.max(0,Math.min(1,c.relative_strength||0))).toFixed(1));
  g.setAttribute("fill",(FACTIONS[c.faction]||["",'#888'])[1]);
  const mine=me&&c.account&&c.account.toLowerCase()===me;const flags=flagText(c.flags);
  g.setAttribute("class","cc"+(mine?" mine":"")+(flags.length?" flagged":""));
  const t=document.createElementNS(NS,"title");
  t.textContent=`${(FACTIONS[c.faction]||[c.faction])[0]}: ${c.account||"без владельца"}\nсила ${Math.round((c.relative_strength||0)*100)}%, командиров ${c.commanders??"?"}`+(flags.length?"\n"+flags.join(", "):"")+(c.captured?`\nзахвачен ${new Date(c.captured).toLocaleString("ru")}`:"");
  g.dataset.castle=c.index;g.setAttribute("tabindex","0");g.setAttribute("role","button");g.setAttribute("aria-label","Замок "+c.index+" "+t.textContent);g.append(t);svg.append(g)}
 return svg}
let warRequest=0;
async function showCastles(force){const request=++warRequest;const box=$("#castleBox"),info=$("#castleInfo");info.textContent="Загружаю…";box.textContent="";
 try{const d=await loadCastles(force);if(request!==warRequest)return;const me=(SET.poeAccount||"").trim().toLowerCase();
  const cnt={};d.list.forEach(c=>cnt[c.faction]=(cnt[c.faction]||0)+1);
  info.textContent=`Лига ${d.league}. Данные GGG`+(d.updated?`, обновлены ${new Date(d.updated).toLocaleTimeString("ru",{hour:"2-digit",minute:"2-digit"})}`:"")+".";
  renderWar(box,d.list,me)}
 catch(e){info.textContent="Не загрузилось: "+e.message}}
$("#castleRefresh").onclick=()=>showCastles(true);
$("#poeAccount").onchange=e=>{SET.poeAccount=e.target.value.trim();saveSettings();if(castleData)showCastles(false)};
let selectedCastle=null,castleFilter="";
function renderWar(box,list,me){box.replaceChildren();
 if(!list.length){box.append(el("small","В этой лиге нет замков."));return}
 const byId=new Map(list.map(c=>[c.index,c])),mine=c=>!!me&&c.account?.toLowerCase()===me;
 const neighbours=c=>(c.adjacent_castle_indices||[]).map(id=>byId.get(id)).filter(Boolean);
 const rivals=c=>neighbours(c).filter(n=>n.faction!==c.faction);
 const strength=c=>Math.round(c.relative_strength*100)+"%";
 const bar=el("div","","warFilters"),layout=el("div","","warLayout"),panel=el("div","","warDetail"),map=castleMap(list,me);
 const chart=el("div","","warChart");chart.append(map);
 const filters=[["","Все",()=>true],...Object.entries(FACTIONS).map(([k,[name]])=>[k,name,c=>c.faction===k]),["front","Граница",c=>rivals(c).length],["events","События",c=>flagText(c.flags).length],["mine","Мои",mine]];
 const buttons=new Map();
 for(const [k,name,test] of filters){
  const n=list.filter(test).length,b=el("button",name+" "+n);
  if(FACTIONS[k])b.style.setProperty("--faction",FACTIONS[k][1]);
  b.disabled=!n;b.onclick=()=>{castleFilter=k;select(list.find(test))};buttons.set(k,b);bar.append(b);
 }
 const picker=el("select");picker.setAttribute("aria-label","Найти владельца или замок");
 picker.onchange=()=>select(byId.get(+picker.value));bar.append(picker);
 const nodes=[...map.querySelectorAll("circle")],edges=[...map.querySelectorAll("line")];
 function select(c){
  selectedCastle=c.index;
  let filter=filters.find(x=>x[0]===castleFilter)?.[2]||filters[0][2];
  if(!filter(c)){castleFilter="";filter=filters[0][2]}
  for(const [key,b] of buttons)b.classList.toggle("on",key===castleFilter);
  picker.replaceChildren(...list.filter(filter).sort((a,b)=>a.index-b.index).map(x=>new Option("№ "+x.index+" · "+(x.account||"Свободен"),x.index)));
  picker.value=c.index;
  const near=neighbours(c);
  for(const node of nodes){
   const item=byId.get(+node.dataset.castle);
   node.classList.toggle("chosen",item===c);node.classList.toggle("near",near.includes(item));
   node.classList.toggle("faded",!filter(item));node.setAttribute("aria-pressed",item===c);
  }
  edges.forEach(e=>e.classList.toggle("active",e.dataset.ends.split(",").includes(String(c.index))));
  panel.replaceChildren(el("small","ЗАМОК № "+c.index+"  ·  "+(FACTIONS[c.faction]?.[0]||c.faction)),el("h2",c.account||"Без владельца"));
  const meter=el("progress");meter.max=1;meter.value=c.relative_strength;meter.style.accentColor=FACTIONS[c.faction]?.[1];meter.title="Относительная сила";
  panel.append(el("b","Сила "+strength(c)+" · командиров "+(c.commanders??"—")),meter,el("small","Координаты "+c.block_x+", "+c.block_y));
  if(c.captured)panel.append(el("small","Захвачен "+new Date(c.captured).toLocaleString("ru")));
  if(me&&!list.some(mine))panel.append(el("small","У указанного аккаунта нет замков."));
  const flags=flagText(c.flags);if(flags.length)panel.append(el("b",flags.join(", ")));
  panel.append(el("h3","Соседи · "+near.length+" / противников "+rivals(c).length));
  for(const n of near.sort((a,b)=>a.relative_strength-b.relative_strength)){
   const btn=el("button","","warNeighbour");btn.style.borderLeftColor=FACTIONS[n.faction]?.[1];
   btn.append(el("span","№ "+n.index+" · "+(n.account||"Свободен")),el("b",strength(n)));
   btn.title=FACTIONS[n.faction]?.[0]||n.faction;btn.onclick=()=>select(n);panel.append(btn);
  }
 }
 for(const node of nodes){
  node.onclick=()=>select(byId.get(+node.dataset.castle));
  node.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();node.onclick()}};
 }
 layout.append(chart,panel);box.append(bar,layout);
 select(byId.get(selectedCastle)||list.find(mine)||list.find(c=>flagText(c.flags).length)||list[0]);
}
