const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http'),assert=require('assert/strict');
(async()=>{
const desktop=process.argv.includes('--desktop');
const srv=http.createServer((req,res)=>{
 let path='frontend'+new URL(req.url,'http://localhost').pathname;
 if(path.endsWith('/'))path+='index.html';
 res.setHeader('content-type',({'js':'text/javascript','css':'text/css','html':'text/html','json':'application/json','png':'image/png'})[path.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(path).on('error',()=>{res.statusCode=404;res.end()}).pipe(res);
});
if(!desktop)await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const br=desktop?await chromium.connectOverCDP('http://127.0.0.1:19466'):await chromium.launch({channel:'chrome',headless:true});
const p=desktop?br.contexts()[0].pages()[0]:await br.newPage({viewport:{width:1280,height:820}});
console.log('url',p.url());let errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.stack.slice(0,400))});
p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_FAILED'))console.log(m.text().slice(0,130))});
if(!desktop){await p.route('https://**/*',r=>r.abort());await p.goto('http://127.0.0.1:'+srv.address().port)}else{assert.equal(await p.evaluate(()=>window.__TAURI__.app.getIdentifier()),'local.poe2helper.qa30');await p.reload()}
await p.waitForFunction(()=>window.document.querySelector('#tClass').options.length>0,null,{timeout:25000});
if(!desktop){
 await p.emulateMedia({colorScheme:"dark"});
 await p.evaluate(async()=>{
  await loadGemData();await loadItemData();
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  check(shortAmount(1234567).includes('млн')&&fmtPrice(1000).includes('тыс.'),'compact prices');
  check(labDelta(0,5)==='+5'&&labDelta(20,25).includes('25%'),'DPS change');
  const boot={name:'Iron Greaves',rarity:'Normal',ilvl:50};
  const groups=modFamilies(boot);
  const life=groups.filter(g=>g[0].m.group==='IncreasedLife');
  check(life.length===1&&life[0].length>1&&life[0].every(t=>t.m.level<=50),'eligible life tiers');
  check(!availableTier(life[0][0],[{id:life[0][1].id}]),'conflicting family');
  check(!modFamilies({...boot,rarity:'Unique'}).length,'unique restrictions');
  const testMod={stats:['5% increased Light Radius','+(10-20) to Accuracy Rating'],rolls:[{min:5,max:5},{min:10,max:20}]};
  check(modText(testMod,[5,15]).includes('+15 to Accuracy'),'hybrid roll');
  setTab('notes');$('#notesEdit').click();$('#notes').value='test';$('#notes').dispatchEvent(new Event('input'));
  check($('#notesView').hidden&&$('#notes').value==='test','single editor');
  $('#notesEdit').click();check($('#notesView').textContent==='test','preview');B().notes='';renderNotes();
  const before={CombinedDPS:100,Life:100,skill:'A'};
  const rows=[{path:['a','b'],r:{...before,CombinedDPS:115,Life:98}},{path:['c'],r:{...before,CombinedDPS:110,Life:102}},{path:['d'],r:{...before,invalid:true}}];
  check(routeRank(before,rows,'CombinedDPS',[],false).rows[0].path.length===2,'absolute DPS');
  check(routeRank(before,rows,'CombinedDPS',[],true).rows[0].path[0]==='c','DPS per point');
  const safe=routeRank(before,rows,'CombinedDPS',['Life'],false);
  check(safe.rows.length===1&&safe.excluded.invalid===1&&safe.excluded.loss===1,'safety filters');
  check(routeRank(before,rows,'Life',[],false).excluded.flat===1,'no improvement');
  const singles=[['1'],['1','2'],['1','3'],['4'],['5']];
  const plans=combinePaths(singles,3,3);
  check(plans.some(p=>routeKey(p)==='1,2,3'&&branchesOf(p).length===2),'shared prefix');
  check(plans.some(p=>routeKey(p)==='1,4,5'&&branchesOf(p).length===3),'three branches');
  check(plans.every(p=>p.length<=3)&&new Set(plans.map(routeKey)).size===plans.length,'dedup and budget');
  check(!combinePaths(singles,2,2).some(p=>routeKey(p)==='1,2,3'),'budget excludes fork');
  check(combinePaths(singles,3,3,()=>false).length===singles.length,'reject invalid connections');
  check(combinePaths(singles,3,3,()=>true,6).truncated,'explicit cap');
  addBuild(blank("Hub QA"));setTab("tree");
  check(HUB.length===19,"hub loaded");
  for(let i=0;i<HUB.length;i++){
   const h=HUB[i];
   toggleHub(i);check(B().tree.hub[h.id]===0,"select "+h.id);
   $("#tUndo").click();check(!(h.id in (B().tree.hub||{})),"fresh undo "+h.id);
   if(h.choice){
    toggleHub(i);toggleHub(i);undoTree();check(B().tree.hub[h.id]===0,"undo choice "+h.id);
    undoTree();
   }
  }
  toggleHub(0);$("#tReset").click();check(!Object.keys(B().tree.hub||{}).length,"reset hub");
  undoTree();check(B().tree.hub.vorana===0,"undo reset");
  $("#tUndo").focus();document.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true}));check(!Object.keys(B().tree.hub||{}).length,"Ctrl+Z "+[S.tab,S.view,document.activeElement.id,document.querySelector("dialog[open]")?.id,TREE_HIST.length]);
  check(simpleDps(127.5,2.25,17.5,65).dps===319.50703125,"fractional DPS");
  check(simpleDps(100,2,101,50).error,"crit bounds");
  check(craftProbability({chance_pct:0.1,attempts:7}).attempts_for_95_pct===2995,"rare craft");
  check(craftProbability({chance_pct:100,attempts:1}).chance_to_succeed_pct===100,"certain craft");
  check(craftProbability({chance_pct:20,attempts:2.5}).error,"integer attempts");
  const record=el('div');
  calculationTrace=[];
  await runTool('calc_dps',{hit:127.5,aps:2.25,crit_chance_pct:17.5,crit_bonus_pct:65});
  await runTool('build_summary',{});
  showCalculationTrace(record,calculationTrace);calculationTrace=null;
  check(record.querySelectorAll('pre').length===1&&record.textContent.includes('319.50703125'),'exact trace without build context');
  const summary=marketSummary({prices:[{currency:'divine',amount:99},{currency:'chaos',amount:3},{currency:'chaos',amount:1}]});
  check(summary.median===2&&summary.currency==='chaos'&&!marketSummary({prices:[]}),"currency isolation");
  check(pickItems(['Flask','Charm'].map(item_class=>({item_class,name:item_class,visual_identity:{dds_file:'x'}})),true).length===2,'flask and charm catalogue');
  const box=document.createElement('div'),castles=['Karui','Ezomyte'].map((faction,index)=>({index,faction,block_x:index,block_y:1,relative_strength:0.5,adjacent_castle_indices:[1-index]}));
  renderWar(box,castles,'');renderWar(box,castles,'');
  check(box.querySelectorAll('svg').length===1,'duplicate map');
  box.querySelector('[data-castle="1"]').onclick();
  check(selectedCastle===1,'castle selection');
  box.querySelector('.warNeighbour').click();
  check(selectedCastle===0,'castle neighbour');
  setTab('gems');$('#gemKind').value='active';$('#gsearch').value='ice nova';renderCatalog();
  check($('#gfound button b')?.textContent==='Ice Nova','offline gem catalogue');
  $('#gemKind').value='';$('#gsearch').value='';renderCatalog();
  check($('#gfound').childElementCount===60,'first catalogue page');
 });
 for(const [width,height] of [[1280,720],[1024,680],[1440,900],[900,600]]){
  await p.setViewportSize({width,height});
  await p.evaluate(()=>{
   for(const tab of ['slots','gems','tree','craft','settings']){
    if(['craft','settings'].includes(tab))setView(tab);else{setView('build');setTab(tab)}
    const e=$('#content');
    if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+(tab==='settings'&&innerHeight<680?30:1))throw Error('Overflow '+tab+' at '+innerWidth);
    if(tab==='tree'&&$('#treeCanvas').clientHeight<innerHeight-190)throw Error('Tree viewport');
   }
   setView('build');setTab('overview');
  });
 }
 await p.setViewportSize({width:1280,height:820});
}
if(!desktop){
 await p.waitForFunction(()=>chatReady);
 await p.evaluate(async()=>{
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  const xml='<PathOfBuilding2><Build className="Witch" level="70"/><Items activeItemSet="2"><Item id="8"><![CDATA[Rarity: NORMAL\nDriftwood Wand]]></Item><ItemSet id="1"><Slot name="Helmet" itemId="7"/></ItemSet><ItemSet id="2" weaponSet="2"><Slot name="Weapon 1 Swap" itemId="8"/><Slot name="Boots" itemId="99"/></ItemSet></Items></PathOfBuilding2>';
  const imported=await importPoB(xml,"own");
  check(imported.wset===2&&imported.items["Weapon 2"].name==="Driftwood Wand","swap CDATA");
  check(imported.importReport.unread[0]==="Boots"&&imported.importReport.otherSets===1,"report");
  check(!(await importPoB("<PathOfBuilding2><Build/></PathOfBuilding2>","own")).importReport.stored,"missing inventory");
  const legacy=await importPoB('<PathOfBuilding2><Build/><Items><Item id="1">Rarity: NORMAL\nIron Greaves</Item><Slot name="Boots" itemId="1"/></Items></PathOfBuilding2>',"own");
  check(legacy.items.Boots.name==="Iron Greaves","legacy");
  setView("build");setTab("gems");
  check(!$("#gemPicker").offsetWidth,"closed catalogue");
  $("#gemToggle").click();
  check($("#gemPicker").matches(":popover-open"),"open catalogue");
  $("#gsearch").value="Ice Nova";renderCatalog();$("#gfound button").click();
  check(!$("#gemPicker").matches(":popover-open"),"close on select");
  $(".linkSupport").click();check($("#gemKind").value==="support"&&$("#gemTarget").value==="0","target support");
  $("#gemPicker").hidePopover();
  const links=draftLinks(["Lightning Arrow + Rapid Attacks I","Lightning Rod"],"Bow");check(links.includes("Lightning Rod"),"bow setup");
  let rejected=false;try{draftLinks(links.split("\n"),"Wand")}catch{rejected=true}check(rejected,"wrong weapon");
  await localCraftData();setView("craft");
  $("#cFind").value="Iron Greaves";renderCraftBasesList();$("#cBases button").click();
  $("#cPre button").click();$("#affixTabs button:last-child").click();$("#cSuf button").click();
  check(TARGET.length===2&&$(".cTargetCard").offsetWidth>$(".cModsCard").offsetWidth,"craft width");
  $("#wideResult").click();check(!$(".cModsCard").offsetWidth&&$("#cTarget").children.length===2,"focus result");
  $("#wideResult").click();$("#clearTarget").click();check(!TARGET.length,"clear craft");
  check(formatCraftChance(1/6,10)==="83,8%"&&formatCraftChance(0.5,1000)===">99,9%","chance");
  setView("build");setTab("overview");
  const original=providers.claude;
  SET.provider="claude";SET.model="qa";KEY="mock";
  openChat(true);
  check((await runTool("arithmetic",{initial:3,operations:["*","-"],values:[20,4]})).result===56,"profit");
  check((await runTool("arithmetic",{initial:3,operations:["/"],values:[0]})).error,"zero");
  providers.claude=async messages=>{
   check(messages.at(-1).content==="Привет","unexpected attachment");
   return {text:"**Привет** <img id=unsafe>",usage:{in:2,out:3}};
  };
  fillDraft("Привет");await send();
  check(thread.messages.length===2&&!$("#unsafe"),"render");
  const first=thread;
  $("#newChat").click();
  providers.claude=()=>new Promise((_,reject)=>chatRequest.signal.addEventListener("abort",()=>reject(Error("abort"))));
  fillDraft("Проверка");const request=send();$("#send").click();await request;
  check(!busy&&draft.value==="Проверка"&&!thread.messages.length,"abort");
  switchThread(first);await chatSaving;await loadChat();
  check(thread.messages.length===2&&threads.some(t=>t.draft==="Проверка"),"restore");
  const canvas=document.createElement("canvas");
  await addScreens([await new Promise(r=>canvas.toBlob(r))]);
  check(visionContent("openai","hi",attachments)[1].image_url.startsWith("data:image/jpeg"),"OpenAI image");
  providers.claude=async messages=>{
   check(messages.at(-1).content[1].source.media_type==="image/jpeg","Claude image");
   return {text:"ok",usage:{in:2,out:1}};
  };
  fillDraft("скрин");await send();await chatSaving;
  check(!attachments.length&&!JSON.stringify(await DS.get("chat")).includes("base64")&&thread.messages.at(-1).content==="ok","image privacy");
  providers.claude=original;openChat(false);
 });
 await p.reload();await p.waitForFunction(()=>chatReady&&$("#tClass").options.length>0);
}
const result=await p.evaluate(async()=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 for(const view of ['settings','craft','tools','data','build'])setView(view);
 for(const t of ['overview','slots','gems','stages','notes','tree'])setTab(t);
 const attr=Object.values(DATAX.nodes).find(n=>n.isAttribute&&n.options?.length&&vis(String(n.skill)));
 const id=String(attr.skill);
 B().tree.nodes=[id];renderTree();$('#openPassives').click();
 const sel=$('#passiveResults select');check(sel,'no attr');sel.value='dex';sel.onchange();check(B().tree.attr[id]==='dex','attr');
 $('#passiveQuery').value='cold';showPassivePanel();check($('#passiveResults button'),'search');$('#closePassives').click();
 undoTree();check(!B().tree.attr[id],'undo failed');
 const key=Object.keys(STR2SKILL)[0],j={name:'QA',skills:[{id:'Metadata/Items/Gems/SkillGemIceNova'}],passives:[{id:key,weapon_set:1}]};
 const bytes=fflate.zipSync(Object.fromEntries(['Act 1','Act 2','Act 10'].map(x=>['nested/'+x+' - QA.build',fflate.strToU8(JSON.stringify(j))])));
 await importBuildFiles([new File([bytes],'qa.zip')]);check(B().variants.length===3&&B().variants[2].name==='Act 10','stages');
 check(toBuildJson(B()).passives[0].weapon_set===1,'weapon set');
 let failed=false;try{readBuildArchive(new Uint8Array([0,2]))}catch{failed=true}check(failed,'bad zip');
 setTab('tree');GEM_VAR=0;renderTree();check($('#tTotal').disabled,'readonly');GEM_VAR=-1;renderTree();
 setTab("stages");check($("#stages button"),"stage link");
 $("#stages button").click();check(GEM_VAR===0&&S.tab==="tree","go to stage");
 setTab("gems");check($("#gems").readOnly,"stage text should be locked");
 const before=B().gems;addGem("Fireball",false);check(before===B().gems,"stage edit");
 check(buildContext(B()).viewed_stage.name==="Act 1","agent stage");
 GEM_VAR=-1;setTab("gems");check(!$("#gems").readOnly,"unlock gems");
 const gem=(await runTool("search_gems",{query:"Ice Nova"}))[0];check(gem.description&&gem.tags.length,"gem details");
 check((await runTool("calc_craft",{chance_pct:20,attempts:-1})).error,"negative attempts");
 check((await runTool("calc_craft",{chance_pct:20,attempts:3})).chance_to_succeed_pct.toFixed(1)==="48.8","craft chance");
 check((await runTool("calc_dps",{hit:100,aps:2,crit_chance_pct:20,crit_bonus_pct:50})).dps===220,"DPS");
 check((await runTool("suggest_tree_nodes",{focus:"cold"})).candidates,"node suggestions");
 setTab("tree");
 const sample=['Item Class: Boots','Rarity: Rare','Storm Steps','Iron Greaves','--------','Item Level: 78','--------','+85 to maximum Life','+23% to Cold Resistance','+10% to all Elemental Resistances','+20 to Strength while stationary'].join('\r\n');
 const it=parseItem(sample);check(it.base==="Iron Greaves"&&it.ilvl===78,"item parse");
 const ru=parseItem("Класс предмета: Сапоги\nРедкость: Редкий\nИмя\nСапоги\n--------\nУровень предмета: 70");
 check(ru.base==="Сапоги"&&ru.ilvl===70,"RU item");
 const query=JSON.parse(new URL(tradeSearch(it,"Conquerors of Wraeclast").url).searchParams.get("q")).query;
 check(query.type==="Iron Greaves"&&query.filters.type_filters.filters.rarity.option==="rare","trade base");
 const unique=tradeSearch({...it,rarity:"Unique"},"Standard");
 check(JSON.parse(new URL(unique.url).searchParams.get("q")).query.name===it.name,"trade unique");
 const fixture=blank("Stat test");fixture.items={Boots:{text:sample},"Weapon 1":{plannerStats:{explicit:{base_maximum_life:10}}},"Weapon 2":{plannerStats:{explicit:{base_maximum_life:20}}}};
 const totals=characterBonuses(fixture).total;check(totals.life===95&&totals.cold===33&&totals.fire===10&&!totals.str,"gear totals");
 fixture.wset=2;check(characterBonuses(fixture).total.life===105,"weapon switch");
 const original=B().tree;
 let changed=0;
 for(const node of Object.values(DATAX.nodes).filter(x=>x.isMultipleChoiceVariant&&x.options?.length>1&&TREE.nodes[x.skill])){
  const id=String(node.skill),asc=TREE.nodes[id].a,c=TREE.classes.find(c=>c.ascs.some(a=>a.id===asc));if(!c)continue;
  B().tree={cls:c.id,asc,nodes:[]};renderTree();toggleNode(id);if(!allocSet.has(id))continue;
  if(node.name==="Lessons in War"){
   toggleNode("52449");check(allocSet.has("52449"),"unlock Forged in Pain");
   check((await runTool("find_tree_node",{query:"Forged in Pain"}))[0]?.allocated,"agent unlocked node");
  }
  const before=JSON.stringify([...allocSet]);$('#openPassives').click();
  const choice=[...document.querySelectorAll('#passiveResults select')].find(x=>x.getAttribute('aria-label').endsWith(' '+id));
  check(choice,'variant control');choice.selectedIndex=1;choice.onchange();check(B().tree.variants[id]===node.options[1].id,'variant pick');
  if(node.name==="Lessons in War"){
   check(!allocSet.has("52449"),"drop locked passive");
   check((await runTool("find_tree_node",{query:"Forged in Pain"})).length===0,"agent locked node");
  }
  $('#closePassives').click();undoTree();check(JSON.stringify([...allocSet])===before,'variant undo');changed++;
  $("#tAsc").value="";$("#tAsc").onchange({target:$("#tAsc")});check(!allocSet.has(id),"clear previous ascendancy");
 }
 check(changed>0,"ascendancy path");B().tree=original;renderTree();
 return [changed,TREE.classes.length,Object.keys(TREE.nodes).length,B().gems,B().variants.length,document.documentElement.scrollWidth,innerWidth];
});
console.log(result);await p.waitForTimeout(600);if(process.env.POE_TEST_SCREENSHOT)await p.screenshot({path:process.env.POE_TEST_SCREENSHOT});assert.equal(errors.length,0);
if(!desktop)await br.close();srv.close();process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
