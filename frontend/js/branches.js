// Paths are shortest paths from the current allocation. A combination is identified by its node set.
const routeKey=path=>[...path].sort((a,b)=>a-b).join(",");
const branchesOf=path=>path.branches||[path];
function combinePaths(singles,budget,width,valid=()=>true,cap=1800){
 const paths=[],seen=new Set(),base=[];
 for(const p of singles){
  const key=routeKey(p);
  if(p.length>budget||seen.has(key))continue;
  if(paths.length>=cap){paths.truncated=true;break}
  seen.add(key);paths.push(p);base.push(p);
 }
 if(width===1||budget<2)return paths;
 // Enumerate by endpoint count. Never spend the budget twice on a common prefix.
 const eligible=base.filter(p=>p.length<budget);
 let attempts=0,ceiling=cap;
 function extend(start,parts,nodes,needed){
  for(let i=start;i<=eligible.length-needed;i++){
   if(++attempts>160000||paths.length>=ceiling){paths.truncated=true;return}
   const part=eligible[i],union=[...new Set([...nodes,...part])];
   if(union.length>budget-needed+1||union.length===nodes.length)continue;
   const next=[...parts,part];
   if(next.some(p=>!p.some(id=>!next.some(other=>other!==p&&other.includes(id)))))continue;
   if(needed>1){extend(i+1,next,union,needed-1);if(paths.truncated)return;continue}
   const key=routeKey(union);
   if(seen.has(key)||!valid(union))continue;
   seen.add(key);union.branches=next;paths.push(union);
  }
 }
 // Leave room for triples even on trees with thousands of possible pairs.
 const triples=width>=3&&budget>=3;
 if(triples)ceiling=Math.ceil((cap+paths.length)/2);
 extend(0,[],[],2);
 const cutPairs=paths.truncated;
 if(triples){
  paths.truncated=false;ceiling=cap;attempts=0;
  extend(0,[],[],3);
  paths.truncated=!!cutPairs||!!paths.truncated;
 }
 // Alternate singles and combinations in a short preview.
 const groups=[1,2,3].map(n=>paths.filter(p=>branchesOf(p).length===n));
 const mixed=[];
 for(let i=0;i<Math.max(...groups.map(x=>x.length));i++)for(const g of groups)if(g[i])mixed.push(g[i]);
 mixed.truncated=!!paths.truncated;
 return mixed;
}
function routePlan(b,budget,width){
 const singles=passivePaths(b,budget),t=b.tree,start=+TREE.starts[t.cls];
 const allocated=[...new Set([...t.nodes.map(Number),start])];
 const graph=CORE.buildTreeGraph(DATAX,start,new Set(allocated));
 const limit=+t.total||((DATAX.points?.basic||123)+CORE.passivePointBonus(DATAX,allocated,t.variants||{}));
 return combinePaths(singles,budget,width,path=>{
  const all=allocated.concat(path.map(Number));
  const picks={allocated:all,weaponSets:t.ws||{},attributeChoices:t.attr||{},variantChoices:t.variants||{}};
  return countTree(all,t.cls,t.asc,t.ws).base<=limit&&CORE.pruneAllocation(DATAX,start,picks,graph).allocated.length===all.length;
 });
}
function branchLabel(path){
 const parts=branchesOf(path);
 return parts.length===1?path.map(routeNode).join(" → "):parts.map(p=>routeNode(p.at(-1))+" № "+p.at(-1)).join(" + ");
}
function routeBreakdown(path){
 const box=$("#branchDetails");box.replaceChildren();
 const seen=new Set();
 branchesOf(path).forEach((part,i)=>{
  const row=el("div","","routeLine");
  const extra=part.filter(id=>!seen.has(id)).length;
  row.append(el("b","Ветка "+(i+1)+" · +"+extra+" очк."));
  for(const id of part){
   const chip=el("span",(seen.has(id)?"↳ ":"")+routeNode(id),"routeChip");
   chip.title="№ "+id+" · "+TREE.nodes[id].st+(seen.has(id)?" · уже учтён":"");
   if(seen.has(id))chip.classList.add("shared");
   row.append(chip);seen.add(id);
  }
  box.append(row);
 });
 box.hidden=branchesOf(path).length<2;
}
function routeAttr(path,attr){
 return attr?path.filter(id=>DATAX.nodes[id]?.isAttribute):[];
}
