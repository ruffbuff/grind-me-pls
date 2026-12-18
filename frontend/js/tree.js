// ---------- Откат действий в дереве ----------
// Снимки состояния выбора (узлы, наборы оружия, класс, ассенданси). История отдельно для каждого билда.
let TREE_HIST=[],HIST_BUILD=null;
function snapTree(){return JSON.stringify({hub:B().tree.hub||{},hubManual:!!B().tree.hubManual,nodes:[...allocSet],attr:B().tree.attr||{},variants:B().tree.variants||{},ws:{...WS},asc:treeAsc,cls:treeCls})}
function updateUndoBtn(){const b=$("#tUndo");if(b)b.disabled=!TREE_HIST.length}
function pushHist(){const id=B().id;if(HIST_BUILD!==id){TREE_HIST=[];HIST_BUILD=id}
 TREE_HIST.push(snapTree());if(TREE_HIST.length>300)TREE_HIST.shift();updateUndoBtn()}
function undoTree(){if(stageLocked())return;if(HIST_BUILD!==B().id||!TREE_HIST.length){flash("Нечего отменять");return}
 const s=JSON.parse(TREE_HIST.pop());const clsChanged=s.cls!==treeCls;
 const b=B();b.tree.hub=s.hub||{};b.tree.hubManual=!!s.hubManual;HOVER_HUB=null;hideTip();b.tree.attr=s.attr;b.tree.variants=s.variants;b.tree.nodes=s.nodes;b.tree.ws=s.ws;b.tree.asc=s.asc;b.tree.cls=s.cls;save();
 renderTree({fit:clsChanged});renderOverview();updateUndoBtn();flash("Отменено")}
$("#tUndo").onclick=undoTree;
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&(e.key.toLowerCase()==="z"||e.code==="KeyZ")&&!e.shiftKey&&!document.querySelector("dialog[open]")&&S.tab==="tree"&&S.view==="build"&&!document.activeElement?.matches("textarea,input:not([type=checkbox]):not([type=button]),[contenteditable=true]")){e.preventDefault();undoTree()}});

// ---------- Дерево пассивок ----------
// Геометрия, дуги и раскладка: движок poe2-toolkit/tree-core (MIT, frontend/vendor/tree-core).
// Ассеты (атласы спрайтов, арт центра, данные) собираются локально из игры: tools/tree-build, папка frontend/tree-assets.
const TREE_BASE="tree-assets/";
let CORE=null,DATAX=null,viewScene=null,ATL={},CLS_JSON=null,TREE_VER=null,treeLoading=null,treeCanvas=null;
let VIEW={tx:0,ty:0,scale:0.1},drawQueued=false,PORTRAIT={};
let WS={};
const startId=()=>TREE.starts[treeCls];
const ascStartId=()=>(treeAsc&&TREE.ascStart[treeAsc])||null;
const vis=id=>{const n=TREE.nodes[id];return !!n&&(!n.a||n.a===treeAsc)};
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("картинка "+src));i.src=src})}
async function loadTreeBundle(){if(treeLoading)return treeLoading;
 treeLoading=(async()=>{
  if(!CORE){const [core,ggg]=await Promise.all([import("../vendor/tree-core/index.js"),import("../vendor/tree-core/ggg/normalize.js")]);CORE={...core,normalizeGggTree:ggg.normalizeGggTree}}
  const [raw,cls,sk,fr,ms,ver]=await Promise.all(["data.json","classes.json","assets/skills.json","assets/frame.json","assets/mastery-effect-active.json","version.json"]
   .map(p=>fetch(TREE_BASE+p).then(r=>{if(!r.ok)throw new Error(p+" HTTP "+r.status);return r.json()})));
  ATL.map={skills:sk.frames,frame:fr.frames,mast:ms.frames};
  ATL.img={skills:await loadImg(TREE_BASE+"assets/skills.png"),frame:await loadImg(TREE_BASE+"assets/frame.png"),mast:await loadImg(TREE_BASE+"assets/mastery-effect-active.png")};
  CLS_JSON=cls;TREE_VER=ver;
  DATAX=CORE.normalizeGggTree(raw,"bundle");RAWTREE=raw;
  buildModel();
  return TREE})();
 try{return await treeLoading}catch(e){treeLoading=null;throw e}}
// Модель для интерфейса: узлы, стартовые узлы классов, ассенданси, связи для проверки пути
function buildModel(){const scene=CORE.buildScene(DATAX,{allocation:{allocated:[]}});
 const nodes={};
 for(const n of scene.nodes){const d=DATAX.nodes[n.skill]||{};
  nodes[String(n.skill)]={n:d.name||"",st:(d.stats||[]).join("\n"),x:n.x,y:n.y,k:n.kind,a:n.ascendancy||"",icon:n.icon}}
 // The empty scene excludes locked nodes. Keep their IDs for imported builds and later unlocks.
 for(const d of Object.values(DATAX.nodes)){
  if(nodes[d.skill]||!d.conditional)continue;
  const k=d.ascendancyName?(d.isNotable?"ascendancyNotable":"ascendancyNormal"):
   d.isKeystone?"keystone":d.isNotable?"notable":d.isAttribute?"attribute":d.isJewelSocket?"jewel":"normal";
  nodes[d.skill]={n:d.name||"",st:(d.stats||[]).join("\n"),x:d.x,y:d.y,k,a:d.ascendancyName||"",icon:d.icon};
 }
 // Стартовые узлы классов: движок рисует хаб отдельно, но узел нужен для фокуса и правил выбора
 for(const c of scene.centre.classes){const id=String(c.startNode);if(nodes[id])continue;const d=DATAX.nodes[c.startNode]||{};
  nodes[id]={n:d.name||c.name,st:(d.stats||[]).join("\n"),x:d.x??scene.centre.centre.x,y:d.y??scene.centre.centre.y,k:"classStart",a:"",icon:d.icon||""}}
 const ascStart={};for(const n of scene.nodes)if(n.kind==="ascendancyStart"&&n.ascendancy)ascStart[n.ascendancy]=String(n.skill);
 const starts={},classes=scene.centre.classes.map(c=>{starts[c.classId]=String(c.startNode);
  const meta=CLS_JSON.find(x=>x.id===c.classId)||{};
  return{id:c.classId,name:c.name,portrait:meta.portrait||"",ascs:(meta.ascendancies||[]).filter(a=>ascStart[a.id]).map(a=>({id:a.id,name:a.name,portrait:a.portrait}))}});
 ADJ=new Map();const link=(a,b)=>{if(!ADJ.has(a))ADJ.set(a,[]);ADJ.get(a).push(b)};
 for(const c of scene.connections){link(String(c.from),String(c.to));link(String(c.to),String(c.from))}
 // Связи стартовых узлов (хаб) движок в scene.connections не отдаёт: берём их из самих узлов данных
 for(const id of Object.keys(DATAX.nodes)){if(!nodes[id])continue;for(const c of DATAX.nodes[id].connections||[]){const to=String(c.id);if(nodes[to]){link(id,to);link(to,id)}}}
 for(const c of classes)for(const a of c.ascs){const as=ascStart[a.id],st=starts[c.id];if(as&&st){link(as,st);link(st,as)}}
 TREE={nodes,starts,classes,ascStart};indexBP();
}
// Сцена под текущий выбор: выбранные узлы; асценданси смещается в хаб, как в игре
function buildView(){const alloc=treeAllocation();
 const scene=CORE.buildScene(DATAX,{allocation:alloc});
 const off=treeAsc?CORE.ascendancyOffset(scene,treeAsc):null;
 const ok=asc=>!asc||asc===treeAsc;
 const moveP=(x,y)=>off?{x:x+off.x,y:y+off.y}:{x,y};
 viewScene={...scene,
  nodes:scene.nodes.filter(n=>ok(n.ascendancy)).map(n=>n.ascendancy&&off?{...n,...moveP(n.x,n.y)}:n),
  connections:scene.connections.filter(c=>ok(c.ascendancy)).map(c=>{if(!c.ascendancy||!off)return c;
   const r={...c,a:moveP(c.a.x,c.a.y),b:moveP(c.b.x,c.b.y)};if(c.arc){const o=moveP(c.arc.cx,c.arc.cy);r.arc={...c.arc,cx:o.x,cy:o.y}}return r}),
  masteryEffects:scene.masteryEffects.filter(e=>ok(TREE.nodes[e.skill]?.a)).map(e=>(TREE.nodes[e.skill]?.a&&off)?{...e,...moveP(e.x,e.y)}:e)}}
function frameKey(kind,on){const st=on?"Allocated":"Unallocated";
 switch(kind){case"keystone":return"KeystoneFrame"+st;case"notable":return"NotableFrame"+st;case"jewel":return"JewelFrame"+st;
  case"ascendancyNotable":return"AscendancyFrameNotable"+st;case"ascendancyNormal":return"AscendancyFrameNormal"+st;
  case"ascendancyStart":return"AscendancyStartNode";case"mastery":return null;
  default:return on?"PSSkillFrameActive":"PSSkillFrame"}}
function effectKey(p){return"masteryEffectActive:"+(p.endsWith(".png")?p:p+".png")}
function portraitImg(name){if(!name)return null;const v=PORTRAIT[name];if(v instanceof Image)return v;
 if(v===undefined){PORTRAIT[name]=null;loadImg(TREE_BASE+"centre/"+name+".png").then(i=>{PORTRAIT[name]=i;queueDraw()}).catch(()=>{})}return null}
const LOD_SCALE=0.03,MIN_PX={normal:12,notable:16,keystone:20,jewel:14,mastery:8,ascendancyNotable:16,ascendancyNormal:12,ascendancyStart:14,classStart:14,attribute:12};
const KIND_NAME={normal:"Малый узел",notable:"Нотабл",keystone:"Кейстоун",mastery:"Мастерство",jewel:"Слот самоцвета",attribute:"Атрибут",classStart:"Стартовый узел класса",ascendancyStart:"Стартовый узел асценданси",ascendancyNormal:"Узел асценданси",ascendancyNotable:"Нотабл асценданси"};
let COL={},lastSc=null,hovered=null,GRAY=null,TIP=null;
function readColors(){const cs=getComputedStyle(document.body),col=v=>cs.getPropertyValue(v).trim();
 COL={panel:col("--panel"),bg:col("--bg"),line:col("--line"),gold:col("--gold"),dim:col("--dim")}}
// Серый вариант атласа считается один раз: ctx.filter на каждый узел был главным тормозом
function grayAtlas(){if(GRAY)return GRAY;const img=ATL.img.skills,c=document.createElement("canvas");c.width=img.naturalWidth;c.height=img.naturalHeight;
 const x=c.getContext("2d");x.filter="grayscale(1) brightness(0.75)";x.drawImage(img,0,0);return GRAY=c}
function drawTree(){if(!viewScene||!treeCanvas||!ATL.img)return;
 const cv=treeCanvas,dpr=window.devicePixelRatio||1,W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;
 if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
 if(!COL.panel)readColors();
 const ctx=cv.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);
 const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)*0.75);g.addColorStop(0,COL.panel);g.addColorStop(1,COL.bg);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 const cls=TREE.classes.find(c=>c.id===treeCls);
 const asc=treeAsc&&cls?cls.ascs.find(a=>a.id===treeAsc):null;
 const pimg=portraitImg(asc?asc.portrait:cls?.portrait);
 if(pimg){const c=CORE.projectPoint(VIEW,viewScene.centre.centre),size=viewScene.centre.ring.artRadius*2*VIEW.scale,h=size*pimg.naturalHeight/pimg.naturalWidth;
  ctx.globalAlpha=treeAsc?0.4:0.85;ctx.drawImage(pimg,c.x-size/2,c.y-h/2,size,h);ctx.globalAlpha=1}
 // Рамка хаба (ажурное кольцо со слотами классов) и золотое кольцо активного класса: в натуральном размере (1 px = 1 мировая единица)
 const hubC=CORE.projectPoint(VIEW,viewScene.centre.centre);
 const rs=portraitImg("ring-static");
 if(rs){const w=rs.naturalWidth*VIEW.scale,h2=rs.naturalHeight*VIEW.scale;ctx.drawImage(rs,hubC.x-w/2,hubC.y-h2/2,w,h2)}
 const ra=portraitImg("ring-active"),rc=viewScene.centre.classes.find(x=>x.classId===treeCls);
 if(ra&&rc){const w=ra.naturalWidth*VIEW.scale,h2=ra.naturalHeight*VIEW.scale;ctx.save();ctx.translate(hubC.x,hubC.y);ctx.rotate(rc.ringRotation);ctx.drawImage(ra,-w/2,-h2/2,w,h2);ctx.restore()}
 const sc=CORE.project(viewScene,VIEW,{width:W,height:H});
 // project() не отдаёт ассенданси (их рисует рендерер, уже смещённых в хаб): проецируем сами
 if(treeAsc){
  for(const n of viewScene.nodes){if(n.ascendancy!==treeAsc)continue;const p=CORE.projectPoint(VIEW,n);
   sc.nodes.push({skill:n.skill,x:p.x,y:p.y,kind:n.kind,icon:n.icon,iconSize:n.iconSize*VIEW.scale,frameSize:n.frameSize*VIEW.scale,radius:n.radius*VIEW.scale,allocated:n.allocated,ascendancy:n.ascendancy})}
  for(const c of viewScene.connections){if(c.ascendancy!==treeAsc)continue;const r={kind:c.kind,from:c.from,to:c.to,a:CORE.projectPoint(VIEW,c.a),b:CORE.projectPoint(VIEW,c.b)};
   if(c.arc){const cc=CORE.projectPoint(VIEW,{x:c.arc.cx,y:c.arc.cy});r.arc={cx:cc.x,cy:cc.y,radius:c.arc.radius*VIEW.scale,startAngle:c.arc.startAngle,endAngle:c.arc.endAngle,clockwise:c.arc.clockwise}}
   sc.connections.push(r)}
 }
 lastSc=sc;
 const ns=SET.nodeScale||1.6,lod=VIEW.scale<LOD_SCALE;
 // Связи: обычные серые; выбранные окрашены по набору оружия (основа золотая)
 const WSCOL=k=>k===0?COL.gold:({1:"#e0692c",2:"#4aa3ff",3:"#3fae6a"})[k];
 const P={off:new Path2D(),0:new Path2D(),1:new Path2D(),2:new Path2D(),3:new Path2D()};
 for(const c of sc.connections){const a=allocSet.has(String(c.from))&&allocSet.has(String(c.to));
  const key=a?((WS[String(c.from)]||0)===(WS[String(c.to)]||0)?(WS[String(c.from)]||0):0):"off";const p=P[key];
  if(c.kind==="arc"&&c.arc){const a2=c.arc;p.moveTo(a2.cx+a2.radius*Math.cos(a2.startAngle),a2.cy+a2.radius*Math.sin(a2.startAngle));p.arc(a2.cx,a2.cy,a2.radius,a2.startAngle,a2.endAngle,a2.clockwise)}
  else{p.moveTo(c.a.x,c.a.y);p.lineTo(c.b.x,c.b.y)}}
 ctx.globalAlpha=0.9;ctx.strokeStyle=COL.line;ctx.lineWidth=1.4;ctx.stroke(P.off);
 ctx.globalAlpha=1;ctx.lineWidth=3;
 for(const k of [0,1,2,3]){ctx.strokeStyle=WSCOL(k);ctx.stroke(P[k])}
 ctx.globalAlpha=1;if(!lod)for(const e of sc.masteryEffects){const r=ATL.map.mast[effectKey(e.patternKey)];if(!r)continue;
  ctx.globalAlpha=e.active?0.9:0.15;ctx.drawImage(ATL.img.mast,r.frame.x,r.frame.y,r.frame.w,r.frame.h,e.x-e.size/2,e.y-e.size/2,e.size,e.size)}
 ctx.globalAlpha=1;
 // Собираем: точки, иконки и рамки. Потом рисуем проходами по источнику, чтобы меньше переключать состояние
 const dotOn=new Path2D(),dotOff=new Path2D();
 const iconOn=[],iconOff=[],frames=[];let hov=null;
 for(const n of sc.nodes){const id=String(n.skill),on=allocSet.has(id);
  if(n.kind==="mastery"||lod||(!n.ascendancy&&n.iconSize*ns<(n.kind==="normal"?10:6))){const p=on?dotOn:dotOff,r=on?3:1.6;p.moveTo(n.x+r,n.y);p.arc(n.x,n.y,r,0,Math.PI*2);continue}
  const variant=n.kind==="keystone"?"keystone":(n.kind==="notable"||n.kind==="ascendancyNotable")?"notable":"normal";
  const ir=ATL.map.skills[`${variant}Active:${n.icon}`];
  const s=Math.max(n.iconSize*ns,MIN_PX[n.kind]||12);
  if(ir)(on?iconOn:iconOff).push([ir.frame,n.x-s/2,n.y-s/2,s]);
  const fk=frameKey(n.kind,on),fr=fk?ATL.map.frame[fk]:null;
  let f=s;
  if(fr){f=Math.max(n.frameSize*ns,MIN_PX[n.kind]||12);const fh=f*fr.frame.h/fr.frame.w;frames.push([fr.frame,n.x-f/2,n.y-fh/2,f,fh])}
  if(id===hovered)hov=[n.x,n.y,Math.max(s,f)/2+4];
 }
 // Иконки выбранных (цветные)
 for(const [fr,x,y,s] of iconOn)ctx.drawImage(ATL.img.skills,fr.x,fr.y,fr.w,fr.h,x,y,s,s);
 // Иконки невыбранных (серый атлас, прозрачнее)
 ctx.globalAlpha=0.75;const gray=grayAtlas();
 for(const [fr,x,y,s] of iconOff)ctx.drawImage(gray,fr.x,fr.y,fr.w,fr.h,x,y,s,s);
 ctx.globalAlpha=1;
 // Рамки одним источником
 for(const [fr,x,y,w,h] of frames)ctx.drawImage(ATL.img.frame,fr.x,fr.y,fr.w,fr.h,x,y,w,h);
 // Выбранные узлы наборов оружия: цветная обводка
 for(const n of sc.nodes){const set=WS[String(n.skill)];if(!set||!allocSet.has(String(n.skill)))continue;
  ctx.strokeStyle=({1:"#e0692c",2:"#4aa3ff",3:"#3fae6a"})[set];ctx.lineWidth=3;ctx.beginPath();
  ctx.arc(n.x,n.y,Math.max(n.iconSize*ns,MIN_PX[n.kind]||12)/2+2,0,Math.PI*2);ctx.stroke()}
 drawHub(ctx);
 // Точки одним заходом на цвет
 ctx.fillStyle=COL.dim;ctx.fill(dotOff);ctx.fillStyle=COL.gold;ctx.fill(dotOn);
 if(hov){ctx.strokeStyle=COL.gold;ctx.lineWidth=2;ctx.beginPath();ctx.arc(hov[0],hov[1],hov[2],0,Math.PI*2);ctx.stroke()}
 ctx.globalAlpha=1;
}
function queueDraw(){if(drawQueued)return;drawQueued=true;requestAnimationFrame(()=>{drawQueued=false;drawTree()})}
function fitTo(id,worldW=9000){const vn=viewScene&&viewScene.nodes.find(x=>String(x.skill)===String(id));const n=vn||TREE.nodes[id];if(!treeCanvas||!n)return;const W=treeCanvas.clientWidth,H=treeCanvas.clientHeight;if(!W||!H)return;
 VIEW.scale=W/worldW;VIEW.tx=W/2-n.x*VIEW.scale;VIEW.ty=H/2-n.y*VIEW.scale;queueDraw()}
// Попадание по узлу в экранных координатах, по тем же размерам, что и на экране
function nodeAtScreen(x,y){if(!lastSc)return null;const ns=SET.nodeScale||1.6;let best=null,bd=Infinity;
 for(const n of lastSc.nodes){if(n.kind==="mastery")continue;const r=Math.max(n.iconSize*ns,MIN_PX[n.kind]||12)/2+4;const d=Math.hypot(n.x-x,n.y-y);if(d<=r&&d<bd){bd=d;best=n}}
 return best}
function positionTip(x,y){const r=TIP.getBoundingClientRect();let px=x+16,py=y+16;if(px+r.width>innerWidth-8)px=x-r.width-16;if(py+r.height>innerHeight-8)py=innerHeight-r.height-8;TIP.style.left=px+"px";TIP.style.top=py+"px"}
function showTip(n,x,y){const id=String(n.skill),raw=RAWTREE&&RAWTREE.nodes[n.skill];
 if(!TIP){TIP=el("div","","tip");TIP.hidden=true;document.body.append(TIP)}
 TIP.className="tip poe gtip";
 const choice=CORE.shownNode(DATAX,Number(id),treeAllocation());
 const tip=raw&&choice?.name===raw.name?gameTip({kind:"node",node:raw}):null;
 if(tip){renderTT(TIP,tip)}
 else{TIP.textContent="";const d=choice||DATAX.nodes[n.skill]||{};TIP.append(el("div",d.name||TREE.nodes[id]?.n||"Узел","tn"),el("div",KIND_NAME[n.kind]||n.kind,"tk"));
  (d.stats||[]).forEach(t=>TIP.append(el("div",t,"tbody")))}
 let st;
 if(allocSet.has(id))st="Выбран. Клик — снять";
 else if(!vis(id))st="Недоступно при выбранной асценданси";
 else if((ADJ.get(id)||[]).some(x=>allocSet.has(x)))st="Можно выбрать: клик";
 else st="Не соединён с выбранными узлами";
 TIP.append(el("div",st,"ts"));
 TIP.hidden=false;positionTip(x,y)}function hideTip(){if(TIP)TIP.hidden=true}
// ---------- Узлы по кругу хаба (игровой текст со скриншотов, см. hub-nodes.json) ----------
let HUB=[],HOVER_HUB=null;
const HUB_R=1620; // центр узла: внешний край рамки кольца ~1555 (замер на скриншоте), радиус узла ~56
// Углы узлов хаба: группы по секторам 60° (3, 2, 3, 6, 2, 3), плотнее прежнего; 6 узлов уже, чтобы крайние не задевали границы сектора
const HUB_DEG=[18,30,42,84,96,138,150,162,192.5,199.5,206.5,213.5,220.5,227.5,264,276,318,330,342];
function hubPos(i){const d=HUB_DEG[i]??(i*360/Math.max(1,HUB.length));const t=d*Math.PI/180;return{x:HUB_R*Math.sin(t),y:-HUB_R*Math.cos(t)}}
function syncHub(){
 const t=activeTreeData(),n=Object.keys(t.hub||{}).length,control=$("#hubMode");
 control.disabled=GEM_VAR>=0;control.checked=!!t.hubManual;
 $("#hubCount").textContent="Центр "+n;
}
$("#hubMode").onchange=e=>{
 if(stageLocked())return;
 pushHist();B().tree.hubManual=e.target.checked;syncHub();save();renderOverview();
 flash(e.target.checked?"PoB использует только выбранные награды центра":"Награды по умолчанию в PoB");
};
function hubSize(){return Math.max(16,90*VIEW.scale)}
function hubHit(x,y){if(!HUB.length||!treeCanvas)return null;const r=hubSize()/2+4;
 for(let i=0;i<HUB.length;i++){const p=CORE.projectPoint(VIEW,hubPos(i));if(Math.hypot(p.x-x,p.y-y)<=r)return i}return null}
function drawHub(ctx){if(!HUB.length)return;const sel=activeTreeData().hub||{};const s=hubSize();
 HUB.forEach((h,i)=>{const p=CORE.projectPoint(VIEW,hubPos(i));const on=h.id in sel;
  const fr=ATL.map.frame[on?"PSSkillFrameActive":"PSSkillFrame"];
  ctx.beginPath();ctx.arc(p.x,p.y,s*0.6,0,Math.PI*2);ctx.fillStyle="rgba(8,14,20,0.9)";ctx.fill();
  if(on){ctx.beginPath();ctx.arc(p.x,p.y,s*0.68,0,Math.PI*2);ctx.strokeStyle=COL.gold;ctx.lineWidth=2;ctx.stroke()}
  if(fr){const f=s*1.25,fh=f*fr.frame.h/fr.frame.w;ctx.drawImage(ATL.img.frame,fr.frame.x,fr.frame.y,fr.frame.w,fr.frame.h,p.x-f/2,p.y-fh/2,f,fh)}
  else{ctx.beginPath();ctx.arc(p.x,p.y,s/2,0,Math.PI*2);ctx.strokeStyle=COL.gold;ctx.lineWidth=2;ctx.stroke()}})}function showHubTip(i,x,y){const h=HUB[i];const sel=(activeTreeData().hub||{})[h.id];
 if(!TIP){TIP=el("div","","tip");TIP.hidden=true;document.body.append(TIP)}
 TIP.className="tip poe gtip";
 const tip=gameTip({kind:"node",node:{name:h.name,stats:h.options.flat(),isNotable:true}});
 if(tip)renderTT(TIP,tip);else{TIP.textContent="";TIP.append(el("div",h.name,"tn"))}
 if(sel!==undefined)TIP.append(el("small",h.options[sel]?.join(" · ")||""));
 if(h.note)TIP.append(el("small",h.note));
 const st=sel===undefined?"Клик — выбрать":(h.choice?`Выбран вариант ${sel+1}. Клик — другой, ещё клик — снять`:"Выбран. Клик — снять");
 TIP.append(el("div",st,"ts"));
 TIP.hidden=false;positionTip(x,y)}function toggleHub(i){if(!HUB[i]||stageLocked())return;pushHist();const b=B(),h=HUB[i];b.tree.hub=b.tree.hub||{};const cur=b.tree.hub[h.id];
 if(cur===undefined)b.tree.hub[h.id]=0;
 else if(h.choice&&cur+1<h.options.length)b.tree.hub[h.id]=cur+1;
 else delete b.tree.hub[h.id];
 save();syncHub();renderOverview();queueDraw();showHubTip(i,lastPointer.x,lastPointer.y)}
let lastPointer={x:0,y:0};
function setupTreeInput(){const cv=treeCanvas;cv.tabIndex=0;
 cv.addEventListener("pointerdown",e=>{cv.focus({preventScroll:true});drag={x:e.clientX,y:e.clientY,moved:false}});
 cv.addEventListener("pointermove",e=>{
  lastPointer={x:e.clientX,y:e.clientY};
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>3)drag.moved=true;
   if(drag.moved){VIEW.tx+=dx;VIEW.ty+=dy;drag.x=e.clientX;drag.y=e.clientY;hideTip();queueDraw()}return}
  const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  const hi=hubHit(x,y);
  // unslop-anything-ignore welcome-back
  if(hi!==null){if(HOVER_HUB!==hi||hovered){HOVER_HUB=hi;hovered=null;showHubTip(hi,e.clientX,e.clientY);queueDraw()}else positionTip(e.clientX,e.clientY);return}
  if(HOVER_HUB!==null){HOVER_HUB=null;hideTip();queueDraw()}
  const n=nodeAtScreen(x,y),id=n?String(n.skill):null;
  if(id!==hovered){hovered=id;if(n)showTip(n,e.clientX,e.clientY);else hideTip();queueDraw()}
  else if(n&&TIP&&!TIP.hidden)positionTip(e.clientX,e.clientY)});
 cv.addEventListener("pointerup",e=>{const was=drag;drag=null;
  if(was&&!was.moved&&viewScene){const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
   const hi=hubHit(x,y);
   if(hi!==null){toggleHub(hi);return}
   const n=nodeAtScreen(x,y);if(n)toggleNode(String(n.skill))}});
 cv.addEventListener("pointerleave",()=>{drag=null;hovered=null;HOVER_HUB=null;hideTip();queueDraw()});
 cv.addEventListener("wheel",e=>{e.preventDefault();const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  const w=CORE.screenToWorld(VIEW,x,y),f=e.deltaY<0?1.15:1/1.15;
  VIEW.scale=Math.min(2,Math.max(cv.clientWidth/16000,VIEW.scale*f));VIEW.tx=x-w.x*VIEW.scale;VIEW.ty=y-w.y*VIEW.scale;hideTip();queueDraw()},{passive:false});
 new ResizeObserver(()=>queueDraw()).observe(cv)}
// Очки по наборам: основа (без набора), набор 1 и набор 2 (ws: узел → 1 или 2, как weapon_set в Build Planner)
function countTree(nodes,cls,asc,ws={}){if(!TREE||cls==null||!TREE.starts[cls])return null;
 const u=CORE.pointUsage(DATAX,{allocated:nodes.map(Number),ascendId:asc||undefined,classId:cls,weaponSets:ws});
 return {main:u.main,asc:u.ascendancy,base:u.basic,set1:u.weaponSets[1]||0,set2:u.weaponSets[2]||0}}
// Полоска бюджетов: основа / набор I / набор II. Клик выбирает, куда пишутся новые узлы (как в эталоне). Лимиты: «Всего очков» или запас 123 / 24.
function renderBudget(c){const box=$("#tBudget");if(!box)return;box.textContent="";
 const basicLim=+$("#tTotal").value||((DATAX.points?.basic||123)+CORE.passivePointBonus(DATAX,[...allocSet].map(Number),treeChoices().variantChoices)),setLim=DATAX.points?.weaponSet||24,mode=+$("#tPaint").value||0;
 const seg=(m,label,used,lim,color)=>{const x=el("button","","bSeg"+(mode===m?" on":"")+(used>lim?" over":""));x.style.setProperty("--c",color);
  x.append(el("span",label,"bLbl"),el("b",`${used} / ${lim}`));x.title=`Новые узлы пишутся в «${label}»`;
  x.onclick=()=>{$("#tPaint").value=String(m);renderBudget(c)};box.append(x)};
 seg(0,"Осн.",c.base,basicLim,"#c9a24a");seg(1,"I",c.set1,setLim,"#e0692c");seg(2,"II",c.set2,setLim,"#4aa3ff");
 const a=el("div","","bSeg bInfo");a.style.setProperty("--c","#b07ce8");a.append(el("span","Асц.","bLbl"),el("b",`${c.asc} / 8`));box.append(a)}
function renderTree(opts={}){if(!TREE){$("#treeNote").textContent="Дерево ещё не загружено.";return}
 const b=B();syncHub();if(b.tree.cls==null||!TREE.starts[b.tree.cls])b.tree.cls=TREE.classes[0].id;
 stageSwitch($("#treeStage"),()=>renderTree());
 const V=(b.variants||[])[GEM_VAR];const src=GEM_VAR>=0&&V?{nodes:V.nodes||[],ws:V.ws||{},cls:V.cls,asc:V.asc}:{nodes:b.tree.nodes,ws:b.tree.ws,cls:b.tree.cls,asc:b.tree.asc};
 treeCls=src.cls??b.tree.cls;treeAsc=src.asc||"";
 const sel=$("#tClass");sel.textContent="";TREE.classes.forEach(c=>sel.append(new Option(c.name,c.id)));sel.value=treeCls;
 const as=$("#tAsc");as.textContent="";as.append(new Option("Асценданси: нет",""));
 const ascs=TREE.classes.find(c=>c.id===treeCls)?.ascs||[];
 ascs.forEach(o=>as.append(new Option(o.name,o.id)));
 if(!ascs.some(o=>o.id===treeAsc))treeAsc="";as.value=treeAsc;
 $("#tTotal").value=b.tree.total||"";$("#tTotal").disabled=GEM_VAR>=0;$("#tInfo").textContent="";$("#tUndo").disabled=GEM_VAR>=0||HIST_BUILD!==b.id||!TREE_HIST.length;
 WS={...(src.ws||{})};allocSet=new Set((src.nodes||[]).filter(vis));allocSet.add(startId());const af=ascStartId();if(af)allocSet.add(af);{const cc=countTree([...allocSet],treeCls,treeAsc,WS);if(cc)renderBudget(cc)}
 $("#tTotal").value=b.tree.total||"";
 buildView();
 if(opts.fit)fitTo(startId());
 queueDraw();
 const v=TREE_VER?`Патч данных: ${TREE_VER.patch}. `:"";
 $("#treeNote").textContent=`${v}Колесо: масштаб, перетаскивание: сдвиг, клик по узлу: выбрать или снять.`}
function commitTree(){const b=B();for(const map of [b.tree.attr,b.tree.variants])if(map)for(const id of Object.keys(map))if(!allocSet.has(id))delete map[id];buildView();b.tree.nodes=[...allocSet];b.tree.cls=treeCls;b.tree.asc=treeAsc;b.tree.ws={...WS};save();queueDraw();
 const c=countTree([...allocSet],treeCls,treeAsc,WS);$("#tInfo").textContent=c?`Пассивные ${c.main} (основа ${c.base}, набор I ${c.set1}, набор II ${c.set2}), асценданси ${c.asc}`:"";if(c)renderBudget(c);renderOverview()}
// Клик по узлу: правила выбора из движка (как в Path of Building): путь к узлу, снятие с пересчётом зависимостей
function toggleNode(id){if(GEM_VAR>=0){flash("Стадия только для просмотра: выберите «Текущий билд», чтобы менять дерево");return}if(!vis(id))return;const start=startId(),af=ascStartId();$("#tMsg").textContent="";
 if(id===start){$("#tMsg").textContent="Стартовый узел выбран по классу";return}
 if(id===af){$("#tMsg").textContent="Стартовый узел асценданси выбран автоматически";return}
 const sNum=Number(start);
 const cur={...treeChoices(),allocated:[...allocSet].map(Number),weaponSets:Object.fromEntries(Object.entries(WS).map(([k,v])=>[Number(k),v]))};
 const graph=CORE.buildTreeGraph(DATAX,sNum,new Set(cur.allocated));
 const paint=TREE.nodes[id]?.a?0:Number($("#tPaint").value)||0;
 const out=TREE.nodes[id]?.a?CORE.ascendancyOutcome(DATAX,treeAsc,cur,Number(id),sNum,graph):CORE.allocationOutcome(DATAX,sNum,cur,Number(id),paint,graph);
 if(!out){$("#tMsg").textContent="Здесь ничего не меняется";return}
 if(allocSet.has(id)){
  if(out.remove.includes(sNum)){$("#tMsg").textContent="Нельзя снять стартовый узел";return}
  pushHist();out.remove.forEach(x=>{allocSet.delete(String(x));delete WS[String(x)]})}
 else{
  if(!out.add.length){$("#tMsg").textContent="Узел не соединён с выбранными";return}
  pushHist();out.add.forEach(x=>{allocSet.add(String(x));if(paint)WS[String(x)]=paint;else delete WS[String(x)]})}
 (out.promote||[]).forEach(x=>{delete WS[String(x)]});
 commitTree()}
// Stage view is read-only: class, ascendancy and reset edit the current build only
function stageLocked(){if(GEM_VAR<0)return false;flash("Стадия только для просмотра: выберите «Текущий билд», чтобы менять дерево");renderTree();return true}
$("#tClass").onchange=e=>{if(stageLocked())return;pushHist();treeCls=Number(e.target.value);treeAsc="";WS={};allocSet=new Set([startId()]);B().tree.cls=treeCls;commitTree();renderTree({fit:true})};
$("#tAsc").onchange=e=>{if(stageLocked())return;pushHist();
 if(treeAsc&&treeAsc!==e.target.value){
  const next=CORE.clearAscendancyAllocation(DATAX,treeAllocation(),treeAsc,Number(startId()));
  allocSet=new Set(next.allocated.map(String));WS=next.weaponSets||{};
 }
 treeAsc=e.target.value;buildView();
 for(const id of [...allocSet])if(TREE.nodes[id]?.a&&TREE.nodes[id].a!==treeAsc){allocSet.delete(id);delete WS[id]}
 const af=ascStartId();if(af)allocSet.add(af);commitTree();if(af)fitTo(af,4000)};
$("#tReset").onclick=()=>{if(stageLocked())return;pushHist();B().tree.hub={};syncHub();hideTip();WS={};allocSet=new Set([startId()]);const af=ascStartId();if(af)allocSet.add(af);commitTree()};
$("#tTotal").oninput=e=>{if(stageLocked())return;B().tree.total=Math.max(0,+e.target.value||0);save();renderBudget(countTree([...allocSet],treeCls,treeAsc,WS))};
