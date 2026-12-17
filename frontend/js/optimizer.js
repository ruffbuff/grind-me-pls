// Compare like-for-like snapshots. Never reuse results after the PoB input changes.
const routeMetrics={
 CombinedDPS:"DPS",PhysicalMaximumHitTaken:"Макс. физ. удар",TotalEHP:"Эффективное здоровье",
 Life:"Здоровье",EnergyShield:"Энергетический щит",Armour:"Броня",Evasion:"Уклонение"
};
let routeCache=null,routeReport=null;
function currentRoutes(){
 return routeReport?.stamp===JSON.stringify(B())?routeReport.data:{error:"Нет актуального результата. Откройте расчёт PoB и проверьте пути дерева."};
}
function routeRank(before,entries,metric,guards,perPoint){
 const rows=[],excluded={invalid:0,loss:0,flat:0};
 for(const {path,r} of entries){
  if(!r||r.invalid||!Number.isFinite(r.CombinedDPS)||r.skill!==before.skill||!Number.isFinite(r[metric])||!Number.isFinite(before[metric])){
   excluded.invalid++;continue;
  }
  if(guards.some(k=>!Number.isFinite(r[k])||!Number.isFinite(before[k])||r[k]<before[k]-1e-8)){
   excluded.loss++;continue;
  }
  const gain=r[metric]-before[metric];
  if(gain<=1e-8){excluded.flat++;continue}
  rows.push({path,r,gain,score:gain/(perPoint?path.length:1)});
 }
 rows.sort((a,b)=>b.score-a.score||a.path.length-b.path.length||b.r.CombinedDPS-a.r.CombinedDPS||a.path.join().localeCompare(b.path.join()));
 return {rows,excluded};
}
function routeNode(id){return TREE.nodes[id]?.n||"№ "+id}
function routeSummary(row){
 const {path,r}=row;
 return {nodes:path.map(id=>({id,name:routeNode(id),stats:TREE.nodes[id].st})),points:path.length,
  gain:row.gain,perPoint:row.gain/path.length,stats:routeStats(r)};
}
function routeStats(r){
 return Object.fromEntries([...Object.keys(routeMetrics),"FireResist","ColdResist","LightningResist","ChaosResist"].map(k=>[k,r[k]]));
}
function routeOptions(){
 const metric=$("#labMetric").value,perPoint=$("#labOrder").value==="point",guards=[];
 if($("#guardDps").checked)guards.push("CombinedDPS");
 if($("#guardHit").checked)guards.push("PhysicalMaximumHitTaken");
 if($("#guardRes").checked)guards.push("FireResist","ColdResist","LightningResist","ChaosResist");
 return {metric,perPoint,guards};
}
async function optimizeRoutes(paths,calc,b,check,status,before,key){
 const {metric,perPoint,guards}=routeOptions();
 const limit=+$("#labScope").value,count=limit?Math.min(limit,paths.length):paths.length;
 if(!Number.isFinite(before[metric]))throw Error("PoB не вернул исходное значение выбранного показателя.");
 if(routeCache?.key!==key)routeCache={key,results:new Map()};
 const cache=routeCache.results;
 const selected=paths.slice(0,count),pending=selected.filter(p=>!cache.has(p.join()));
 const start=performance.now(),bar=$("#routeProgress");
 bar.hidden=false;bar.max=count;bar.value=count-pending.length;
 for(let i=0;i<pending.length;i+=12){
  check();
  const batch=pending.slice(i,i+12);
  const left=i?Math.ceil((performance.now()-start)/1000/i*(pending.length-i)):0;
  status.textContent="Проверено "+bar.value+" / "+count+(left?" · осталось около "+left+" с":"");
  const results=await calc(b,batch);check();
  results.forEach((r,j)=>cache.set(batch[j].join(),r));bar.value+=batch.length;
 }
 const entries=selected.map(path=>({path,r:cache.get(path.join())}));
 const {rows,excluded}=routeRank(before,entries,metric,guards,perPoint);
 const coverage="Проверено "+count+" из "+paths.length+" путей"+(count<paths.length?" · неполный поиск":"");
 const details=coverage+" · без роста "+excluded.flat+" · нарушили ограничения "+excluded.loss+" · не подтверждено "+excluded.invalid;
 if(!rows.length)throw Error(details+". По цели «"+routeMetrics[metric]+"» подходящего улучшения нет.");
 return {rows,metric,perPoint,details,coverage,guards,count,total:paths.length,excluded};
}
