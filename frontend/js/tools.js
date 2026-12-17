// ---------- Инструменты ----------
function calc(){const v=id=>+$("#"+id).value||0;
  $("#dpsOut").textContent=Math.round(v("hit")*v("aps")*(1+Math.min(v("cc"),100)/100*v("cb")/100)).toLocaleString("ru")+" DPS"}
$$("#hit,#aps,#cc,#cb").forEach(i=>i.oninput=calc);
async function loadPrices(force){let c=null;try{c=JSON.parse(localStorage.getItem("poe2h_prices")||"null")}catch(e){}
 if(!force&&c&&c.league===league()&&Date.now()-c.at<3600e3&&Array.isArray(c.lines)&&c.lines.every(l=>l.icon!==undefined&&l.id))return c;
 let d;
 if(TAURI){d=await invoke("fetch_prices",{league:league(),force}).catch(e=>{throw new Error(String(e))})}
 else{if(Date.now()-lastPriceReq<3000)throw new Error("слишком часто, подождите несколько секунд");lastPriceReq=Date.now();
  const r=await fetch(`${PRICE_URL}?league=${encodeURIComponent(league())}&type=Currency`);
  if(!r.ok)throw new Error("poe.ninja HTTP "+r.status);d=await r.json()}
 if(!d||!d.core||!Array.isArray(d.core.items)||!Array.isArray(d.lines))throw new Error("poe.ninja вернул неожиданный формат (лига «"+league()+"» существует?)");
 const names=Object.fromEntries(d.core.items.map(i=>[i.id,i.name])),icons=Object.fromEntries(d.core.items.map(i=>[i.id,i.image?"https://poe.ninja"+i.image:""]));
 const data={at:Date.now(),league:league(),primary:d.core.primary,lines:d.lines.map(l=>({id:l.id,name:names[l.id]||l.id,icon:icons[l.id]||"",price:l.primaryValue,volume:l.volumePrimaryValue})).sort((a,b)=>b.volume-a.volume)};
 try{localStorage.setItem("poe2h_prices",JSON.stringify(data))}catch(e){}
 return data}
// Цены: каждая валюта картинкой, сумма в выбранной базе (по умолчанию Divine). Пересчёт: цена валюты / цена базы в основной валюте.
const PRICE_BASE_KEY="poe2h_pricebase";
function fmtPrice(x){if(!isFinite(x)||x<=0)return"—";if(x>=100)return Math.round(x).toLocaleString("ru");if(x>=1)return x.toFixed(2);if(x>=0.01)return x.toFixed(3);return"1 / "+Math.round(1/x)}
function renderPriceCards(d){const t=$("#priceTable");t.textContent="";
 const base=d.lines.find(l=>l.id===(localStorage.getItem(PRICE_BASE_KEY)||"divine"))||d.lines.find(l=>l.id==="divine")||null;
 const bar=$("#priceBase");bar.textContent="";bar.append(el("span","Считать в:","wsLbl"));
 const top=[...d.lines].sort((a,b)=>b.volume-a.volume).slice(0,8);
 const pick=[...new Set([...["divine","chaos"].map(id=>d.lines.find(l=>l.id===id)).filter(Boolean),...top])].slice(0,8);
 pick.forEach(l=>{const b=el("button","","wsBtn"+(base&&base.id===l.id?" on":""));if(l.icon)b.append(pic(l.icon));b.append(el("span",l.name));b.onclick=()=>{localStorage.setItem(PRICE_BASE_KEY,l.id);renderPriceCards(d)};bar.append(b)});
 const denom=base?base.price:0;
 d.lines.slice(0,80).forEach(l=>{const c=el("div","","pcard");
  if(l.icon){const im=pic(l.icon);im.className="pcImg";c.append(im)}
  c.append(el("b",l.name,"pcName"));
  const v=base&&denom>0?l.price/denom:l.price;
  c.append(el("div",base?fmtPrice(v):fmtPrice(l.price),"pcVal"));
  c.append(el("small",base?base.name:d.primary,"pcUnit"));
  c.append(el("small",`объём ${Math.round(l.volume).toLocaleString("ru")}`,"pcVol"));
  t.append(c)})}
async function showPrices(force){const info=$("#priceInfo"),t=$("#priceTable");t.textContent="";info.textContent="Загружаю…";
 try{const d=await loadPrices(force);info.textContent=`Лига: ${league()} · обновлено ${new Date(d.at).toLocaleString("ru")}`;renderPriceCards(d)}
 catch(e){info.textContent="Не загрузилось: "+e.message+(e instanceof TypeError?". Браузер не может обращаться к poe.ninja, нужна десктопная сборка":"")}}
$("#priceRefresh").onclick=()=>showPrices(true);
function renderCompare(){const a=$("#cA"),b=$("#cB");const keepA=a.value,keepB=b.value;a.textContent="";b.textContent="";
 S.builds.forEach((x,i)=>{a.append(new Option(x.name,i));b.append(new Option(x.name,i))});
 a.value=keepA!==""&&S.builds[keepA]?keepA:S.cur;b.value=keepB!==""&&S.builds[keepB]?keepB:(S.builds.length>1?(S.cur===0?1:0):S.cur);
 const A=S.builds[a.value],Bd=S.builds[b.value],o=$("#cmpOut");o.textContent="";
 const tbl=el("div");const head=el("div","","cmpRow");head.append(el("b","Слот"),el("b",A.name),el("b",Bd.name));tbl.append(head);
 [...ALL_SLOTS,...FLASK_SLOTS,...CHARM_SLOTS].forEach(s=>{const x=A.items[s]?.name||"—",y=Bd.items[s]?.name||"—";if(x==="—"&&y==="—"&&!ALL_SLOTS.includes(s))return;const r=el("div","","cmpRow"+(x!==y?" diff":""));r.append(el("span",SLOT_RU[s]||s),el("span",x),el("span",y));tbl.append(r)});
 const names=bb=>(bb.gems||"").split("\n").flatMap(l=>l.split("+")).map(s=>s.trim()).filter(Boolean);
 const ga=new Set(names(A)),gb=new Set(names(Bd));
 o.append(tbl,el("h3","Камни"),el("small",`Только в «${A.name}»: ${[...ga].filter(g=>!gb.has(g)).join(", ")||"—"}`),el("small",`Только в «${Bd.name}»: ${[...gb].filter(g=>!ga.has(g)).join(", ")||"—"}`))}
$("#cA").onchange=renderCompare;$("#cB").onchange=renderCompare;
function renderTools(){calc();renderCompare();if(!$("#priceTable").children.length)showPrices(false)}

// ---------- Данные ----------
function renderData(){const box=$("#dataList");box.textContent="";
 const row=(title,val,note)=>{const r=el("div","","");r.append(el("b",title),el("div",val),el("small",note||""));box.append(r)};
 const rep=MAN.repoe;let pr=null;try{pr=JSON.parse(localStorage.getItem("poe2h_prices")||"null")}catch(e){}
 row("Справочные данные",rep?"загружены":"не загружены",rep?`Версия (Last-Modified): ${rep.version||"?"} · загружено ${new Date(rep.at).toLocaleString("ru")}`:"");
 row("Дерево пассивок (движок poe2-toolkit, данные GGG)",TREE?`${Object.keys(TREE.nodes).length} узлов`:"не загружено",TREE_VER?`Патч: ${TREE_VER.patch} · собрано ${new Date(TREE_VER.built).toLocaleString("ru")} · ассеты локально в frontend/tree-assets`:"Ассеты собираются: tools/tree-build");
 row("Цены (poe.ninja)",pr?`${pr.lines.length} валют`:"не загружены",pr?`Обновлено ${new Date(pr.at).toLocaleString("ru")}`:"Обновляются во вкладке «Инструменты»");}$("#dataCheck").onclick=()=>refreshData(false);
$("#dataFull").onclick=()=>refreshData(true);
