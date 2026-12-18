// Local threads keep text and source links. Only the last 20 pairs are sent to the model.
const newThread=()=>({id:uid(),messages:[],draft:""});
let attachments=[],readingShots=false;
let thread=newThread(),threads=[thread],chatSaving=Promise.resolve(),chatReady=false;
const agentPanel=$("#agent"),chatLog=$("#log"),draft=$("#q");
function updateChatHeader(){
 $("#chatModel").textContent=SET.model||"Выбрать модель";
 $("#chatBuild").textContent=($("#compareGuide").value?"Сравнение · ":$("#attachBuild").checked?"Билд · ":"Контекст · ")+(B()?.name||"Без названия");
 $("#contextBtn").classList.toggle("linked",!!$("#compareGuide").value||$("#attachBuild").checked);
}
function resizeDraft(){
 draft.style.height="auto";draft.style.height=Math.min(155,Math.max(32,draft.scrollHeight))+"px";
 $("#send").disabled=!busy&&(!draft.value.trim()&&!attachments.length||readingShots);updateChatHeader();
}
function openChat(on){
 agentPanel.classList.toggle("on",on);$("#toggleAgent").setAttribute("aria-expanded",String(on));
 if(on){updateChatHeader();resizeDraft();draft.focus();scrollChat()}
 else agentPanel.classList.remove("wide");
}
function scrollChat(){chatLog.scrollTop=chatLog.scrollHeight;$("#latest").hidden=true}
chatLog.onscroll=()=>{$("#latest").hidden=chatLog.scrollHeight-chatLog.clientHeight-chatLog.scrollTop<100};
$("#latest").onclick=scrollChat;
$("#toggleAgent").onclick=()=>openChat(!agentPanel.classList.contains("on"));
$("#chatClose").onclick=()=>openChat(false);
$("#chatExpand").onclick=()=>{agentPanel.classList.toggle("wide");resizeDraft()};
for(const [id,g] of Object.entries({threads:"history",newChat:"plus",chatClose:"close",chatExpand:"expand",send:"up"}))$("#"+id).append(icon(g));
$("#contextBtn").prepend(icon("plus"));
$("#contextBtn").onclick=()=>{$("#chatOptions").hidden=!$("#chatOptions").hidden;$("#threadList").hidden=true};
$("#compareGuide").onchange=$("#attachBuild").onchange=updateChatHeader;
document.addEventListener("keydown",e=>{
 if(e.key!=="Escape"||document.querySelector("dialog[open]")||!agentPanel.classList.contains("on"))return;
 if(!$("#threadList").hidden)$("#threadList").hidden=true;
 else if(!$("#chatOptions").hidden)$("#chatOptions").hidden=true;
 else if(agentPanel.classList.contains("wide"))agentPanel.classList.remove("wide");
 else openChat(false);
});
function actionButton(g,label,action){
 const b=el("button");b.append(icon(g));b.title=label;b.setAttribute("aria-label",label);b.onclick=action;return b;
}
function inlineText(node,line){
 for(const token of line.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\))/g)){
  const link=token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
  if(link){const a=el("a",link[1]);a.href=link[2];a.target="_blank";a.rel="noopener noreferrer";node.append(a)}
  else if(token.startsWith("**")&&token.endsWith("**"))node.append(el("strong",token.slice(2,-2)));
  else if(token.startsWith("\x60")&&token.endsWith("\x60"))node.append(el("code",token.slice(1,-1)));
  else node.append(document.createTextNode(token));
 }
}
function messageText(node,text){
 let code=null;
 for(const line of text.split("\n")){
  if(line.startsWith("\x60\x60\x60")){if(code)code=null;else{code=el("pre");node.append(code)}continue}
  if(code){code.append(document.createTextNode(line+"\n"));continue}
  if(!line.trim()){node.append(el("div","","lineGap"));continue}
  const p=el(/^#{1,4} /.test(line)?"h3":"p");
  inlineText(p,line.replace(/^#{1,4} /,"").replace(/^[-*] /,"• "));node.append(p);
 }
}
function fillDraft(text){
 draft.value=text;draft.focus();resizeDraft();thread.draft=text;$("#threadList").hidden=true;
}
function say(text,cls="",links=[],question=""){
 const d=el("article","","msg "+cls),body=el("div","","messageBody");
 if(cls==="me")body.textContent=text;else messageText(body,text);
 d.append(body);
 const refs=new Map(links.filter(l=>/^https?:\/\//.test(l.url)).map(l=>[l.url,l.title]));
 if(refs.size){
  const area=el("details","","chatRefs");area.append(el("summary","Источники · "+refs.size));
  refs.forEach((title,url)=>{const a=el("a",title||url);a.href=url;a.target="_blank";a.rel="noopener noreferrer";area.append(a)});d.append(area);
 }
 const actions=el("div","","msgTools");
 actions.append(actionButton("copy","Копировать",async e=>{
  const button=e.currentTarget;
  try{await navigator.clipboard.writeText(text);button.replaceChildren(icon("check"));setTimeout(()=>button.replaceChildren(icon("copy")),1200)}
  catch{const range=document.createRange();range.selectNodeContents(body);getSelection().removeAllRanges();getSelection().addRange(range);flash("Нажмите Ctrl+C")}
 }));
 if(cls==="me")actions.append(actionButton("edit","Изменить и отправить заново",()=>fillDraft(text)));
 else if(question)actions.append(actionButton("retry","Повторить запрос",()=>{if(!busy){fillDraft(question);send()}}));
 d.append(actions);chatLog.append(d);return d;
}
function welcome(){
 const intro=el("div","","intro");intro.append(icon("star"),el("h2","Что разберём?"),el("p","Можно спросить о билде, обсудить идею или начать другую тему."));
 for(const [label,prompt] of [["Собрать новый билд","Собери полный новый билд с нуля для "],["Разобрать билд","Посмотри мой билд. Что стоит улучшить в первую очередь и почему?"],["Подобрать пассивы","Предложи варианты для следующих трёх очков. Что даст каждый вариант?"],["Разобраться в механике","Помоги разобраться, как работает "]]){
  const b=el("button",label);b.onclick=()=>fillDraft(prompt);intro.append(b);
 }
 chatLog.append(intro);
}
function drawThread(){
 chatLog.replaceChildren();
 if(!thread.messages.length)welcome();
 let last="";
 for(const m of thread.messages){
  if(m.role==="user")last=m.content;
  const message=say(m.content,m.role==="user"?"me":"",m.links||[],last);
  if(m.buildDraft)showDraft(message,m.buildDraft);
 }
 draft.value=thread.draft||"";resizeDraft();scrollChat();
}
let draftTimer;
function saveChat(){
 clearTimeout(draftTimer);
 if(!chatReady)return;
 const data=JSON.stringify({current:thread.id,threads});
 chatSaving=chatSaving.then(()=>DS.set("chat",JSON.parse(data))).catch(()=>flash("Не удалось сохранить историю чата"));
}
async function loadChat(){
 try{
  const saved=await DS.get("chat");
  if(Array.isArray(saved))thread.messages=saved;
  else if(saved?.threads?.length){threads=saved.threads;thread=threads.find(t=>t.id===saved.current)||threads[0]}
  chatReady=true;drawThread();
 }catch{flash("Не удалось открыть историю чата")}
}
function switchThread(t){
 if(busy)return;
 thread.draft=draft.value;if(thread!==t){attachments=[];drawShots()}thread=t;$("#threadList").hidden=true;
 $("#compareGuide").value="";$("#attachBuild").checked=false;drawThread();saveChat();draft.focus();
}
$("#newChat").onclick=()=>{
 if(busy)return;
 if(thread.messages.length||draft.value||attachments.length){const t=newThread();threads.unshift(t);switchThread(t)}
 else switchThread(thread);
};
$("#threads").onclick=()=>{
 const panel=$("#threadList");panel.hidden=!panel.hidden;$("#chatOptions").hidden=true;
 if(panel.hidden)return;
 panel.replaceChildren(el("h3","Диалоги"));
 for(const t of threads){
  const row=el("div","","threadRow"),title=t.messages[0]?.content||t.draft||"Новый диалог";
  const go=el("button",title.slice(0,100),t===thread?"selected":"");
  go.title=title.slice(0,300);go.onclick=()=>switchThread(t);
  const remove=actionButton("close","Удалить диалог",()=>{
   if(busy)return;
   if(!remove.dataset.sure){remove.dataset.sure=1;remove.textContent="Удалить?";return}
   threads=threads.filter(x=>x!==t);if(!threads.length)threads.push(newThread());
   switchThread(thread===t?threads[0]:thread);
  });
  row.append(go,remove);panel.append(row);
 }
};
function sending(on){
 busy=on;$("#attachShot").disabled=on;$("#newChat").disabled=$("#threads").disabled=on;$("#send").replaceChildren(icon(on?"stop":"up"));
 $("#send").title=on?"Остановить":"Отправить · Enter";$("#send").setAttribute("aria-label",$("#send").title);
 resizeDraft();
}
const activity={compose_build:"Сравниваю варианты билда в PoB",calculate_pob:"Считаю в PoB",optimizer_results:"Сравниваю пути",get_prices:"Проверяю биржу",build_summary:"Читаю билд",calc_dps:"Считаю DPS",calc_craft:"Считаю вероятность"};
async function send(){
 const q=draft.value.trim()||(attachments.length?"Разбери снимок, перечисли видимые данные и уточни, чего не хватает для проверки.":"");if(!q||busy||!chatReady||readingShots)return;
 if(!KEY||!SET.model){saveChat();openChat(false);setView("settings");flash("Выберите модель и укажите ключ. Черновик сохранён.");return}
 const b=B(),stamp=JSON.stringify(b),activeLeague=league(),target=S.builds.find(x=>x!==b&&x.id===$("#compareGuide").value);
 const content=target?comparisonPrompt(q,b,target):$("#attachBuild").checked||BUILD_RE.test(q)?q+"\n\n[Данные билда пользователя, JSON]\n"+JSON.stringify(buildContext(b)):q;
 const messages=thread.messages.slice(-40).map(({role,content})=>({role,content}));
 const photos=attachments.slice();
 messages.push({role:"user",content:visionContent(SET.provider,content,photos)});
 chatRequest=new AbortController();calculationTrace=[];sending(true);
 $("#threadList").hidden=$("#chatOptions").hidden=true;$(".intro")?.remove();
 const shown=photos.length?q+"\n[Снимков: "+photos.length+" · для повтора прикрепите заново]":q;
 say(shown,"me");fillDraft("");const wait=el("div","Думаю…","thinking");chatLog.append(wait);scrollChat();
 try{
  const r=await providers[SET.provider](messages,KEY,SET.model,n=>{wait.textContent=(activity[n]||"Проверяю данные")+"…"});
  chatRequest.signal.throwIfAborted();
  const follow=$("#latest").hidden;wait.remove();
  const answer=say(r.text||"Ответ пуст. Повторите запрос.","",r.links,photos.length?null:q);
  if(stamp!==JSON.stringify(B())||activeLeague!==league())answer.prepend(el("p","Билд или лига изменились во время ответа. Перепроверьте расчёт.","staleCalc"));
  showCalculationTrace(answer,calculationTrace);if(calculationTrace.draft)showDraft(answer,calculationTrace.draft);
  usage.in+=r.usage.in;usage.out+=r.usage.out;$("#usage").textContent="Токены за сеанс · "+usage.in+" вход / "+usage.out+" выход";
  if(!r.text&&!draft.value)fillDraft(q);
  if(r.text){attachments=[];drawShots();thread.messages.push({role:"user",content:shown},{role:"assistant",content:r.text,links:r.links||[],buildDraft:calculationTrace.draft});saveChat()}
  if(follow)chatLog.scrollTop=Math.min(answer.offsetTop-chatLog.offsetTop,chatLog.scrollHeight);
 }catch(e){
  wait.textContent=chatRequest.signal.aborted?"Ответ остановлен":"Ошибка запроса · "+String(e.message||e);
  if(!draft.value)fillDraft(q);saveChat();
 }finally{chatRequest=null;calculationTrace=null;sending(false)}
}
draft.oninput=()=>{thread.draft=draft.value;resizeDraft();clearTimeout(draftTimer);draftTimer=setTimeout(saveChat,350)};
draft.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}};
$("#send").onclick=()=>{if(busy){chatRequest?.abort();return}send()};
