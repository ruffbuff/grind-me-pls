// ---------- Build Planner: файлы *.build (схема из официальной документации GGG) ----------
let STR2SKILL={},SKILL2STR={},GEMSEG2NAME={},NAME2GEMSEG={};
const segOf=id=>String(id||"").split("/").pop();
// Соответствия: строковый id пассивы <-> числовой id узла, имя гема <-> последний сегмент Metadata-пути
let RAWTREE=null;
function indexBP(){STR2SKILL={};SKILL2STR={};
 // stringId есть в сыром data.json (адаптер tree-core его не переносит)
 if(RAWTREE)for(const [k,n] of Object.entries(RAWTREE.nodes||{})){if(n.stringId){STR2SKILL[n.stringId]=String(k);SKILL2STR[String(k)]=n.stringId}}
 GEMSEG2NAME={};NAME2GEMSEG={};
 for(const g of GEMS)if(g.seg){GEMSEG2NAME[g.seg]=g.name;NAME2GEMSEG[g.name.toLowerCase()]=g.seg}}
function gemNameOf(sk){const id=typeof sk==="string"?sk:sk.id;const seg=segOf(id);return GEMSEG2NAME[seg]||GEMDATA?.gems[seg]?.name||seg}
function gemIdOf(name){const seg=NAME2GEMSEG[String(name).trim().toLowerCase()]||GEM_NAME?.get(String(name).trim().toLowerCase());return seg?"Metadata/Items/Gems/"+seg:null}
function ascByInternal(internal){for(const c of CLS_JSON||[])for(const a of c.ascendancies||[])if(a.internalId===internal)return{id:a.id,classId:c.id};return null}

// Файл Build Planner -> билд приложения
function bpSlot(id){const digit=(String(id).match(/\d+$/)||[""])[0],k=String(id).toLowerCase().replace(/\d+$/,"");
 const map={weapon:digit==="2"?"Weapon 2":"Weapon 1",offhand:digit==="2"?"Offhand 2":"Offhand 1",helm:"Helmet",helmet:"Helmet",body:"Body Armour",bodyarmour:"Body Armour",chest:"Body Armour",gloves:"Gloves",glove:"Gloves",boots:"Boots",boot:"Boots",amulet:"Amulet",ring:digit==="2"?"Ring 2":"Ring 1",belt:"Belt"};
 return map[k]||null}
function slotHintsFrom(list){const out={};list.forEach(s=>{const sl=bpSlot(s.inventory_id);if(!sl)return;
 const lines=String(s.additional_text||"").split("\n").map(x=>x.trim()).filter(Boolean);
 out[sl]={name:s.unique_name||lines[0]||"",text:(s.unique_name?lines:lines.slice(1)).join("\n")}});return out}
// Файлы папки Build Planner: "Act 1-2 - [1.0] Cold Disciple of Varash.build" и т.п. — это один билд по стадиям.
// Стадия — часть имени до " - ", общее имя билда — после. Главный билд — последняя стадия (энд гейм).
const STAGE_RANK={"Act 1-2":1,"Act 4":2,"Act 5-6":3,"Early-Mid Game":4,"1st Ascendancy":5,"2nd Ascendancy":6,"End Game":7};
function bpStageKey(fname){const base=String(fname||"").replace(/\.build$/i,"").trim();const i=base.indexOf(" - ");
 return i>=0?{stage:base.slice(0,i).trim(),key:base.slice(i+3).trim()}:{stage:"",key:base}}
// Игра обрезает имя в названиях файлов ("Varash", "Varasht", "Varashta" — один билд): ключ, который начинается с более короткого, относим к нему
function bpCanonKeys(keys){const roots=[],canon=new Map();for(const k of [...keys].sort((x,y)=>x.length-y.length)){
 const r=roots.find(x=>x.length>=10&&k.toLowerCase().startsWith(x.toLowerCase()));if(r!==undefined)canon.set(k,r);else{roots.push(k);canon.set(k,k)}}return canon}
function importBpFolder(files,append=false){const groups=new Map();
 for(const f of files){let j;try{j=JSON.parse(f.data)}catch(e){continue}
  if(!j||typeof j!=="object"||(!Array.isArray(j.passives)&&!Array.isArray(j.skills)))continue;
  const {stage,key}=bpStageKey(f.name||j.name);if(!groups.has(key))groups.set(key,[]);groups.get(key).push({stage,j,mod:f.modified})}
 let n=0;const additions=[],updates=[];
 const canon=bpCanonKeys([...groups.keys()]);const merged=new Map(),names=new Map();
 for(const [k,it] of groups){const r=canon.get(k);if(!merged.has(r))merged.set(r,[]);merged.get(r).push(...it);if(!names.has(r)||k.length>names.get(r).length)names.set(r,k)}
 for(const [key,items] of merged){
  items.sort((x,y)=>(STAGE_RANK[x.stage]||99)-(STAGE_RANK[y.stage]||99)||x.stage.localeCompare(y.stage,undefined,{numeric:true}));
  const b=fromBuildJson(items[items.length-1].j);
  b.name=(names.get(key)||key).replace(/^\[[^\]]+\]\s*/,"")||key;
  b.variants=items.length>1?items.map(({stage,j})=>{const v=fromBuildJson(j);return{name:stage||"Билд",gems:v.gems,slotHints:v.slotHints,nodes:v.tree.nodes,cls:v.tree.cls,asc:v.tree.asc,ws:v.tree.ws||{}}}):[];
  b.updated=Math.max(0,...items.map(x=>x.mod||0))||undefined;
  const ex=!append&&S.builds.find(x=>x.source==="bp"&&x.name===b.name&&x.group==="foreign"&&x.author===b.author);
  if(ex){updates.push(()=>Object.assign(ex,{slotHints:b.slotHints,bpMissing:b.bpMissing,variants:b.variants,updated:b.updated}));continue}
  additions.push(b);n++}
 updates.forEach(fn=>fn());S.builds.push(...additions);return n}
function fromBuildJson(j){
 if(!j||typeof j!=="object"||(!Array.isArray(j.passives)&&!Array.isArray(j.skills)))throw new Error("Не похоже на файл Build Planner (нет passives и skills)");
 const b=blank(j.name||"Импорт Build Planner","foreign");b.source="bp";
 b.author=j.author||"";b.link=j.link||"";
 b.notes=[j.description||"",...(j.inventory_slots||[]).map(s=>`Слот ${s.inventory_id}${s.unique_name?" ("+s.unique_name+")":""}: ${s.additional_text||""}`.trim())].filter(Boolean).join("\n");
 b.gems=(j.skills||[]).map(sk=>[gemNameOf(sk),...(sk.support_skills||[]).map(gemNameOf)].filter(Boolean).join(" + ")).filter(Boolean).join("\n");
 const asc=j.ascendancy?ascByInternal(j.ascendancy):null;
 if(asc){b.tree.asc=asc.id;b.tree.cls=asc.classId}
 const ids=(j.passives||[]).map(p=>typeof p==="string"?p:p.id);
 b.tree.nodes=[...new Set(ids.map(s=>STR2SKILL[s]).filter(Boolean))];
 b.tree.ws={};(j.passives||[]).forEach(p=>{if(p&&typeof p==='object'&&(p.weapon_set===1||p.weapon_set===2)){const k=STR2SKILL[p.id];if(k)b.tree.ws[String(k)]=p.weapon_set}});
 b.bpMissing=ids.filter(s=>!STR2SKILL[s]).length;
 b.slotHints=slotHintsFrom(j.inventory_slots||[]);
 return b}

// Билд приложения -> файл Build Planner (ключи из документации: name, author, link, description, ascendancy, passives, skills)
function toBuildJson(b){
 const ascInternal=(CLS_JSON||[]).flatMap(c=>c.ascendancies||[]).find(a=>a.id===b.tree.asc)?.internalId||"";
 const cls=b.tree.cls;const start=TREE?String(TREE.starts[cls]):"";
 const passives=(b.tree.nodes||[]).filter(id=>id!==start&&SKILL2STR[id]).map(id=>[1,2].includes(b.tree.ws?.[id])?{id:SKILL2STR[id],weapon_set:b.tree.ws[id]}:SKILL2STR[id]);
 const lines=(b.gems||"").split("\n").map(l=>l.split("+").map(x=>x.trim()).filter(Boolean)).filter(p=>p.length);
 const skills=lines.map(([main,...sup])=>{const id=gemIdOf(main);if(!id)return null;
  const o={id};const sids=sup.map(gemIdOf).filter(Boolean);if(sids.length)o.support_skills=sids;return o}).filter(Boolean);
 const out={name:b.name||"Билд",author:b.author||"",link:b.link||"",description:b.notes||"",passives,skills};
 if(ascInternal)out.ascendancy=ascInternal;
 return out}

// Диалоги и кнопки
function readBuildArchive(bytes){
 const files=[];let total=0,entries=0;
 const zip=new fflate.Unzip(file=>{
  if(++entries>512)throw Error("Слишком много файлов в архиве");
  if(!/\.build$/i.test(file.name)||file.name.startsWith("__MACOSX/"))return;
  const chunks=[];let size=0;
  file.ondata=(err,chunk,last)=>{
   if(err)throw err;
   size+=chunk.length;total+=chunk.length;
   if(size>2097152||total>16777216)throw Error("Превышен лимит распаковки Build Planner");
   chunks.push(chunk);
   if(last){const data=new Uint8Array(size);let offset=0;
    for(const c of chunks){data.set(c,offset);offset+=c.length}
    files.push({name:file.name.split(/[\\/]/).pop(),data:new TextDecoder().decode(data)});
   }
  };
  file.start();
 });
 zip.register(fflate.UnzipInflate);
 for(let i=0;i<bytes.length;i+=4096)zip.push(bytes.subarray(i,i+4096),i+4096>=bytes.length);
 if(!files.length)throw Error("В ZIP нет файлов .build");
 return files;
}
async function importBuildFiles(input){
 if(input.length>128||input.reduce((sum,f)=>sum+f.size,0)>16777216)throw Error("Выберите до 128 файлов общим размером до 16 МБ");
 await Promise.all([TREE||loadTreeBundle(),loadGemData()]);
 const files=[];let size=0;
 for(const f of input){
  const batch=/\.zip$/i.test(f.name)?readBuildArchive(new Uint8Array(await f.arrayBuffer())):[{name:f.name,data:await f.text()}];
  for(const entry of batch){
   size+=entry.data.length;
   if(size>16777216||files.length>=512)throw Error("Слишком большой набор стадий");
   const j=JSON.parse(entry.data);
   if(!Array.isArray(j?.passives)&&!Array.isArray(j?.skills))throw Error("Некорректный Build Planner: "+entry.name);
   files.push(entry);
  }
 }
 if(files.length===1){const b=fromBuildJson(JSON.parse(files[0].data));addBuild(b);flash("Импорт: "+b.name+" · неизвестных пассивов: "+b.bpMissing);return}
 const n=importBpFolder(files,true);
 if(!n)throw Error("Нет доступных стадий");
 S.cur=S.builds.length-1;setView("build");setTab("overview");renderAll();save();
 flash("Добавлено билдов: "+n+" · файлов: "+files.length);
}
$("#bpImport").onclick=()=>$("#bpFile").click();
const addM=document.querySelector(".addMenu");
if(addM)addM.addEventListener("toggle",()=>{const list=addM.querySelector(".addList");if(!addM.open){list.style.cssText="";return}
 const r=addM.querySelector(".addBtn").getBoundingClientRect();list.style.cssText=`position:fixed;left:${r.left}px;width:${r.width}px;bottom:${innerHeight-r.top+6}px;top:auto;z-index:100`});
document.querySelectorAll(".addList button").forEach(x=>x.addEventListener("click",()=>{const m=document.querySelector(".addMenu");if(m)m.open=false}));
$("#bpFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;
 try{await importBuildFiles([...e.target.files])}catch(err){flash("Не удалось импортировать: "+err.message)}
 e.target.value=""};
$("#bpFolder").onclick=async()=>{
 if(!TAURI){flash("Папка игры доступна в десктопном приложении");return}
 try{const files=await invoke("bp_list");
  if(!files.length){flash("В папке BuildPlanner нет файлов *.build");return}
  const n=importBpFolder(files);
  if(n){S.cur=S.builds.length-1;setView("build");setTab("overview")}renderAll();save()
  flash(`Из папки игры: импортировано ${n} из ${files.length}`)}
 catch(e){flash("Папка Build Planner: "+e)}};
$("#bpExport").onclick=async()=>{
 const j=toBuildJson(B());const text=JSON.stringify(j,null,2);
 if(TAURI){try{const path=await invoke("bp_write",{name:B().name,data:text});flash("Записано в папку игры: "+path)}
  catch(e){flash("Не записалось: "+e)}return}
 const a=el("a");const url=URL.createObjectURL(new Blob([text],{type:"application/json"}));a.href=url;a.download=(B().name||"build").replace(/[\\/:*?"<>|]+/g,"_")+".build";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 flash("Файл .build скачан")};
