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
 svg.setAttribute("role","img");svg.setAttribute("aria-label","Схема замков атласа по фракциям");
 const byIdx=new Map(list.map(c=>[c.index,c]));const seen=new Set();
 for(const c of list)for(const j of c.adjacent_castle_indices||[]){const o=byIdx.get(j);const k=Math.min(c.index,j)+":"+Math.max(c.index,j);
  if(!o||seen.has(k))continue;seen.add(k);const[a,b]=[at(c),at(o)];const l=document.createElementNS(NS,"line");
  l.setAttribute("x1",a[0]);l.setAttribute("y1",a[1]);l.setAttribute("x2",b[0]);l.setAttribute("y2",b[1]);
  l.setAttribute("class",c.faction===o.faction?"cl":"cl front");svg.append(l)}
 for(const c of list){const[x,y]=at(c),g=document.createElementNS(NS,"circle");
  g.setAttribute("cx",x);g.setAttribute("cy",y);g.setAttribute("r",(3+5*Math.max(0,Math.min(1,c.relative_strength||0))).toFixed(1));
  g.setAttribute("fill",(FACTIONS[c.faction]||["",'#888'])[1]);
  const mine=me&&c.account&&c.account.toLowerCase()===me;const flags=flagText(c.flags);
  g.setAttribute("class","cc"+(mine?" mine":"")+(flags.length?" flagged":""));
  const t=document.createElementNS(NS,"title");
  t.textContent=`${(FACTIONS[c.faction]||[c.faction])[0]}: ${c.account||"без владельца"}\nсила ${Math.round((c.relative_strength||0)*100)}%, командиров ${c.commanders??"?"}`+(flags.length?"\n"+flags.join(", "):"")+(c.captured?`\nзахвачен ${new Date(c.captured).toLocaleString("ru")}`:"");
  g.append(t);svg.append(g)}
 return svg}
async function showCastles(force){const box=$("#castleBox"),info=$("#castleInfo");info.textContent="Загружаю…";box.textContent="";
 try{const d=await loadCastles(force),me=(SET.poeAccount||"").trim().toLowerCase();
  const cnt={};d.list.forEach(c=>cnt[c.faction]=(cnt[c.faction]||0)+1);
  info.textContent=`Лига ${d.league}. Данные GGG`+(d.updated?`, обновлены ${new Date(d.updated).toLocaleTimeString("ru",{hour:"2-digit",minute:"2-digit"})}`:"")+".";
  const leg=el("div","","cleg");Object.entries(FACTIONS).forEach(([k,[ru,col]])=>{const s=el("span","","clegI");const sw=el("i");sw.style.background=col;s.append(sw,el("span",`${ru} ${cnt[k]||0}`));leg.append(s)});
  box.append(leg,castleMap(d.list,me));
  const hot=d.list.filter(c=>flagText(c.flags).length),mine=me?d.list.filter(c=>c.account&&c.account.toLowerCase()===me):[];
  if(mine.length){box.append(el("b",`Ваши замки: ${mine.length}`));mine.forEach(c=>box.append(el("div",`${(FACTIONS[c.faction]||[c.faction])[0]}, сила ${Math.round(c.relative_strength*100)}%, командиров ${c.commanders}`+(flagText(c.flags).length?", "+flagText(c.flags).join(", "):""),"crow")))}
  else if(me)box.append(el("small",`У аккаунта ${SET.poeAccount} замков нет. Имя пишется как в игре, с #номером.`));
  box.append(el("small",hot.length?`Сейчас с событиями: ${hot.length} (${[...new Set(hot.flatMap(c=>flagText(c.flags)))].join(", ")}).`:"Сейчас ни один замок не под атакой."))}
 catch(e){info.textContent="Не загрузилось: "+e.message}}
$("#castleRefresh").onclick=()=>showCastles(true);
$("#poeAccount").onchange=e=>{SET.poeAccount=e.target.value.trim();saveSettings();if(castleData)showCastles(false)};
