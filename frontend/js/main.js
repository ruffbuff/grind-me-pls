// ---------- Старт ----------
(async()=>{
 treeCanvas=$("#treeCanvas");setupTreeInput();loadTooltips();loadItemData();loadAgentKnowledge();
 fetch("hub-nodes.json").then(r=>r.json()).then(j=>{HUB=j.nodes;queueDraw()}).catch(()=>{});
 await loadState();await loadSettings();loadChat();
 await loadCached();
 try{await loadTreeBundle()}catch(e){flash("Дерево не загружено: "+e.message)}
 renderAll();renderData();
 applyTheme();applyUiZoom();syncSettingsUI();setView(S.view);setTab(S.tab);
 refreshData(false).finally(()=>prefetchImages());
})();
