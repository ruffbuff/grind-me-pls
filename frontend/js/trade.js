const $=s=>document.querySelector(s),api=window.__TAURI__,input=$("#input");
let leagueName="";
function refresh(){
 estimateItem(input.value,leagueName);const it=parseItem(input.value),ok=!!it.rarity&&it.name!=="Предмет";
 $("#name").textContent=ok?it.name:"Скопируйте вещь из игры";
 $("#scope").textContent=ok?tradeSearch(it,leagueName).what:"Наведите на предмет в игре и нажмите Ctrl+C, затем Alt+Shift+D.";
 $("#open").disabled=!ok;$("#error").textContent="";
 $("#mods").textContent=ok?it.mods.join("\n"):"";
}
async function load(){
 const [name,text]=await api.core.invoke("trade_payload");
 leagueName=name;$("#league").textContent=name;input.value=text;refresh();if(!text)input.focus();
}
input.oninput=refresh;
$("#open").onclick=()=>api.core.invoke("plugin:opener|open_url",{url:tradeSearch(parseItem(input.value),leagueName).url}).catch(e=>$("#error").textContent=String(e));
$("#dismiss").onclick=()=>api.window.getCurrentWindow().close();
document.onkeydown=e=>{if(e.key==="Escape")$("#dismiss").click()};
api.event.listen("refresh-trade",load).then(load).catch(e=>$("#error").textContent=String(e));
