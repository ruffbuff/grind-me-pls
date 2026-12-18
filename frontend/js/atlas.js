// The overview shortcuts prepare questions only. Nothing is sent before the user presses Send.
function askContext(question){
 openChat(true);
 if(busy||!chatReady)return flash("Дождитесь готовности чата");
 if(draft.value||attachments.length)$("#newChat").click();
 $("#compareGuide").value="";$("#attachBuild").checked=true;
 fillDraft(question);saveChat();
}
function askSlot(slot,it){
 hideTip();
 const mods=(it.mods||[]).map(x=>ITEMDATA?.mods[x.id]?modText(ITEMDATA.mods[x.id],x.values):"").filter(Boolean);
 askContext("Оцени слот "+SLOT_RU[slot]+" для моего билда. Какие свойства сохранить при замене?\n"+(it.text||[it.name,...mods].join("\n")));
}
function syncGearRing(count){
 $("#gearFraction").textContent=count+"/10";
 $(".orbArt").style.setProperty("--angle",count*36+"deg");
 $("#gearRing").title="Заполнено "+count+" из 10 основных слотов. Некоторые слоты можно оставить пустыми.";
 $("#askEye b").textContent=B().gems?.trim()?"Проверить связку":"Собрать билд";
}
$("#gearRing").onclick=()=>{GEM_VAR=-1;setTab("slots")};
$("#askEye").onclick=()=>{
 const link=B().gems?.split("\n")[0]?.trim();
 askContext(link?"Проверь первую связку моего билда «"+link+"» для босса. Уточни уровень камней, если он неизвестен. Сравни поддержки в PoB, учитывая ману и защиту.":"Помоги собрать новый билд с нуля. Сначала уточни класс, уровень, цель и бюджет.");
};
let localSeq=0;
async function scanPob(){
 const seq=++localSeq,list=$("#saveList"),msg=$("#localMsg");
 list.replaceChildren();msg.textContent="Ищу сохранения в стандартных папках PoB 2…";
 try{
  const files=await invoke("local_pob_list");
  if(seq!==localSeq)return;
  msg.textContent=files.length?"Выберите сохранение. Импорт создаст копию, исходный XML останется без изменений.":"Сохранений не найдено. Сохраните билд в PoB 2 через Ctrl+S или выберите XML вручную.";
  for(const file of files){
   const row=el("button","","saveRow");
   row.append(el("b",file.id.slice(file.id.indexOf("/")+1)),el("small",new Date(file.modified*1000).toLocaleString("ru-RU")));
   row.onclick=async()=>{
    if(seq!==localSeq)return;
    row.disabled=true;msg.textContent="Читаю XML…";
    try{
     const xml=await invoke("local_pob_read",{id:file.id});
     const b=await importPoB(xml,"own");
     if(seq!==localSeq||!$("#impDlg").open)return;
     b.name=row.firstChild.textContent.replace(/\.xml$/i,"")+" · "+b.name;
     localSeq++;$("#impDlg").close();addBuild(b);flash("Загружена копия сохранения PoB 2");
    }catch(e){if(seq===localSeq)msg.textContent=String(e)}finally{row.disabled=false}
   };
   list.append(row);
  }
 }catch(e){if(seq===localSeq)msg.textContent=String(e)}
}
$("#impDlg").addEventListener("close",()=>{localSeq++});
$("#portalImport").onclick=()=>{openImport("own");$("#localFiles").hidden=false;if(TAURI)scanPob();else{$("#localMsg").textContent="Поиск доступен в Windows. Здесь можно открыть XML вручную.";$("#rescanPob").disabled=true}};
$("#rescanPob").onclick=scanPob;

// An original brass arch, an astrolabe and a glass iris.
const svg=(body)=>'<svg viewBox="0 0 96 84" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
$(".gateArt").innerHTML=svg(`<defs>
<linearGradient id="stone"><stop stop-color="#455065"/><stop offset=".24" stop-color="#f0ddae"/><stop offset=".55" stop-color="#8f7758"/><stop offset=".8" stop-color="#ffedba"/><stop offset="1" stop-color="#576070"/></linearGradient>
<radialGradient id="glade"><stop stop-color="#b3ecd9"/><stop offset=".4" stop-color="#46747d"/><stop offset="1" stop-color="#101829"/></radialGradient>
<clipPath id="vault"><path d="M24 72V38a24 24 0 0 1 48 0v34Z"/></clipPath></defs>
<g clip-path="url(#vault)"><rect width="96" height="84" fill="url(#glade)"/><circle cx="48" cy="33" r="8" fill="#fff5ce"/>
<path fill="#385a69" d="M11 68 35 40 49 55 58 45 68 52 82 37V78H11"/><path fill="#132c39" d="M17 42 39 61 47 60 62 56 77 41V74H17"/><path fill="#89c8bd" d="M45 60Q65 62 45 65T57 75H35Q32 69 47 66T45 60"/>
<g class="gateDoors" fill="#1c2a38" stroke="#bfa378"><path d="M19 11H48V76H19Z"/><path d="M77 11H48V76H77Z"/><circle cx="48" cy="46" r="10" fill="#23363c"/><path d="m48 33 3 10 8 3-8 3-3 10-3-10-8-3 8-3Z" fill="#c6a674"/></g></g>
<path fill="none" stroke="url(#stone)" stroke-width="5" d="M20 74V37a28 28 0 0 1 56 0v37M13 75H83M9 81H87"/>
<path fill="none" stroke="#ded0a6" d="M15 71V37a33 33 0 0 1 66 0v34M11 39H24M72 39H85M15 60 6 46M81 60 90 46M27 72V38a21 21 0 0 1 42 0v34"/>
<path d="m48 0 5 9-5 9-5-9Z" fill="#ffe2a0"/></svg>`.replace("</svg>",""));
$(".eyeArt").insertAdjacentHTML("afterbegin",svg(`<defs><radialGradient id="iris"><stop stop-color="#fff5c3"/><stop offset=".4" stop-color="#ffbf40"/><stop offset=".7" stop-color="#ac451e"/><stop offset="1" stop-color="#321220"/></radialGradient></defs>
<path d="M3 42Q48 -8 93 42 48 92 3 42Z" stroke="#ba9057" fill="#101620" stroke-width="2"/><circle cx="48" cy="42" r="29" fill="url(#iris)" stroke="#d5904d"/>
${Array.from({length:80},(_,i)=>'<path d="M48 '+(15+i%5)+'L'+(46+i%4)+' '+(23+i%9)+'" stroke="'+(i%2?"#ffd57f":"#722710")+'" opacity=".65" transform="rotate('+i*4.5+' 48 42)"/>').join("")}
<path class="pupil" d="M48 18Q32 42 48 66Q64 42 48 18" fill="#160d14"/><ellipse cx="38" cy="28" rx="8" ry="3" fill="#fff" opacity=".55" transform="rotate(-27 38 28)"/><path d="M19 18Q48 -2 77 18M19 66Q48 86 77 66" fill="none" stroke="#bfa168"/>`));
const bar=$("#routeProgress");
if(bar){
 const dial=el("span","","routeDial");bar.after(dial);
 const update=()=>{dial.hidden=bar.hidden;const v=Math.floor(100*bar.value/bar.max);dial.textContent=v+"%";dial.style.setProperty("--angle",v*3.6+"deg")};
 new MutationObserver(update).observe(bar,{attributes:true,attributeFilter:["hidden","value","max"]});update();
}
const themeFlip=el("button","","themeFlip");themeFlip.type="button";themeFlip.title="Быстро сменить светлую и тёмную тему";themeFlip.setAttribute("aria-label",themeFlip.title);
themeFlip.append(el("span","☀"),el("span","☾"),el("i"));$("#theme").parentElement.after(themeFlip);
themeFlip.onclick=()=>{const t=$("#theme");t.value=t.value==="dark"||t.value==="system"&&matchMedia("(prefers-color-scheme: dark)").matches?"light":"dark";t.dispatchEvent(new Event("change"))};

