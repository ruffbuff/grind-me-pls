// Shared outline icons. Only constant SVG paths are used here.
const glyphs={
 build:"M3 5h7l2 3h9v12H3z M3 10h18",
 tools:"M3 20V4m0 16h18 M7 16v-4m5 4V6m5 10V9",
 craft:"M4 20 15 9M9 4l4-2 9 9-3 3-9-9ZM4 20l-1-3 9-9",
 data:"M3 6c0-5 18-5 18 0s-18 5-18 0v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0",
 settings:"M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11M8 4h4v4H8zM13 10h4v4h-4zM6 16h4v4H6z",
 slots:"M12 2 21 6v5q0 7-9 11Q3 18 3 11V6Z M12 6v11",
 gems:"M2 9 7 3h10l5 6-10 12zM2 9h20M12 21 8 9l4-6 4 6-4 12",
 tree:"M12 14V8m0 6-6 3m6-3 6 3M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M18 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
 notes:"M5 3h14v18H5z M9 8h6M9 12h6M9 16h3",
 stages:"M3 19h6v-5h6V9h6V4M15 4h6v5",
 overview:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
 chat:"M4 4h16v13H9l-5 4V4zM8 9h8M8 12h5",
 panel:"M3 4h18v16H3zM9 4v16",
 plus:"M12 4v16M4 12h16",close:"M6 6l12 12M6 18 18 6",
 expand:"M4 10V4h6m4 16h6v-6M4 4l6 6m4 4 6 6",
 history:"M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l3 2",
 up:"M12 20V4M5 11l7-7 7 7",stop:"M6 6h12v12H6z",
 copy:"M8 8h12v13H8zM4 16V3h12",edit:"M4 20l1-5L17 3l4 4L9 19zM14 6l4 4",
 retry:"M4 11a8 8 0 1 1 2 7M4 5v6h6",check:"M4 12l5 5L20 6",
 star:"M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z",
};
function icon(name){
 const ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg"),p=document.createElementNS(ns,"path");
 for(const [k,v] of Object.entries({viewBox:"0 0 24 24",width:17,height:17,fill:name==="stop"?"currentColor":"none",stroke:"currentColor","stroke-width":1.65,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":true,class:"glyph"}))s.setAttribute(k,v);
 p.setAttribute("d",glyphs[name]||glyphs.star);s.append(p);return s;
}
for(const button of $$(".nv,#subnav button"))button.prepend(icon(button.dataset.view||button.dataset.tab));
$("#toggleSide").replaceChildren(icon("panel"));
$("#toggleAgent").prepend(icon("chat"));
$(".brandMark").append(icon("star"));
$(".sigil").append(icon("gems"));
$("#buildFilter").oninput=renderSide;
$("#upgradeJump").onclick=()=>{$("#calcJump").click();$("#labOpen").click()};
$("#groups").addEventListener("click",e=>{if(e.target.closest(".name")&&innerWidth<960)$("#side").classList.remove("on")});
$("#side").addEventListener("click",e=>{if(e.target.closest(".addList button")){$(".addMenu").open=false;$("#buildFilter").value="";renderSide()}},true);
$("#toggleSide").onclick=()=>{const side=$("#side");if($("#agent").classList.contains("on")&&innerWidth<=1300){openChat(false);side.classList.add("on")}else side.classList.toggle("on")};
$("#cover").insertAdjacentHTML("afterbegin",'<svg class="orbit" viewBox="0 0 420 180" aria-hidden="true"></svg>');
const orbit=$(".orbit");
for(let i=0;i<4;i++){
 const r=[38,63,92,128][i],n=[6,12,12,24][i];
 orbit.insertAdjacentHTML("beforeend",'<circle cx="266" cy="90" r="'+r+'"/>');
 for(let j=0;j<n;j++){
  const t=(j+i*.5)*2*Math.PI/n,x=266+Math.cos(t)*r,y=90+Math.sin(t)*r;
  orbit.insertAdjacentHTML("beforeend",'<path d="M266 90L'+x+' '+y+'"/><circle class="point" cx="'+x+'" cy="'+y+'" r="'+(j%3?2.3:4)+'"/>');
 }
}
