// ---------- Заметки ----------
// Вид: абзацы и списки; правка в textarea по кнопке
function renderNotes(){const v=$("#notesView");v.textContent="";const txt=B().notes||"";
 if($("#notes").value!==txt)$("#notes").value=txt;
 $("#noteCount").textContent=txt.length+" симв.";v.hidden=!$("#notesBox").hidden;if(v.hidden)return;
 if(!txt.trim()){v.append(el("small","Заметок пока нет. Нажмите «Редактировать»."));return}
 txt.split(/\n\s*\n/).forEach(par=>{const lines=par.split("\n").map(s=>s.trim()).filter(Boolean);if(!lines.length)return;
  const card=el("div","","ncard");
  if(lines.every(l=>/^[-•*]\s/.test(l))){const ul=el("ul");lines.forEach(l=>ul.append(el("li",l.replace(/^[-•*]\s*/,""))));card.append(ul)}
  else lines.forEach(l=>card.append(el("p",l)));
  v.append(card)})}
$("#notesEdit").onclick=()=>{const box=$("#notesBox");box.hidden=!box.hidden;$("#notesEdit").textContent=box.hidden?"Редактировать":"Готово";renderNotes();if(!box.hidden)$("#notes").focus()};
$("#notes").oninput=e=>{B().notes=e.target.value;save();$("#noteCount").textContent=e.target.value.length+" симв."};


// ---------- Всё вместе ----------
function renderAll(){GEM_VAR=-1;renderSide();renderOverview();renderSlots();$("#gems").value=B().gems||"";renderGems();renderStages();renderNotes();
 renderTree();if(S.view==="build")$$("#subnav button").forEach(x=>x.classList.toggle("on",x.dataset.tab===S.tab));}
