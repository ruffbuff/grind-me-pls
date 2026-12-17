// ---------- Тултипы игры (poe2-toolkit/tooltip-core, MIT; арт из tooltip-assets) ----------
let TT=null,TTDATA=null,TTICON=null;
async function loadTooltips(){try{TT=await import("../vendor/tooltip-core/index.js");
 [TTDATA,TTICON]=await Promise.all(["tooltip-assets/data.json","tooltip-assets/icons-index.json"].map(p=>fetch(p).then(r=>{if(!r.ok)throw new Error(p);return r.json()})))}
 catch(e){TT=null}}
function ttIcon(name){if(!name||!TTICON)return null;const f=name.replace(/\.dds$/i,"")+(/\.png$/i.test(name)?"":".png");
 const k=TTICON[f]||TTICON[name];return k?"tooltip-assets/"+k:null}
function ttColour(c){return (TTDATA&&TTDATA.colours[c])||c}
function ttSpans(line,parent){line.forEach(sp=>{const e=el("span",sp.text);e.style.color=ttColour(sp.colour);if(sp.keyword)e.className="keyw";parent.append(e)})}
// Отрисовка структуры тултипа игры: шапка (левая, средняя, правая часть), строки по секциям
function renderTT(box,tip){box.textContent="";
 if(tip.header){const h=el("div","","ttHdr");const L=ttIcon(tip.header.left),M=ttIcon(tip.header.middle),R=ttIcon(tip.header.right);
  if(L){const i=el("img");i.src=L;h.append(i)}
  const mid=el("div","","ttMid");if(M)mid.style.backgroundImage=`url("${M}")`;
  const t=el("div","","ttTitle");ttSpans(tip.title,t);mid.append(t);h.append(mid);
  if(R){const i=el("img");i.src=R;h.append(i)}
  box.append(h)}
 else{const t=el("div","","ttTitle ttPlain");ttSpans(tip.title,t);box.append(t)}
 tip.sections.forEach((sec,si)=>{if(si>0)box.append(el("div","","ttSep"));
  const s=el("div","",tip.align==="center"?"ttSec center":"ttSec");
  sec.forEach(line=>{const d=el("div","","ttLine");ttSpans(line,d);s.append(d)});
  box.append(s)})}
function gameTip(input){if(!TT||!TTDATA)return null;try{return TT.buildTooltip(input,TTDATA)||null}catch(e){console.warn("tooltip",e);return null}}
// Предметы для тултипа игры: данные item-extractor / mod-extractor (frontend/item-assets, локально, не в git)
let ITEMDATA=null,ITEMDATA_P=null;
function loadItemData(){if(!ITEMDATA_P)ITEMDATA_P=Promise.all(["item-assets/items.json","item-assets/mods.json","item-assets/descriptions.json"].map(p=>fetch(p).then(r=>{if(!r.ok)throw new Error(p);return r.json()})))
 .then(([items,mods,desc])=>{ITEMDATA={items,mods,desc,index:modIndex(mods)};return ITEMDATA})
 .catch(e=>{console.warn("item data",e);ITEMDATA_P=null;return null});return ITEMDATA_P}
// Строка мода без чисел: "+(9-16) to Armour" и "+12 to Armour" совпадают как "+# to Armour"
function normStat(s){return s.replace(/\(\d+(?:\.\d+)?-\d+(?:\.\d+)?\)/g,"#").replace(/\d+(?:\.\d+)?/g,"#")}
function modIndex(mods){const idx=new Map();for(const[id,m]of Object.entries(mods)){const st=m.stats||[];if(st.length!==1||st[0].includes("\n"))continue;
 const k=normStat(st[0]),n=(k.match(/#/g)||[]).length;if(!n||(m.rolls||[]).length!==n)continue;
 if(!idx.has(k))idx.set(k,[]);idx.get(k).push({id,rolls:m.rolls})}return idx}
function matchMod(line,idx){const cands=idx.get(normStat(line));if(!cands)return null;const vals=(line.match(/\d+(?:\.\d+)?/g)||[]).map(Number);
 const fit=cands.find(c=>c.rolls.every((r,i)=>vals[i]>=r.min&&vals[i]<=r.max))||cands[0];return{id:fit.id,values:vals}}
// Тултип предмета по тексту (как в игре). null, если данных мало: тогда остаётся текстовый тултип
// Камни и поддержки: тултип игры из gem-assets (gem-extractor). Файл большой, грузится при первом наведении
let GEMDATA=null,GEMDATA_P=null,GEM_NAME=null;
function loadGemData(){if(!GEMDATA_P)GEMDATA_P=fetch("gem-assets/gems.json").then(r=>{if(!r.ok)throw new Error("gem-assets");return r.json()})
 .then(d=>{GEMDATA=d;GEM_NAME=new Map(Object.entries(d.gems).map(([id,g])=>[String(g.name).toLowerCase(),id]));return d})
 .catch(e=>{console.warn("gems",e);GEMDATA_P=null;return null});return GEMDATA_P}
function gemTooltipByName(name){if(!GEMDATA||!TT)return null;const id=GEM_NAME.get(String(name||"").toLowerCase());if(!id)return null;
 return gameTip({kind:"gem",gem:GEMDATA.gems[id],scaling:GEMDATA.scaling[id],requirement:GEMDATA.requirements[id]})}
function showGemTip(name,x,y){if(!GEMDATA){loadGemData().then(d=>{if(d)showGemTip(name,x,y)});return}
 const t=gemTooltipByName(name);if(!t)return;if(!TIP){TIP=el("div","","tip");TIP.hidden=true;document.body.append(TIP)}
 TIP.textContent="";TIP.className="tip poe gtip";renderTT(TIP,t);TIP.hidden=false;positionTip(x,y)}
function gemHover(node,name){node.onmouseenter=e=>showGemTip(name,e.clientX,e.clientY);node.onmousemove=e=>positionTip(e.clientX,e.clientY);node.onmouseleave=hideTip}
$("#modFind").oninput=()=>renderModList();
document.querySelectorAll(".modFilter button").forEach(b=>b.onclick=()=>{MODFILT=b.dataset.f;document.querySelectorAll(".modFilter button").forEach(x=>x.classList.toggle("on",x===b));renderModList()});
$("#modBtn").onclick=()=>{$("#pickDlg").close();openModEditor(slot)};
// Подсказка слота из файла Build Planner: первая строка — предмет, дальше строки модов с номерами ("1. 27% increased Spirit")
function hintTip(s){const h=curHints()[s];if(!h||!h.text||!TT||!ITEMDATA)return null;
 const lines=h.text.split("\n").map(x=>x.trim()).filter(Boolean);const want=(lines[0]||h.name||"").trim();
 const key=ITEMDATA.items[want]?want:(h.name&&ITEMDATA.items[h.name]?h.name:null);if(!key)return null;
 const explicits=[];let unmatched=0;
 for(const l0 of lines.slice(1)){const l=l0.replace(/^\d+\.\s*/,"");const m=matchMod(l,ITEMDATA.index);if(m)explicits.push(m);else unmatched++}
 if(unmatched)return null;
 const item=ITEMDATA.items[key];
 return gameTip({kind:"item",name:key,item,mods:ITEMDATA.mods,descriptions:ITEMDATA.desc,rarity:item.rarity==="unique"?"unique":"normal",explicits})}
function itemTip(it){if(it&&!it.text&&it.mods&&it.mods.length&&TT&&ITEMDATA&&ITEMDATA.items[it.name]){return gameTip({kind:"item",name:it.name,item:ITEMDATA.items[it.name],mods:ITEMDATA.mods,descriptions:ITEMDATA.desc,rarity:ITEMDATA.items[it.name].rarity==="unique"?"unique":"rare",title:it.title||undefined,explicits:it.mods.map(x=>({id:x.id,values:x.values}))})}
 if(!it||!it.text||!TT||!ITEMDATA)return null;const p=parseItem(it.text);
 const baseKey=(/unique/i.test(p.rarity)?[p.name,p.base]:[p.base,p.name]).map(baseOfName).find(k=>k&&ITEMDATA.items[k]);const item=baseKey&&ITEMDATA.items[baseKey];if(!item)return null;
 const explicits=[];let unmatched=0;
 // The game marks lines: implicits, runes and enchants come from the base, crafted/fractured/desecrated are still explicits
 for(const l0 of p.mods){if(/^\{/.test(l0)||/\((implicit|rune|enchant)\)$/i.test(l0))continue;
  const l=l0.replace(/\s*\((crafted|fractured|desecrated)\)$/i,"");const m=matchMod(l,ITEMDATA.index);if(m)explicits.push(m);else unmatched++}
 if(unmatched)return null;
 const rarity=p.rarity.toLowerCase();const named=rarity!=="normal"&&p.name!==baseKey;
 return gameTip({kind:"item",name:baseKey,item,mods:ITEMDATA.mods,descriptions:ITEMDATA.desc,rarity:["normal","magic","rare","unique"].includes(rarity)?rarity:undefined,title:named?p.name:undefined,explicits})}
