// ---------- Настройки агента ----------
const DEFAULT_MODEL={claude:"claude-sonnet-5-5",openai:""};
function renderSettings(){syncSettingsUI();$("#league").value=SET.league||"";$("#league").placeholder=DEFAULT_LEAGUE;$("#prov").value=SET.provider;$("#key").value=KEY;$("#remember").checked=!!SET.remember;
 $("#rememberWrap").style.display=TAURI?"flex":"none";fillModels()}
function fillModels(){const sel=$("#model"),list=SET.models[SET.provider]||[];sel.textContent="";
 if(!list.length){const v=SET.model||DEFAULT_MODEL[SET.provider]||"";sel.append(new Option(v||"— загрузите список —",v));$("#modelStatus").textContent="Нажмите «Загрузить список моделей», чтобы выбрать из доступных.";return}
 list.forEach(m=>sel.append(new Option(m.name,m.id)));
 if(!list.some(m=>m.id===SET.model))SET.model=(list.find(m=>m.id===DEFAULT_MODEL[SET.provider])||list[0]).id;sel.value=SET.model;$("#modelStatus").textContent=`Доступно моделей: ${list.length}`}
// The chosen model is remembered per provider: switching providers back and forth keeps each choice
$("#model").onchange=e=>{SET.model=e.target.value;SET.modelBy={...(SET.modelBy||{}),[SET.provider]:SET.model};saveSettings()};
$("#prov").onchange=async e=>{SET.modelBy={...(SET.modelBy||{}),[SET.provider]:SET.model};SET.provider=e.target.value;SET.model=(SET.modelBy||{})[SET.provider]||DEFAULT_MODEL[SET.provider]||"";
 KEY=TAURI&&SET.remember?await invoke("load_key",{provider:SET.provider}).catch(()=>""):"";$("#key").value=KEY;saveSettings();fillModels()};
$("#key").oninput=e=>{KEY=e.target.value.trim()};
// Remembered key follows the field: a cleared field or an unchecked box removes it from the credential store
$("#key").onchange=()=>{if(TAURI&&SET.remember)invoke("save_key",{provider:SET.provider,key:KEY}).catch(e=>flash("Ключ не сохранён: "+e))};
$("#remember").onchange=e=>{SET.remember=e.target.checked;saveSettings();if(!TAURI)return;
 if(SET.remember){if(KEY)invoke("save_key",{provider:SET.provider,key:KEY}).catch(e=>flash("Ключ не сохранён: "+e))}
 else for(const p of ["claude","openai"])invoke("save_key",{provider:p,key:""}).catch(()=>{})};
// League: free text with suggestions from poe.ninja; prices are cached per league
$("#league").onchange=e=>{SET.league=e.target.value.trim();saveSettings();$("#priceTable").textContent="";renderOverview()};
$("#loadLeagues").onclick=async()=>{const st=$("#leagueStatus");if(!TAURI){st.textContent="Список лиг доступен в десктопном приложении (poe.ninja закрыт для браузера)";return}
 st.textContent="Загружаю…";
 try{const list=await invoke("fetch_leagues");const dl=$("#leagueList");dl.textContent="";
  list.forEach(l=>dl.append(new Option(l.displayName||l.name,l.name)));
  st.textContent="Лиги с ценами: "+list.filter(l=>l.indexed).map(l=>l.name).join(", ")+". Выберите в поле выше."}
 catch(e){st.textContent="Не загрузилось: "+e}};
$("#loadModels").onclick=async()=>{const p=SET.provider;$("#modelStatus").textContent="Загружаю список…";
 try{let list=[];
  if(p==="claude"){let after="";for(let i=0;i<10;i++){const d=await getJSON("https://api.anthropic.com/v1/models?limit=100"+(after?"&after_id="+encodeURIComponent(after):""),
    {"x-api-key":KEY,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"});
    list.push(...d.data.map(m=>({id:m.id,name:m.display_name||m.id})));if(!d.has_more)break;after=d.last_id}}
  else{const d=await getJSON("https://api.openai.com/v1/models",{authorization:"Bearer "+KEY});
   list=d.data.map(m=>({id:m.id,name:m.id})).filter(m=>/^(gpt-|o\d|codex)/i.test(m.id)).sort((a,b)=>b.id.localeCompare(a.id))}
  SET.models[p]=list;saveSettings();fillModels()}
 catch(e){$("#modelStatus").textContent="Не удалось загрузить модели: "+e.message}};

// ---------- Интерфейс: тема, масштаб, узлы, полный экран ----------
function applyTheme(){document.documentElement.dataset.theme=SET.theme||"system";readColors();queueDraw()}
async function applyUiZoom(){const z=(SET.uiZoom||100)/100;
 try{if(TAURI){await window.__TAURI__.webview.getCurrentWebview().setZoom(z);document.body.style.zoom=""}
     else{document.body.style.zoom=String(z)}}
 catch(e){document.body.style.zoom=String(z)}
 $("#uiZoomVal").textContent=(SET.uiZoom||100)+"%"}
async function toggleFullscreen(){try{
 if(TAURI){const w=window.__TAURI__.window.getCurrentWindow();await w.setFullscreen(!(await w.isFullscreen()))}
 else if(!document.fullscreenElement){await document.documentElement.requestFullscreen()}
 else{await document.exitFullscreen()}}
 catch(e){flash("Полный экран недоступен: "+e.message)}}
function syncSettingsUI(){$("#theme").value=SET.theme||"system";$("#uiZoom").value=SET.uiZoom||100;$("#uiZoomVal").textContent=(SET.uiZoom||100)+"%";
 $("#nodeScale").value=SET.nodeScale||1.6;$("#nodeScaleVal").textContent=(SET.nodeScale||1.6).toFixed(1)+"×"}
$("#theme").onchange=e=>{SET.theme=e.target.value;saveSettings();applyTheme()};
$("#uiZoom").oninput=e=>{SET.uiZoom=+e.target.value;saveSettings();applyUiZoom()};
$("#nodeScale").oninput=e=>{SET.nodeScale=+e.target.value;$("#nodeScaleVal").textContent=SET.nodeScale.toFixed(1)+"×";saveSettings();queueDraw()};
$("#fsBtn").onclick=toggleFullscreen;
$("#resetUi").onclick=()=>{SET.theme="system";SET.uiZoom=100;SET.nodeScale=1.6;saveSettings();applyTheme();applyUiZoom();syncSettingsUI();queueDraw()};
document.addEventListener("keydown",e=>{
 if(e.key==="F11"){e.preventDefault();toggleFullscreen();return}
 if((e.ctrlKey||e.metaKey)&&["=","+","-","0"].includes(e.key)){e.preventDefault();
  SET.uiZoom=e.key==="0"?100:Math.min(180,Math.max(60,(SET.uiZoom||100)+(e.key==="-"?-10:10)));saveSettings();applyUiZoom();syncSettingsUI()}});
