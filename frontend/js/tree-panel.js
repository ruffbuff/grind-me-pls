function activeTreeData(){return B().variants?.[GEM_VAR]||B().tree}
function treeChoices(){
 const src=activeTreeData();
 return {attributeChoices:src.attr||{},variantChoices:src.variants||{}};
}
function treeAllocation(){
 return {...treeChoices(),allocated:[...allocSet].map(Number),ascendId:treeAsc||undefined,classId:treeCls,weaponSets:WS};
}
function focusPassive(id){
 $("#passivesPanel").close();fitTo(String(id),3500);queueDraw();
}
function showPassivePanel(){
 if(!TREE)return flash("Дерево ещё загружается");
 const box=$("#passiveResults"),q=$("#passiveQuery").value.trim().toLowerCase();
 box.replaceChildren();
 const a=treeAllocation(),counts=new Map();
 function jump(id,label){
  const btn=el("button",label);btn.onclick=()=>focusPassive(id);return btn;
 }
 if(q){
  const matches=viewScene.nodes.filter(n=>{
   const d=TREE.nodes[n.skill];return d&&[d.n,d.st,n.skill].join(" ").toLowerCase().includes(q);
  }).sort((x,y)=>Number(TREE.nodes[y.skill].n.toLowerCase().startsWith(q))-Number(TREE.nodes[x.skill].n.toLowerCase().startsWith(q)));
  box.append(el("small","Найдено "+matches.length+(matches.length>80?" · показаны первые 80":"")));
  for(const n of matches.slice(0,80)){
   const d=TREE.nodes[n.skill];
   box.append(jump(n.skill,(allocSet.has(String(n.skill))?"✓ ":"")+d.n+" · "+d.st.replaceAll("\n"," · ")));
  }
  return;
 }
 for(const id of a.allocated){
  const node=DATAX.nodes[id];if(!node||node.classesStart?.length||node.isAscendancyStart)continue;
  const shown=CORE.shownNode(DATAX,id,a);if(!shown)continue;
  for(const line of shown.stats.flatMap(x=>x.split("\n")).map(x=>x.trim()).filter(Boolean))counts.set(line,(counts.get(line)||0)+1);
  if(!node.options?.length||!(node.isAttribute||node.isMultipleChoiceVariant))continue;
  const row=el("div","","row"),sel=el("select"),attr=node.isAttribute;
  sel.setAttribute("aria-label",node.name+" "+id);sel.disabled=GEM_VAR>=0;
  if(attr)sel.add(new Option("Атрибут не задан",""));
  for(const opt of node.options){
   const code=attr?{Strength:"str",Dexterity:"dex",Intelligence:"int"}[opt.name]:opt.id;
   if(code!=null)sel.add(new Option(opt.name+" · "+opt.stats.join(", "),code));
  }
  sel.value=String(attr?a.attributeChoices[id]||"":CORE.effectivePick(DATAX,id,a.variantChoices));
  sel.onchange=()=>{
   if(stageLocked())return;
   const next=attr?null:CORE.chooseVariant(DATAX,a,id,Number(sel.value),Number(startId()));
   pushHist();
   if(attr){
    const attrs=B().tree.attr??={};if(sel.value)attrs[id]=sel.value;else delete attrs[id];
   }else{
    allocSet=new Set(next.allocated.map(String));WS=next.weaponSets||{};
    B().tree.variants=next.variantChoices||{};
    const lost=a.allocated.length-next.allocated.length;
    if(lost)flash("Снято зависимых узлов: "+lost+". Можно отменить.");
   }
   commitTree();renderTree();showPassivePanel();
  };
  row.append(jump(id,node.name+" #"+id),sel);box.append(row);
 }
 box.append(el("h3","Свойства выбранных узлов"));
 if(!counts.size)box.append(el("small","Выберите узлы на дереве или найдите их по названию и свойству."));
 for(const [text,n] of counts)box.append(el("div",(n>1?n+" × ":"")+text));
}
$("#openPassives").onclick=()=>{
 if(!TREE)return flash("Дерево ещё загружается");
 $("#passiveQuery").value="";showPassivePanel();$("#passivesPanel").showModal();$("#passiveQuery").focus();
};
$("#passiveQuery").oninput=showPassivePanel;
$("#closePassives").onclick=()=>$("#passivesPanel").close();
