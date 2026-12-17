// ---------- Инструменты ----------
function calc(){const v=id=>+$("#"+id).value||0;
  $("#dpsOut").textContent=Math.round(Math.max(0,v("hit"))*Math.max(0,v("aps"))*(1+Math.max(0,Math.min(v("cc"),100))/100*Math.max(0,v("cb"))/100)).toLocaleString("ru")+" DPS"}
$$("#hit,#aps,#cc,#cb").forEach(i=>i.oninput=calc);
// Two sources. "ggg": the official currency exchange (last full hour, every traded pair) priced in Exalted Orbs
// through direct pairs or via Divine. "ninja": poe.ninja overview. Both return {at,league,src,primary,lines}.
const CX_EX="Metadata/Items/Currency/CurrencyAddModToRare",CX_DIV="Metadata/Items/Currency/CurrencyModValues",CX_CHAOS="Metadata/Items/Currency/CurrencyRerollRare";
const priceSrc=()=>SET.priceSrc==="ninja"?"ninja":"ggg";
function cxPrices(markets){const rate={},vol={};
 for(const m of markets){const[a,b]=m.market_pair||[];if(!a||!b)continue;
  // The hour's average rate is what was traded: B volume / A volume. With no trades, fall back to the
  // geometric mean of the listed lowest and highest ratios ("x of A for y of B"), which is much noisier.
  const va=m.volume_traded?.[a],vb=m.volume_traded?.[b];let g;
  if(va>0&&vb>0)g=vb/va;
  else{const r=[m.lowest_ratio,m.highest_ratio].map(x=>x&&x[b]/x[a]).filter(v=>isFinite(v)&&v>0);if(!r.length)continue;g=Math.sqrt(r[0]*(r[1]??r[0]))}
  (rate[a]??={})[b]=g;(rate[b]??={})[a]=1/g;
  vol[a]=(vol[a]||0)+(m.volume_traded?.[a]||0);vol[b]=(vol[b]||0)+(m.volume_traded?.[b]||0)}
 const divEx=rate[CX_DIV]?.[CX_EX];
 const inEx=id=>id===CX_EX?1:rate[id]?.[CX_EX]??(rate[id]?.[CX_DIV]!=null&&divEx?rate[id][CX_DIV]*divEx:null);
 return Object.keys(rate).map(id=>{const p=inEx(id);const c=CUR[id];return p==null?null:{id,name:c?c[0]:id.split("/").pop(),icon:c?c[1]:"",price:p,volume:(vol[id]||0)*p}}).filter(Boolean).sort((a,b)=>b.volume-a.volume)}
async function loadPrices(force){const src=priceSrc();let c=null;try{c=JSON.parse(localStorage.getItem("poe2h_prices")||"null")}catch(e){}
 if(!force&&c&&c.league===league()&&c.src===src&&Date.now()-c.at<(src==="ggg"?900e3:3600e3)&&Array.isArray(c.lines))return c;
 let data;
 if(src==="ggg"){
  if(!TAURI)throw new Error("официальная биржа доступна только в десктопной сборке");
  const d=await invoke("fetch_exchange",{league:league()}).catch(e=>{throw new Error(String(e))});
  if(!d||!Array.isArray(d.markets))throw new Error("биржа GGG вернула неожиданный формат");
  if(!d.markets.length)throw new Error("на бирже GGG нет рынков лиги «"+league()+"»");
  if(!Object.keys(CUR).length)throw new Error("нет базы предметов: обновите данные на вкладке «Данные»");
  data={at:Date.now(),hour:d.hour*1000,league:league(),src,primary:(CUR[CX_EX]||["Exalted Orb"])[0],lines:cxPrices(d.markets)}}
 else{let d;
  if(TAURI){d=await invoke("fetch_prices",{league:league(),force}).catch(e=>{throw new Error(String(e))})}
  else{if(Date.now()-lastPriceReq<3000)throw new Error("слишком часто, подождите несколько секунд");lastPriceReq=Date.now();
   const r=await fetch(`${PRICE_URL}?league=${encodeURIComponent(league())}&type=Currency`);
   if(!r.ok)throw new Error("poe.ninja HTTP "+r.status);d=await r.json()}
  if(!d||!d.core||!Array.isArray(d.core.items)||!Array.isArray(d.lines))throw new Error("poe.ninja вернул неожиданный формат (лига «"+league()+"» существует?)");
  const names=Object.fromEntries(d.core.items.map(i=>[i.id,i.name])),icons=Object.fromEntries(d.core.items.map(i=>[i.id,i.image?"https://poe.ninja"+i.image:""]));
  data={at:Date.now(),league:league(),src,primary:d.core.primary,lines:d.lines.map(l=>({id:l.id,name:names[l.id]||l.id,icon:icons[l.id]||"",price:l.primaryValue,volume:l.volumePrimaryValue})).sort((a,b)=>b.volume-a.volume)}}
 try{localStorage.setItem("poe2h_prices",JSON.stringify(data))}catch(e){}
 return data}
// Цены: каждая валюта картинкой, сумма в выбранной базе (по умолчанию Divine). Пересчёт: цена валюты / цена базы в основной валюте.
const PRICE_BASE_KEY="poe2h_pricebase";
function shortAmount(x){const i=[1e12,1e9,1e6,1e3].findIndex(n=>Math.abs(x)>=n);return i<0?Math.round(x).toLocaleString("ru"):(x/[1e12,1e9,1e6,1e3][i]).toLocaleString("ru",{maximumFractionDigits:2})+" "+["трлн","млрд","млн","тыс."][i]}
function fmtPrice(x){if(Number.isFinite(x)&&x>=1000)return shortAmount(x);if(!isFinite(x)||x<=0)return"—";if(x>=100)return Math.round(x).toLocaleString("ru");if(x>=1)return x.toFixed(2);if(x>=0.01)return x.toFixed(3);return"1 / "+Math.round(1/x)}
function selectedPriceBase(d){
 return d.lines.find(l=>l.id===localStorage.getItem(PRICE_BASE_KEY)&&l.price>0)||d.lines.find(l=>(l.id==="divine"||l.id===CX_DIV)&&l.price>0)||null;
}
let displayedMarket=null;
function renderPriceCards(d){displayedMarket=d;const t=$("#priceTable");t.textContent="";
 const isDiv=l=>l.id==="divine"||l.id===CX_DIV,isChaos=l=>l.id==="chaos"||l.id===CX_CHAOS;
 const base=selectedPriceBase(d);
 const bar=$("#priceBase");bar.textContent="";bar.append(el("span","Считать в:","wsLbl"));
 const top=[...d.lines].sort((a,b)=>b.volume-a.volume).slice(0,8);
 const pick=[...new Set([d.lines.find(isDiv),d.lines.find(isChaos),...top].filter(Boolean))].slice(0,8);
 pick.forEach(l=>{const b=el("button","","wsBtn"+(base&&base.id===l.id?" on":""));if(l.icon)b.append(pic(l.icon));b.append(el("span",l.name));b.onclick=()=>{localStorage.setItem(PRICE_BASE_KEY,l.id);renderPriceCards(d)};bar.append(b)});
 const denom=base?base.price:0;
 d.lines.filter(l=>l.name.toLowerCase().includes($("#priceQuery").value.trim().toLowerCase())).forEach(l=>{const c=el("div","","pcard");
  if(l.icon){const im=pic(l.icon);im.className="pcImg";c.append(im)}
  c.append(el("b",l.name,"pcName"));
  const v=base&&denom>0?l.price/denom:l.price;
  c.title="Курс "+v.toLocaleString("ru",{maximumSignificantDigits:15})+" · оборот "+(base&&denom>0?l.volume/denom:l.volume).toLocaleString("ru",{maximumSignificantDigits:15});
  c.append(el("div",base?fmtPrice(v):fmtPrice(l.price),"pcVal"));
  c.append(el("small",base?base.name:d.primary,"pcUnit"));
  c.append(el("small",`оборот ${shortAmount(base&&denom>0?l.volume/denom:l.volume)} ${base?base.name:d.primary}`,"pcVol"));
  t.append(c)})}
async function showPrices(force){const info=$("#priceInfo"),t=$("#priceTable");t.textContent="";info.textContent="Загружаю…";
 try{const d=await loadPrices(force);info.textContent=d.src==="ggg"?`Лига ${league()}. Официальная биржа GGG, торги за час с ${new Date(d.hour).toLocaleTimeString("ru",{hour:"2-digit",minute:"2-digit"})}. Цена: средний курс сделок за час.`:`Лига ${league()}. poe.ninja, обновлено ${new Date(d.at).toLocaleString("ru")}.`;renderPriceCards(d)}
 catch(e){info.textContent="Не загрузилось: "+e.message+(e instanceof TypeError?". Браузер не пускает к источнику цен, нужна десктопная сборка":"")}}
$("#priceRefresh").onclick=()=>showPrices(true);
$("#priceSrc").onchange=e=>{SET.priceSrc=e.target.value;saveSettings();showPrices(false)};
function renderCompare(){const a=$("#cA"),b=$("#cB");const keepA=a.value,keepB=b.value;a.textContent="";b.textContent="";
 S.builds.forEach((x,i)=>{a.append(new Option(x.name,i));b.append(new Option(x.name,i))});
 a.value=keepA!==""&&S.builds[keepA]?keepA:S.cur;b.value=keepB!==""&&S.builds[keepB]?keepB:(S.builds.length>1?(S.cur===0?1:0):S.cur);
 // A kept selection can end up on both sides once builds are added or removed: compare with another one
 if(a.value===b.value&&S.builds.length>1)b.value=String(+a.value===0?1:0);
 const A=S.builds[a.value],Bd=S.builds[b.value],o=$("#cmpOut");o.textContent="";
 const tbl=el("div");const head=el("div","","cmpRow");head.append(el("b","Слот"),el("b",A.name),el("b",Bd.name));tbl.append(head);
 [...ALL_SLOTS,...FLASK_SLOTS,...CHARM_SLOTS].forEach(s=>{const x=A.items[s]?.name||"—",y=Bd.items[s]?.name||"—";if(x==="—"&&y==="—"&&!ALL_SLOTS.includes(s))return;const r=el("div","","cmpRow"+(x!==y?" diff":""));r.append(el("span",SLOT_RU[s]||s),el("span",x),el("span",y));tbl.append(r)});
 const names=bb=>(bb.gems||"").split("\n").flatMap(l=>l.split("+")).map(s=>s.trim()).filter(Boolean);
 const ga=new Set(names(A)),gb=new Set(names(Bd));
 o.append(tbl,el("h3","Камни"),el("small",`Только в «${A.name}»: ${[...ga].filter(g=>!gb.has(g)).join(", ")||"—"}`),el("small",`Только в «${Bd.name}»: ${[...gb].filter(g=>!ga.has(g)).join(", ")||"—"}`))}
$("#cA").onchange=renderCompare;$("#cB").onchange=renderCompare;
const toolIds=["pob","dps","prices","castles","compare"];
const toolPanels=[...document.querySelectorAll("#view-tools > div")];
function selectTool(id){
 toolPanels.forEach((p,i)=>{p.hidden=toolIds[i]!==id;p.classList.add("toolpage");p.id="tool-"+toolIds[i]});
 document.querySelectorAll("[data-tool]").forEach(b=>b.classList.toggle("on",b.dataset.tool===id));
 S.tool=id;if(id==="pob")setupCalculation();if(id==="castles")showCastles(false);if(id==="prices")showPrices(false);save();
}
document.querySelectorAll("[data-tool]").forEach(b=>b.onclick=()=>selectTool(b.dataset.tool));
$("#priceQuery").oninput=()=>{if(displayedMarket)renderPriceCards(displayedMarket)};
function renderTools(){calc();$("#priceSrc").value=priceSrc();renderCompare();$("#poeAccount").value=SET.poeAccount||"";selectTool(toolIds.includes(S.tool)?S.tool:"prices")}

// ---------- Данные ----------
function renderData(){const box=$("#dataList");box.textContent="";
 const row=(title,val,note)=>{const r=el("div","","");r.append(el("b",title),el("div",val),el("small",note||""));box.append(r)};
 const rep=MAN.repoe;let pr=null;try{pr=JSON.parse(localStorage.getItem("poe2h_prices")||"null")}catch(e){}
 row("Справочные данные",rep?"загружены":"не загружены",rep?`Версия (Last-Modified): ${rep.version||"?"} · загружено ${new Date(rep.at).toLocaleString("ru")}`:"");
 row("Дерево пассивок (движок poe2-toolkit, данные GGG)",TREE?`${Object.keys(TREE.nodes).length} узлов`:"не загружено",TREE_VER?`Патч ${TREE_VER.patch}, собрано ${new Date(TREE_VER.built).toLocaleString("ru")}, ассеты локально в frontend/tree-assets`:"Ассеты собираются: tools/tree-build");
 row("Цены валют",pr?`${pr.lines.length} позиций, ${pr.src==="ggg"?"официальная биржа GGG":"poe.ninja"}`:"не загружены",pr?`Обновлено ${new Date(pr.at).toLocaleString("ru")}`:"Обновляются во вкладке «Инструменты»");}$("#dataCheck").onclick=()=>refreshData(false);
$("#dataFull").onclick=()=>refreshData(true);
