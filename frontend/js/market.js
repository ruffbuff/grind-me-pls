// Compare the lowest online asking prices. Never mix currencies or claim a sale price.
let tradeIndex,estimateTimer,estimateSeq=0;
const tradeNorm=s=>s.toLowerCase().replace(/\[([^\]|]+)\|?([^\]]*)\]/g,(_,a,b)=>b||a).replace(/[+-]?(?:\d+(?:\.\d+)?|#)/g,"#").replace(/\s+/g," ").trim();
async function comparableQuery(item,invokeApi){
 const unique=/^(unique|уникальн)/i.test(item.rarity),rare=/^(rare|редк)/i.test(item.rarity);
 const query={status:{option:"online"},filters:{trade_filters:{filters:{sale_type:{option:"priced"}}}}},matched=[];
 if(unique)query.name=item.name;else query.type=item.base;
 if(rare){
  query.filters.type_filters={filters:{rarity:{option:"rare"}}};
  if(!tradeIndex){
   const data=await invokeApi("trade_stats");
   const index=new Map();
   for(const g of data.result.filter(x=>x.id==="explicit"))for(const entry of g.entries){
    const key=tradeNorm(entry.text);index.set(key,index.has(key)?null:entry.id);
   }
   tradeIndex=index;
  }
  for(const mod of item.mods){
   if(matched.length===4)break;
   const id=tradeIndex.get(tradeNorm(mod)),numbers=mod.match(/[+-]?\d+(?:\.\d+)?/g);
   if(!id||numbers?.length!==1||+numbers[0]<=0||matched.some(x=>x.id===id))continue;
   matched.push({id,min:Math.floor(+numbers[0]*.8),text:mod});
  }
  if(matched.length)query.stats=[{type:"and",filters:matched.map(({id,min})=>({id,value:{min}}))}];
 }
 return {query,matched,rare,unique};
}
function marketSummary(data){
 const groups=new Map();
 for(const p of data.prices){if(!groups.has(p.currency))groups.set(p.currency,[]);groups.get(p.currency).push(p.amount)}
 const [currency,a]=[...groups].sort((a,b)=>b[1].length-a[1].length)[0]||[];
 if(!a)return null;
 a.sort((a,b)=>a-b);const n=a.length;
 return {currency,min:a[0],max:a[n-1],median:(a[Math.floor(n/2)]+a[Math.floor((n-1)/2)])/2,count:n};
}
function estimateItem(text,leagueName){
 const box=document.querySelector("#estimate"),seq=++estimateSeq;clearTimeout(estimateTimer);
 if(!box)return;box.replaceChildren();
 const item=parseItem(text);
 if(!window.__TAURI__||!item.rarity||!text.includes("--------")||item.name==="Предмет")return;
 if(/[а-яё]/i.test(item.name+item.base)){box.textContent="Автооценка использует английские названия. Доступен поиск на русском.";return}
 box.textContent="Подбираю похожие объявления…";
 const invokeApi=window.__TAURI__.core.invoke;
 estimateTimer=setTimeout(async()=>{
  try{
   const {query,matched,rare,unique}=await comparableQuery(item,invokeApi);
   if(seq!==estimateSeq)return;
   const d=await invokeApi("estimate_trade",{league:leagueName,query});if(seq!==estimateSeq)return;
   const a=marketSummary(d),details=document.createElement("small");
   const basis=unique?"По имени уникального предмета":matched.length?"Моды ≥80% значения: "+matched.map(x=>x.text+" (от "+x.min+")").join(", "):"Только цена базы, без учёта модов";
   box.textContent="";const title=document.createElement("b");
   title.textContent=!a?"Нет предложений для сравнения":(a.count<3?"Мало данных · ":"Медиана · ")+a.median+" "+a.currency;
   details.textContent=basis+". "+(a?"Первые предложения по цене: "+a.min+"–"+a.max+" "+a.currency+" · "+a.count+" из "+d.prices.length+" в одной валюте. Всего "+d.total+".":"");
   box.append(title,document.createElement("br"),details);
   if(d.id&&a){const btn=document.createElement("button");btn.textContent="Похожие объявления ↗";btn.onclick=()=>invokeApi("plugin:opener|open_url",{url:"https://www.pathofexile.com/trade2/search/poe2/"+encodeURIComponent(leagueName)+"/"+encodeURIComponent(d.id)});box.append(document.createElement("br"),btn)}
  }catch(e){if(seq===estimateSeq){box.textContent="Оценка недоступна · "+String(e.message||e);const retry=document.createElement("button");retry.textContent="Повторить";retry.onclick=()=>estimateItem(text,leagueName);box.append(retry)}}
 },900);
}
