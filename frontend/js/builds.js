// ---------- Навигация ----------
function setView(v){S.view=v;$$(".view").forEach(x=>x.classList.toggle("on",x.id==="view-"+v));$$(".nv").forEach(x=>x.classList.toggle("on",x.dataset.view===v));
 if(v==="tools")renderTools();if(v==="craft")renderCraft();if(v==="data")renderData();if(v==="settings")renderSettings();save()}
function setTab(t){S.tab=t;$$("#subnav button").forEach(x=>x.classList.toggle("on",x.dataset.tab===t));$$(".tab").forEach(x=>x.classList.toggle("on",x.id==="tab-"+t));
 if(t==="overview")renderOverview();if(t==="gems"){renderGems();renderCatalog()}if(t==="slots")renderSlots();if(t==="tree")renderTree({fit:true});save()}
$$(".nv").forEach(b=>b.onclick=()=>setView(b.dataset.view));
$$("#subnav button").forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
$("#toggleSide").onclick=()=>$("#side").classList.toggle("on");


// ---------- Сайдбар: билды по группам ----------
function renderSide(){renderGuideChoices();updateChatHeader();const box=$("#groups");box.textContent="";
 GROUPS.forEach(([key,title])=>{const g=el("div","","grp");g.append(el("h3",title));
  if(key==="creators")return;
  S.builds.forEach((b,i)=>{if(b.group!==key||!String(b.name||"").toLowerCase().includes($("#buildFilter").value.trim().toLowerCase()))return;
   const row=el("div","","bl");const n=el("button",b.name||"Без названия","name"+(i===S.cur?" on":""));
   n.onclick=()=>{S.cur=i;setView("build");setTab(S.tab);renderAll();save()};
   const x=el("button",sureId===b.id?"Удалить?":"×","x");x.title="Удалить билд";
   x.onclick=()=>{if(sureId!==b.id){sureId=b.id;renderSide();return}deleteBuild(i)};
   row.append(n,x);g.append(row)});
  if(!g.querySelector(".bl"))return;
  box.append(g)});if(!box.childElementCount)box.append(el("small","Билды не найдены"))}
function deleteBuild(i){S.builds.splice(i,1);if(!S.builds.length)S.builds.push(blank("Мой билд"));
 if(i<S.cur)S.cur--;S.cur=Math.min(Math.max(0,S.cur),S.builds.length-1);sureId=null;save();renderAll()}
function addBuild(b){S.builds.push(b);S.cur=S.builds.length-1;sureId=null;setView("build");setTab("overview");renderAll();save()}
$("#addScratch").onclick=()=>addBuild(blank("Билд "+(S.builds.length+1),"scratch"));
$("#addOwn").onclick=()=>openImport("own");
$("#addForeign").onclick=()=>openImport("foreign");
$("#importJson").onclick=()=>$("#fileJson").click();
$("#fileJson").onchange=async e=>{const f=e.target.files[0];if(!f)return;
 try{const b=JSON.parse(await f.text());if(!b||typeof b.name!=="string"||!b.items||typeof b.items!=="object")throw new Error("формат");
  // New id: importing the same file twice must not give two builds one id (undo history and delete confirm key on it)
  const c=Object.assign(blank(b.name,"foreign"),b,{id:uid()});if(!["own","scratch","foreign"].includes(c.group))c.group="foreign";
  migrate(c);addBuild(c);flash("Билд импортирован")}
 catch(err){flash("Файл не похож на билд PoE2 Helper")}
 e.target.value=""};

// ---------- Обзор билда ----------
// Обложка билда (как на Maxroll): портрет класса, название, автор, класс, лига, дата обновления, ссылка на гайд
// Кадрирует портрет по его непрозрачной области: эмблема с прозрачным полем становится крупной и заполняет квадрат
function fitArt(img){try{const W=img.naturalWidth,H=img.naturalHeight;if(!W||!H)return;const c=document.createElement("canvas");c.width=W;c.height=H;
 const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0);const d=x.getImageData(0,0,W,H).data;
 let x0=W,y0=H,x1=-1,y1=-1;for(let y=0;y<H;y+=2)for(let i=0;i<W;i+=2){const o=(y*W+i)*4;if(d[o+3]>24&&d[o]+d[o+1]+d[o+2]>30){if(i<x0)x0=i;if(i>x1)x1=i;if(y<y0)y0=y;if(y>y1)y1=y}}
 if(x1<0)return;const bw=(x1-x0)/W,bh=(y1-y0)/H,k=Math.max(bw,bh);if(k>0.97)return;
 img.style.transformOrigin=`${((x0+x1)/2/W*100).toFixed(2)}% ${((y0+y1)/2/H*100).toFixed(2)}%`;img.style.transform=`scale(${(1/k).toFixed(3)})`}catch(e){}}
function renderCover(b){const cls=TREE&&TREE.classes.find(c=>c.id===b.tree.cls);
 const ascName=(CLS_JSON||[]).flatMap(c=>c.ascendancies||[]).find(a=>a.id===b.tree.asc)?.name||"";
 // Арт как у Maxroll: портрет асценданси (если выбран), иначе класса; заполняет квадрат целиком
 const ascObj=(CLS_JSON||[]).flatMap(c=>c.ascendancies||[]).find(a=>a.id===b.tree.asc);
 const pn=(ascObj&&ascObj.portrait)||(cls&&cls.portrait);
 const img=$("#coverImg");img.hidden=!pn;img.style.transform="";img.src=pn?TREE_BASE+"centre/"+pn+".png":"";
 img.onload=()=>fitArt(img);if(img.complete&&img.naturalWidth)fitArt(img);
 $("#cTitle").textContent=b.name||"Билд";
 $("#cKick").textContent=`${SRC_RU[b.source]?"Из "+SRC_RU[b.source]:"Собран здесь"}, лига ${league()}`;
 $("#cBy").textContent=b.author?`Автор: ${b.author}`:"";$("#cBy").hidden=!b.author;
 const meta=$("#cMeta");meta.textContent="";
 [cls?cls.name:"",ascName,b.level?`Уровень ${b.level}`:"",b.updated?`Обновлён ${new Date(b.updated*1000).toLocaleDateString("ru")}`:""].filter(Boolean).forEach(t=>meta.append(el("span",t,"coverTag")));
 if(safeUrl(b.link))meta.append(linkEl("Гайд",b.link,"coverTag"))}
function renderOverview(){const b=B();
 $("#name").value=b.name||"";$("#link").value=b.link||"";$("#lvl").value=b.level||"";$("#group").value=b.group;
 const lines=(b.gems||"").split("\n").filter(l=>l.trim()).length,items=curSlots(b).filter(s=>b.items[s]||(b.slotHints||{})[s]).length;
 const t=countTree(b.tree.nodes,b.tree.cls,b.tree.asc,b.tree.ws);
 renderProfile(b);renderSumChips(b,items,lines,t);renderBonuses(b);renderCover(b);
 $("#delBuild").textContent=sureId===b.id?"Точно удалить?":"Удалить билд"}
$("#name").oninput=e=>{B().name=e.target.value;$("#cTitle").textContent=B().name||"Билд";save();renderSide()};
$("#lvl").oninput=e=>{B().level=+e.target.value||undefined;save();renderCover(B());renderProfile(B())};
$("#link").oninput=e=>{B().link=e.target.value;save()};
$("#group").onchange=e=>{B().group=e.target.value;save();renderSide()};
$("#dup").onclick=()=>{const c=JSON.parse(JSON.stringify(B()));c.id=uid();c.name=(B().name||"Билд")+" (копия)";addBuild(c)};
$("#exp").onclick=()=>{const a=el("a");const url=URL.createObjectURL(new Blob([JSON.stringify(B(),null,2)],{type:"application/json"}));a.href=url;a.download=(B().name||"build").replace(/[\\/:*?"<>|]+/g,"_")+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$("#delBuild").onclick=()=>{const i=S.cur;if(sureId!==B().id){sureId=B().id;renderOverview();renderSide();return}deleteBuild(i)};
