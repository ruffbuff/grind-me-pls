// ---------- Старт ----------
(async()=>{
 if(TAURI&&window.__TAURI__.app?.getVersion)window.__TAURI__.app.getVersion().then(v=>$("#appVersion").textContent="PoE2 Helper "+v).catch(console.warn);
 treeCanvas=$("#treeCanvas");setupTreeInput();loadTooltips();loadItemData().then(()=>{if(S.tab==="slots")renderSlots()});loadGemData().then(()=>{if(S.tab==="gems")renderCatalog()});loadAgentKnowledge();
 fetch("hub-nodes.json").then(r=>r.json()).then(j=>{HUB=j.nodes;if(B())syncHub();queueDraw()}).catch(()=>{});
 await loadState();await loadSettings();initTrade();loadChat();
 await loadCached();
 try{await loadTreeBundle()}catch(e){flash("Дерево не загружено: "+e.message)}
 renderAll();renderData();
 applyTheme();applyUiZoom();syncSettingsUI();setView(S.view);setTab(S.tab);
 refreshData(false).finally(()=>prefetchImages());
})();
