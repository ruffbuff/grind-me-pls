const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const TAURI=!!window.__TAURI__,invoke=TAURI?window.__TAURI__.core.invoke:null;
// Default league; the user can change it in Settings (SET.league)
const DEFAULT_LEAGUE="Conquerors of Wraeclast";
const league=()=>(SET&&SET.league)||DEFAULT_LEAGUE;
const DATA="https://repoe-fork.github.io/poe2/",IMG="https://image.ggpk.exposed/poe2/",PRICE_URL="https://poe.ninja/poe2/api/economy/exchange/current/overview";
const FIXED_SLOTS=["Helmet","Body Armour","Gloves","Boots","Amulet","Ring 1","Ring 2","Belt"];
// Два набора оружия: Weapon N + Offhand N (как в Build Planner: Weapon1/Offhand1, Weapon2/Offhand2)
const ALL_SLOTS=["Weapon 1","Offhand 1","Weapon 2","Offhand 2",...FIXED_SLOTS];
// Слоты активного набора: два оружия выбранного набора и остальные слоты
// Один переключатель набора оружия: b.wset = 1 или 2, меняет оружие и вторую руку вместе (как на Maxroll)
function wsOf(b){return b.wset===2?2:1}
function curSlots(b){const n=wsOf(b);return [`Weapon ${n}`,`Offhand ${n}`,...FIXED_SLOTS]}
// Импорт PoB: в PoB вторая рука названа "Weapon 2", а набор 2 — "Weapon 1 Swap" / "Weapon 2 Swap"
const POB_SLOTS=[["Weapon 1","Weapon 1"],["Offhand 1","Weapon 2"],["Weapon 2","Weapon 1 Swap"],["Offhand 2","Weapon 2 Swap"],...FIXED_SLOTS.map(x=>[x,x])];
const GROUPS=[["own","Мои билды"],["scratch","Билды с нуля"],["foreign","Чужие билды"],["creators","От создателей"]];
const GEAR=new Set(["Helmet","Body Armour","Gloves","Boots","Belt","Amulet","Ring","One Hand Sword","Two Hand Sword","One Hand Axe","Two Hand Axe","One Hand Mace","Two Hand Mace","Spear","Claw","Dagger","Warstaff","Flail","Wand","Staff","Bow","Crossbow","Sceptre","TowerShield","Targe","CrestShield","Buckler","Focus","Shield","Focii","Mace","Sword","Tower Shield","Crest Shield","Quarterstaff","Trap","Talisman","Quiver","Flask","Charm"]);
const uid=()=>Math.random().toString(36).slice(2,10);
const blank=(name,group="scratch")=>({id:uid(),name,group,cls:"",link:"",gems:"",notes:"",items:{},stages:[],tree:{cls:null,asc:"",nodes:[],total:0}});
const el=(tag,text="",cls="")=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e};
// Only http(s) links leave the app: a build file or a model answer must not smuggle javascript: or file: URLs
const safeUrl=u=>{try{const x=new URL(String(u||"").trim());return /^https?:$/.test(x.protocol)?x.href:null}catch(e){return null}};
// External link: in the desktop app through the opener plugin (the webview does not open target=_blank), in a browser a new tab
function openExternal(u){const url=safeUrl(u);if(!url)return;
 if(TAURI)invoke("plugin:opener|open_url",{url}).catch(e=>flash("Не удалось открыть ссылку: "+e));else window.open(url,"_blank","noopener")}
function linkEl(text,url,cls=""){const a=el("a",text,cls);const u=safeUrl(url);if(!u)return el("span",text,cls);a.href=u;a.rel="noopener";
 a.onclick=e=>{e.preventDefault();openExternal(u)};return a}
const IMG_MEM=new Map();
function imgSrc(url){if(!TAURI)return Promise.resolve(url);
 if(!IMG_MEM.has(url))IMG_MEM.set(url,invoke("img_cache",{url}).catch(()=>url));
 return IMG_MEM.get(url)}
// Предзагрузка всех картинок базы и камней в фоне: один раз на старте, пачками по 48 (Rust качает по 8 параллельно)
async function prefetchImages(){if(!TAURI||!DB.length)return;
 const set=new Set();DB.forEach(d=>d.img&&set.add(d.img));GEMS.forEach(g=>g.icon&&set.add(g.icon));
 const list=[...set].filter(u=>/^https:\/\/(image\.ggpk\.exposed|assets\.poe\.ninja)\//.test(u));
 let done=0;
 for(let i=0;i<list.length;i+=48){try{await invoke("img_prefetch",{urls:list.slice(i,i+48)})}catch(e){console.warn("prefetch",e)}
  done=Math.min(list.length,i+48)}
 console.info(`images prefetched: ${done}`)}
const pic=src=>{const i=el("img");i.alt="";i.loading="lazy";i.onerror=()=>i.remove();imgSrc(src).then(u=>{i.src=u});return i};
const timeout=(p,ms=6000)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error("таймаут")),ms))]);
const flash=t=>{clearTimeout(flash.t);$("#flash").textContent=t};
// Removal without a confirm dialog: the action happens at once and the status line offers to take it back
function undoFlash(text,restore){const f=$("#flash");flash(text);const b=el("button","Вернуть","undoBtn");
 b.onclick=()=>{clearTimeout(flash.t);restore();flash("Возвращено")};f.append(" ",b);flash.t=setTimeout(()=>{if(b.isConnected)f.textContent=""},10000)}
async function fetchJSON(n){const r=await fetch(DATA+n+".min.json");if(!r.ok)throw new Error(n+": HTTP "+r.status);return r.json()}
async function getJSON(url,headers={}){const r=await fetch(url,{headers});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error?.message||("HTTP "+r.status));return d}

// ---------- Хранилище ----------
// Десктоп: JSON-файлы через Rust. Браузер: IndexedDB (больше лимита localStorage).
const idb={db:null,open(){return this.db??=new Promise((res,rej)=>{const r=indexedDB.open("poe2h",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>res(this.db=r.result);r.onerror=()=>rej(r.error)})},
 async get(k){const db=await this.open();return new Promise((res,rej)=>{const q=db.transaction("kv").objectStore("kv").get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})},
 async set(k,v){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction("kv","readwrite");t.objectStore("kv").put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}};
const DS={
 async get(n){if(TAURI){const s=await invoke("store_read",{name:n});try{return s?JSON.parse(s):null}catch(e){console.warn("store "+n+" is not valid JSON",e);return null}}return timeout(idb.get(n)).catch(()=>null)},
 async set(n,v){if(TAURI)return invoke("store_write",{name:n,data:JSON.stringify(v)});return timeout(idb.set(n,v)).catch(()=>{})}};

// ---------- Состояние ----------
let S={builds:[blank("Мой билд")],cur:0,view:"build",tab:"overview"};
let SET={provider:"claude",model:"claude-sonnet-5-5",models:{claude:[],openai:[]},remember:false,theme:"system",uiZoom:100,nodeScale:1.6};
let KEY="",MAN={},DB=[],GEMS=[],GEMMAP=new Map(),TREE=null,ADJ=null,CUR={};
let treeCls=0,treeAsc="",allocSet=new Set(),drag=null;
let sureId=null,impGroup="own",usage={in:0,out:0},busy=false,lastPriceReq=0;
const B=()=>S.builds[S.cur];
function migrate(b){b.id=b.id||uid();b.variants=b.variants||[];b.group=b.group||"scratch";b.items=b.items||{};b.stages=b.stages||[];b.gems=b.gems||"";b.notes=b.notes||"";
 b.tree=Object.assign({cls:null,asc:"",nodes:[],total:0},b.tree||{});if(!Array.isArray(b.tree.nodes))b.tree.nodes=[]}
// Saving is debounced: typing in a field used to rewrite the whole builds file on every key.
// STORE_LOCKED: the builds file exists but could not be read or parsed; never overwrite it with an empty state.
let SAVE_T=null,STORE_LOCKED=false;
function save(){if(STORE_LOCKED)return;clearTimeout(SAVE_T);SAVE_T=setTimeout(saveNow,400)}
function saveNow(){clearTimeout(SAVE_T);SAVE_T=null;if(STORE_LOCKED)return;const data=JSON.stringify(S);
 if(TAURI)return invoke("store_write",{name:"builds",data}).catch(e=>flash("Не записан файл билдов: "+e));
 try{localStorage.setItem("poe2h",data)}catch(e){flash("Не удалось сохранить")}}
// Flush a pending save when the window is hidden or closed
addEventListener("visibilitychange",()=>{if(document.hidden&&SAVE_T)saveNow()});
addEventListener("beforeunload",()=>{if(SAVE_T)saveNow()});
function saveSettings(){const v={tradeKey:!!SET.tradeKey,provider:SET.provider,model:SET.model,models:SET.models,remember:SET.remember,theme:SET.theme,uiZoom:SET.uiZoom,nodeScale:SET.nodeScale,league:SET.league||"",priceSrc:SET.priceSrc||"ggg",poeAccount:SET.poeAccount||"",modelBy:SET.modelBy||{}};
 if(TAURI)invoke("store_write",{name:"settings",data:JSON.stringify(v)}).catch(()=>{});else localStorage.setItem("poe2h_settings",JSON.stringify(v))}
async function loadState(){let raw=null,readErr=null;try{raw=TAURI?await invoke("store_read",{name:"builds"}):localStorage.getItem("poe2h")}catch(e){readErr=e}
 let p=null,parseErr=null;try{p=raw?JSON.parse(raw):null}catch(e){parseErr=e}
 if(p&&Array.isArray(p.builds)&&p.builds.length)S=p;
 else if(!(p&&Array.isArray(p.builds))&&(readErr||parseErr||(raw&&raw.trim()))){
  // The file is there but unusable: keep a copy and do not write over it in this session
  STORE_LOCKED=true;if(TAURI&&raw)invoke("store_write",{name:"builds_broken_"+Date.now(),data:raw}).catch(()=>{});
  setTimeout(()=>flash("Файл билдов не прочитан ("+String(readErr||parseErr||"формат")+"). Изменения не сохраняются, копия файла сохранена."),0)}
 S.builds.forEach(migrate);S.cur=Math.min(Math.max(0,S.cur||0),S.builds.length-1);S.view=S.view||"build";S.tab=S.tab||"overview"}
async function loadSettings(){try{const raw=TAURI?await invoke("store_read",{name:"settings"}):localStorage.getItem("poe2h_settings");if(raw)SET=Object.assign(SET,JSON.parse(raw))}catch(e){}
 if(TAURI&&SET.remember)KEY=await invoke("load_key",{provider:SET.provider}).catch(()=>"")}

// ---------- Данные: загрузка, кэш, версии ----------
const pickItems=(o,unique)=>Object.values(o).filter(v=>v.name&&GEAR.has(v.item_class)&&v.visual_identity?.dds_file&&v.release_state!=="unreleased").map(v=>({name:v.name,unique,cls:v.item_class,img:IMG+v.visual_identity.dds_file+"?format=png"}));
function applyRepoe(r){DB=r.items;GEMS=r.gems;GEMMAP=new Map(GEMS.map(g=>[g.name.toLowerCase(),g]));if(r.mods)MODS=r.mods;if(r.bases)BASES=r.bases;if(r.cur)CUR=r.cur;if(typeof indexBP==="function")indexBP()}
function compactMods(raw){return Object.entries(raw).filter(([k,v])=>v.domain==="item"&&(v.generation_type==="prefix"||v.generation_type==="suffix"))
 .map(([k,v])=>({id:k,name:v.name||"",gen:v.generation_type,grp:(v.groups&&v.groups[0])||v.type||k,rl:v.required_level||0,sw:(v.spawn_weights||[]).map(x=>[x.tag,x.weight]),text:(v.text||"").replace(/\[([^\]|]+)\|?([^\]]*)\]/g,(_,a,b)=>b||a)}))}
// Non-gear items (currency, omens, splinters, runes...) by game id: the official exchange names markets by these ids
function compactCur(b){const o={};for(const[id,v]of Object.entries(b))if(v.name&&!GEAR.has(v.item_class)&&v.release_state!=="unreleased")o[id]=[v.name,v.visual_identity?.dds_file?IMG+v.visual_identity.dds_file+"?format=png":""];return o}
function compactBases(b){return Object.values(b).filter(v=>v.name&&GEAR.has(v.item_class)&&v.release_state!=="unreleased").map(v=>({name:v.name,cls:v.item_class,tags:v.tags||[],dl:v.drop_level||0}))}
async function loadCached(){try{const r=await DS.get("repoe");if(r&&r.items)applyRepoe(r);MAN=(await DS.get("manifest"))||{}}catch(e){console.warn("cache",e);MAN={}}}
async function refreshData(force){
 flash("Проверяю данные…");const errs=[];let changed=false;
 try{let rv=null;try{const h=await timeout(fetch(DATA+"base_items.min.json",{method:"HEAD"}),8000);rv=h.ok?h.headers.get("last-modified"):null}catch(e){}
  if(force||!DB.length||!MODS.length||!MODS[0].grp||!GEMS.some(g=>g.seg)||!Object.keys(CUR).length||!MAN.repoe?.gearV3||(rv&&MAN.repoe.version!==rv)){
   const [u,b,g]=await Promise.all([fetchJSON("uniques"),fetchJSON("base_items"),fetchJSON("skill_gems")]);
   const supName={};Object.values(g).forEach(x=>{if(x.base_item?.id&&x.base_item?.display_name)supName[x.base_item.id]=x.base_item.display_name});
   const MODSRAW=await fetchJSON("mods");
   const r={mods:compactMods(MODSRAW),bases:compactBases(b),cur:compactCur(b),items:[...pickItems(u,true),...pickItems(b,false)],
    gems:Object.values(g).filter(x=>x.base_item?.display_name&&x.icon_dds_file&&x.base_item.release_state!=="unreleased").map(x=>({name:x.base_item.display_name,icon:IMG+x.icon_dds_file+"?format=png",seg:segOf(x.base_item.id),t:x.gem_type||"",c:x.color||"",sup:(x.recommended_supports||[]).map(id=>supName[id]).filter(Boolean)}))};
   applyRepoe(r);await DS.set("repoe",r);MAN.repoe={gearV3:true,version:rv||"",at:Date.now()};changed=true}}
 catch(e){errs.push("база RePoE: "+e.message)}
 await DS.set("manifest",MAN).catch(()=>{});
 // Re-render only when the data changed: a full render resets the stage switch and open views
 renderData();if(changed){renderAll();if(S.tab==="gems")renderCatalog();if(S.view==="craft")renderCraft();if($("#pickDlg").open)renderPicker()}
 flash(errs.length?"Не всё обновилось: "+errs.join("; "):"Данные актуальны");}
