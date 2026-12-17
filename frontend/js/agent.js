// ---------- Агент ----------
// База знаний агента: сводки из frontend/agent-knowledge (своими словами, со ссылками на источники)
let AKNOW="";
const AK_FILES=["patch-1.0c.md","currency-farming.md","meta-chance-orbs.md","crafting-fracturing.md"];
async function loadAgentKnowledge(){const parts=await Promise.all(AK_FILES.map(f=>fetch("agent-knowledge/"+f).then(r=>r.ok?r.text():"").catch(()=>"")));AKNOW=parts.filter(Boolean).join("\n\n")}
function system(){return `Ты помощник по Path of Exile 2 внутри приложения PoE2 Helper. Общайся естественно и по-человечески. На приветствие и простые реплики отвечай коротко, без пересказа чего-либо о билдах и приложении.
Про механики (что именно даёт атрибут, как работает эффект) не утверждай без проверки: ищи через web_search или прямо скажи, что не проверял. Для советов (куда вложить очки, что усилит билд, какой буст дать) сначала посмотри билд: build_summary, затем suggest_tree_nodes с нужной целью. Объясни выбор простыми словами: что даёт узел, почему подходит к этому билду и заметкам. Не выдумывай узлы, которых нет в результатах. Данные открытого билда приходят в сообщении отдельным блоком, только когда пользователь спрашивает о своём билде. Тогда опирайся на него. Без такого запроса о билде не упоминай.
Для точных чисел (урон, цены, шансы, очки) вызывай инструменты, не считай в уме. Факты о патчах и модах ищи в вебе: сначала официальные патчноуты, затем вики. Если данные устарели или их нет, так и скажи. Не предлагай ботов и автоматизацию торговли.
Версия игры: 1.0.0b, лига ${LEAGUE}. Сегодня ${new Date().toLocaleDateString("ru")}.
Отвечай на языке пользователя простым текстом без Markdown. Названия предметов и умений оставляй на английском.${AKNOW?"\n\nБаза знаний приложения (сводки, не исчерпывающие; для важного проверь через инструменты или web_search):\n"+AKNOW:""}`}
function vis2(id,asc){const n=TREE.nodes[id];return !!n&&(!n.a||n.a===asc)}
const TOOLS=[
 {name:"search_items",description:"Поиск предмета в локальной базе RePoE (название на английском). До 10 совпадений.",params:{query:{type:"string"}},required:["query"],
  run:({query})=>DB.filter(d=>d.name.toLowerCase().includes(String(query).toLowerCase())).slice(0,10).map(d=>({name:d.name,unique:d.unique,class:d.cls}))},
 {name:"search_gems",description:"Поиск камня (умения или поддержки) в локальной базе RePoE.",params:{query:{type:"string"}},required:["query"],
  run:({query})=>GEMS.filter(g=>g.name.toLowerCase().includes(String(query).toLowerCase())).slice(0,10).map(g=>g.name)},
 {name:"find_tree_node",description:"Поиск узла дерева пассивок по названию (видимые узлы текущего билда). Возвращает тип, эффекты и выбран ли узел.",params:{query:{type:"string"}},required:["query"],
  run:({query})=>{if(!TREE)return{error:"дерево не загружено"};const b=B(),q=String(query).toLowerCase();
   return Object.entries(TREE.nodes).filter(([id,n])=>(!n.a||n.a===b.tree.asc)&&n.n.toLowerCase().includes(q)).slice(0,10)
    .map(([id,n])=>({id,name:n.n,kind:n.k,stats:n.st,allocated:b.tree.nodes.includes(id)}))}},
 {name:"get_prices",description:"Цены валют с poe.ninja за текущую лигу, в основной валюте. query необязателен.",params:{query:{type:"string"}},required:[],
  run:async({query})=>{const d=await loadPrices(false);return{primary:d.primary,items:d.lines.filter(l=>!query||l.name.toLowerCase().includes(String(query).toLowerCase())).slice(0,15).map(l=>({name:l.name,price:l.price,volume:Math.round(l.volume)}))}}},
 {name:"search_mods",description:"Моды для основы и уровня предмета с шансами выпадения (веса RePoE). gen: prefix или suffix, необязательно.",params:{base:{type:"string"},ilvl:{type:"number"},gen:{type:"string"}},required:["base","ilvl"],
  run:({base,ilvl,gen})=>{const b=baseByName(base)||BASES.find(x=>x.name.toLowerCase().includes(String(base).toLowerCase()));if(!b)return{error:"база не найдена"};
   if(!MODS.length)return{error:"моды ещё не загружены"};
   const gens=gen?[gen]:["prefix","suffix"];
   return{base:b.name,pools:Object.fromEntries(gens.map(g=>[g,craftPool(b,+ilvl,g).slice(0,25).map(x=>({mod:x.m.text,required_level:x.m.rl,chance_pct:+(x.p*100).toFixed(2)}))]))}}},
 {name:"parse_item",description:"Разбор текста предмета, скопированного в игре (Ctrl+C): редкость, основа, уровень, моды.",params:{text:{type:"string"}},required:["text"],run:({text})=>parseItem(text)},
  {name:"build_summary",description:"Сводка открытого билда: название, класс, ассенданси, очки, узлы, камни, снаряжение, заметки. Вызывай, когда нужен полный обзор билда.",params:{},required:[],
  run:()=>{const b=B();const st=TREE?TREE.starts[b.tree.cls]:null;const counts=TREE?countTree(b.tree.nodes,b.tree.cls,b.tree.asc):null;
   return{name:b.name,class:TREE?.classes.find(c=>c.id===b.tree.cls)?.name||"",ascendancy:b.tree.asc||"нет",
    points_total:b.tree.total??null,points_total_note:b.tree.total==null?"не задано (в файле Build Planner нет общего числа очков)":undefined,points_spent:counts?counts.main:null,asc_points_spent:counts?counts.asc:null,
    gems:(b.gems||"").split("\n").filter(l=>l.trim()),
    equipment:Object.entries(b.items).map(([s,it])=>({slot:s,item:it.name})),
    slot_hints:b.slotHints||{},notes:(b.notes||"").slice(0,800),stages:b.stages||[]}}},
 {name:"suggest_tree_nodes",description:"Подбор узлов дерева для свободных очков: узлы, соединённые с уже выбранными, отсортированные по совпадению с целью (focus: ключевые слова вроде life, cold, spell, crit, minion) и по типу (кейстоун, нотабл важнее малого узла). Возвращает названия и эффекты.",params:{focus:{type:"string"},count:{type:"number"}},required:["focus"],
  run:({focus,count})=>{if(!TREE)return{error:"дерево не загружено"};const b=B();const n=Math.min(+count||5,15);
   const alloc=new Set((b.tree.nodes||[]).map(String));const st=TREE.starts[b.tree.cls];alloc.add(String(st));
   const words=String(focus||"").toLowerCase().split(/[\s,]+/).filter(w=>w.length>=3);
   const kindW={keystone:3,notable:2,jewel:1,normal:0.5,mastery:0,attribute:0.5};
   const cands=new Set();for(const a of alloc)for(const x of ADJ.get(a)||[])if(!alloc.has(x)&&vis2(x,b.tree.asc))cands.add(x);
   const scored=[...cands].map(id=>{const nd=TREE.nodes[id];const text=(nd.n+" "+nd.st).toLowerCase();
     const hits=words.filter(w=>text.includes(w)).length;
     return{id,name:nd.n,kind:nd.k,stats:nd.st.split("\n").slice(0,4),score:hits*2+(kindW[nd.k]||0),hits}})
    .filter(x=>x.name&&x.score>0).sort((a,b)=>b.score-a.score).slice(0,n);
   return{focus,points_left:b.tree.total?Math.max(0,b.tree.total-(countTree(b.tree.nodes,b.tree.cls,b.tree.asc,b.tree.ws)?.main||0)):"не задано",
    candidates:scored,note:scored.length?"Выбирай из кандидатов, объясни почему; не выдумывай узлы, которых нет в списке.":"Подходящих узлов рядом нет: уточни цель или проверь ветку."}}},
 {name:"get_data_status",description:"Версии и время загрузки данных: база RePoE, дерево, цены.",params:{},required:[],
  run:()=>{let pr=null;try{pr=JSON.parse(localStorage.getItem("poe2h_prices")||"null")}catch(e){}return{repoe:MAN.repoe||null,tree:TREE_VER?{patch:TREE_VER.patch,built:TREE_VER.built}:null,prices_at:pr?new Date(pr.at).toISOString():null,items:DB.length,gems:GEMS.length}}},
 {name:"calc_dps",description:"DPS по формуле приложения: удар × скорость × (1 + шанс крита × бонус крит. урона).",params:{hit:{type:"number"},aps:{type:"number"},crit_chance_pct:{type:"number"},crit_bonus_pct:{type:"number"}},required:["hit","aps","crit_chance_pct","crit_bonus_pct"],
  run:a=>({dps:Math.round(a.hit*a.aps*(1+Math.min(a.crit_chance_pct,100)/100*a.crit_bonus_pct/100))})},
 {name:"calc_craft",description:"Ожидаемое число попыток крафта по шансу за попытку (%) и числу попыток по карману.",params:{chance_pct:{type:"number"},attempts:{type:"number"}},required:["chance_pct","attempts"],
  run:a=>{const p=Math.min(a.chance_pct/100,1);return p>0?{expected_attempts:+(1/p).toFixed(1),chance_to_succeed_pct:+((1-(1-p)**a.attempts)*100).toFixed(0)}:{error:"chance_pct must be > 0"}}}
];
async function runTool(name,input){const t=TOOLS.find(x=>x.name===name);if(!t)return{error:"unknown tool "+name};try{return await t.run(input||{})}catch(e){return{error:e.message}}}
function say(text,cls="",links=[]){const d=document.createElement("div");d.className="msg "+cls;d.textContent=text;
 new Map(links.map(l=>[l.url,l.title])).forEach((title,url)=>{if(!/^https?:/.test(url))return;const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener";a.textContent=title||url;d.append(a)});
 $("#log").append(d);d.scrollIntoView({block:"nearest"});return d}
async function post(url,headers,body){const r=await fetch(url,{method:"POST",headers:{"content-type":"application/json",...headers},body:JSON.stringify(body)});
 const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error?.message||"HTTP "+r.status);return data}
const providers={
 async claude(messages,key,model,onStatus){
  const claudeTools=TOOLS.map(t=>({name:t.name,description:t.description,input_schema:{type:"object",properties:t.params,required:t.required}}));
  const tools=[{type:"web_search_20250305",name:"web_search",max_uses:4},...claudeTools];
  let msgs=[...messages],text=[],links=[],uin=0,uout=0;
  for(let round=0;round<8;round++){
   const d=await post("https://api.anthropic.com/v1/messages",{"x-api-key":key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},{model,max_tokens:4096,system:system(),messages:msgs,tools});
   uin+=d.usage?.input_tokens||0;uout+=d.usage?.output_tokens||0;
   for(const b of d.content){
    if(b.type==="text"){text.push(b.text);(b.citations||[]).forEach(c=>c.url&&links.push({url:c.url,title:c.title}))}
    if(b.type==="web_search_tool_result"&&Array.isArray(b.content))b.content.forEach(c=>c.url&&links.push({url:c.url,title:c.title}));
   }
   if(d.stop_reason==="pause_turn"){msgs.push({role:"assistant",content:d.content});continue}
   if(d.stop_reason!=="tool_use")break;
   msgs.push({role:"assistant",content:d.content});
   const results=[];
   for(const b of d.content.filter(b=>b.type==="tool_use")){onStatus?.(b.name);results.push({type:"tool_result",tool_use_id:b.id,content:JSON.stringify(await runTool(b.name,b.input))})}
   msgs.push({role:"user",content:results});
  }
  return{text:text.join(""),links,usage:{in:uin,out:uout}}},
 async openai(messages,key,model,onStatus){
  const tools=[{type:"web_search"},...TOOLS.map(t=>({type:"function",name:t.name,description:t.description,parameters:{type:"object",properties:t.params,required:t.required},strict:false}))];
  let input=messages,prev=null,text=[],links=[],uin=0,uout=0;
  for(let round=0;round<8;round++){
   const body={model,instructions:system(),input,tools};if(prev)body.previous_response_id=prev;
   const d=await post("https://api.openai.com/v1/responses",{authorization:"Bearer "+key},body);
   uin+=d.usage?.input_tokens||0;uout+=d.usage?.output_tokens||0;prev=d.id;
   for(const o of d.output.filter(o=>o.type==="message"))for(const p of o.content||[]){if(p.text)text.push(p.text);(p.annotations||[]).forEach(a=>a.url&&links.push({url:a.url,title:a.title}))}
   const calls=d.output.filter(o=>o.type==="function_call");
   if(!calls.length)break;
   input=[];for(const c of calls){onStatus?.(c.name);input.push({type:"function_call_output",call_id:c.call_id,output:JSON.stringify(await runTool(c.name,JSON.parse(c.arguments||"{}")))})}
  }
  return{text:text.join(""),links,usage:{in:uin,out:uout}}}
};
let history=[];
// Билд уходит в запрос только если вопрос о нём (или включена галочка): приветствие не тянет данные билда
const BUILD_RE=/билд|буст|прирост|куда.*очк|очк.*(куда|потрат|вложит)|улучш|дерев|узел|предмет|снаряж|шмот|камн|умени|саппорт|поддерж|этап|прокач|dps|дпс|урон|крафт|цен|стоит|ассенд|класс|сравн|экипир|пассив|очк|моды?\b|валют|дроп|слот/i;
async function send(){const q=$("#q").value.trim();if(!q||busy)return;
 if(!KEY||!SET.model){setView("settings");flash("Введите ключ и выберите модель в Настройках");return}
 const wantBuild=$("#attachBuild").checked||BUILD_RE.test(q);
 const content=wantBuild?`${q}\n\n[Открытый билд пользователя, JSON]\n${JSON.stringify(B())}`:q;
 const msg={role:"user",content};
 busy=true;$("#send").disabled=true;say(q,"me");$("#q").value="";const wait=say("Думаю…");
 try{const r=await providers[SET.provider]([...history,msg],KEY,SET.model,n=>{wait.textContent="Думаю… ("+n+")"});
  wait.remove();say(r.text||"Пустой ответ. Попробуйте переформулировать.","",r.links);
  usage.in+=r.usage.in;usage.out+=r.usage.out;
  $("#log").append(el("div",`Токены за ответ: вход ${r.usage.in}, выход ${r.usage.out}`,"tok"));
  $("#usage").textContent=`За сессию: вход ${usage.in}, выход ${usage.out}`;
  // В истории только реплики, без JSON билда: контекст не раздувается
  if(r.text)history.push({role:"user",content:q},{role:"assistant",content:r.text})}
 catch(e){wait.textContent="Запрос не прошёл: "+e.message+". Проверьте ключ, модель и сеть.";$("#q").value=q}
 busy=false;$("#send").disabled=false}
$("#send").onclick=send;
$("#q").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}};
