$("#wideResult").onclick=e=>{
 const wide=$(".craftWrap").classList.toggle("wideResult");
 e.currentTarget.textContent=wide?"К модам":"Развернуть";e.currentTarget.setAttribute("aria-pressed",wide);
};
$("#gemToggle").addEventListener("click",()=>{
 if(!$("#gemPicker").matches(":popover-open")){
  $("#gemKind").value="";$("#gemTag").value="";$("#gsearch").value="";
 }
});
function formatCraftChance(p,n){
 const x=-Math.expm1(n*Math.log1p(-p))*100;
 return p===1?"100%":x>=99.95?">99,9%":x<.05?"<0,1%":x.toFixed(1).replace(".",",")+"%";
}
function renderCraftPreview(){
 const panel=$("#craftPreview");panel.replaceChildren();
 $("#clearTarget").disabled=!TARGET.length;
 const title=el("div");title.append(el("small",CBASE?"УРОВЕНЬ ПРЕДМЕТА · "+CILVL:"ПРЕДМЕТ"),el("strong",CBASE?.name||"База не выбрана"));panel.append(title);
 for(const gen of ["prefix","suffix"]){
  const n=TARGET.filter(x=>x.gen===gen).length;
  const g=el("div");g.append(el("small",gen==="prefix"?"Префиксы":"Суффиксы"));
  for(let i=0;i<3;i++)g.append(el("i","",i<n?"used":""));
  panel.append(g);
 }
}
for(const btn of $$("#affixTabs button"))btn.onclick=()=>{
 for(const b of $$("#affixTabs button"))b.classList.toggle("on",b===btn);
 $(".cCols").classList.toggle("suffix",btn.dataset.pool==="suffix");
};
$("#clearTarget").onclick=()=>{TARGET=[];renderCraftMods()};
$("#cN").onchange=e=>{e.target.value=Math.min(1000000,Math.max(1,Math.floor(+e.target.value||1)));renderTarget()};
for(const [id,trigger,search] of [["gemPicker","gemToggle","gsearch"],["basePicker","baseToggle","cFind"]]){
 const panel=$("#"+id),button=$("#"+trigger);
 function place(){
  const r=button.getBoundingClientRect();
  panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,id==="basePicker"?r.left:r.right-panel.offsetWidth))+"px";
  panel.style.top=r.bottom+6+"px";panel.style.maxHeight=Math.max(140,innerHeight-r.bottom-16)+"px";
 }
 panel.ontoggle=async e=>{
  if(e.newState!=="open")return;
  place();$("#"+search).focus();
  if(id==="gemPicker"){await loadGemData();renderCatalog()}
  else{await localCraftData();renderCraftBasesList()}
 };
 window.addEventListener("resize",()=>{if(panel.matches(":popover-open"))place()});
}
// Offline projection uses the same item domains and ordered spawn weights as the equipment editor.
async function localCraftData(){
 if(BASES.length&&MODS.length)return;
 await loadItemData();if(!ITEMDATA||BASES.length&&MODS.length)return;
 BASES=Object.entries(ITEMDATA.items).filter(([,v])=>v.modDomain==="Item"&&v.rarity==="normal"&&v.classLabel&&v.tags?.length)
  .map(([name,v])=>({name,cls:v.classLabel,dl:v.dropLevel,tags:v.tags}));
 MODS=Object.entries(ITEMDATA.mods).filter(([,m])=>m.domain==="Item"&&["Prefix","Suffix"].includes(m.generationType)&&m.stats?.length&&m.spawnWeights?.length)
  .map(([id,m])=>({id,gen:m.generationType.toLowerCase(),rl:m.level,grp:m.group||familyKey(m),sw:m.spawnWeights.map(w=>[w.tag,w.weight]),text:m.stats.join(" ")}));
}
