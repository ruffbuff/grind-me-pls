// The report describes the original file. Counts below always describe the edited build.
function renderProfile(b){
 const box=$("#diagnosis"),r=b.importReport,gear=curSlots(b).filter(k=>b.items[k]);
 syncGearRing(gear.length);box.replaceChildren();$("#gameFacts").value=b.gameFacts||"";
 function line(title,detail,tab,ok){
  const btn=el("button","","fact"+(ok?" ok":""));
  btn.append(el("span",title),el("small",detail),el("span","›"));
  btn.onclick=()=>tab?(GEM_VAR=-1,setTab(tab)):($(".paramsCard").open=true,$("#lvl").focus());
  box.append(btn);
 }
 line("Уровень",b.level?String(b.level):"Указать",null,b.level);
 line("Комплект "+wsOf(b),gear.length?gear.length+" из 10 слотов":"Добавить вещи","slots",gear.length);
 if(gear.length<curSlots(b).length){
  const gap=el("details","","slotGaps"),links=el("div");
  gap.append(el("summary","Заполнить пустые слоты"),el("small","Выберите слот, скопируйте предмет в игре через Ctrl+C и вставьте текст в окно предмета. Некоторые слоты можно оставить пустыми."),links);
  for(const key of curSlots(b).filter(k=>!b.items[k])){
   const btn=el("button",SLOT_RU[key]||key);
   btn.onclick=()=>{GEM_VAR=-1;setTab("slots");openPicker(key);$("#paste").closest("details").open=true;$("#paste").focus()};
   links.append(btn);
  }
  box.append(gap);
 }
 line("Камни",b.gems?.trim()?"Есть связки":"Добавить","gems",b.gems?.trim());
 line("Пассивы",b.tree.nodes.length?b.tree.nodes.length+" узлов":"Проверить","tree",b.tree.nodes.length);
 const note=s=>box.append(el("small",s,"importNote"));
 if(r){
  if(!r.stored)note("В XML нет предметов. В PoB выполните Items and Skills и повторите экспорт.");
  else if(!r.assigned)note("В XML есть предметы, но нет назначений в активном наборе. Проверьте Items в PoB.");
  if(r.otherSets&&Array.isArray(r.sets)){
   const select=el("select");select.setAttribute("aria-label","Набор предметов из исходного XML");
   for(const set of r.sets)select.add(new Option((set.title||"Набор "+set.id)+" · "+set.count+" сл.",set.id));
   select.value=r.setId;
   const copy=el("button","Открыть набор в копии");copy.disabled=true;
   select.onchange=()=>copy.disabled=select.value===r.setId;
   copy.onclick=async()=>{
    try{
     const doc=parsePobDocument(b.pobXml);
     doc.querySelector("Items").setAttribute("activeItemSet",select.value);
     const next=await importPoB(new XMLSerializer().serializeToString(doc),b.group);
     next.name=b.name+" · "+select.selectedOptions[0].text;addBuild(next);
    }catch(err){flash(err.message)}
   };
   box.append(el("small","Наборы из исходного XML без последующих правок"),select,copy);
  }
  if(r.unread?.length)note("При импорте пропущены слоты: "+r.unread.join(", "));
 }
 if(b.pobSkipped)note("Не найдено узлов при импорте: "+b.pobSkipped);
 const second=wsOf(b)===1?2:1;
 if(!b.items["Weapon "+wsOf(b)]&&b.items["Weapon "+second])note("Оружие есть в комплекте "+second+". Переключите его в снаряжении.");
}
$("#gameFacts").oninput=e=>{B().gameFacts=e.target.value;save()};
$("#realImport").onclick=()=>openImport("own");
$("#pickXml").onclick=()=>$("#xmlFile").click();
$("#xmlFile").onchange=async e=>{
 const file=e.target.files[0];e.target.value="";if(!file)return;
 try{
  if(file.size>16000000)throw Error("Файл больше 16 МБ");
  const xml=await file.text();parsePobDocument(xml);resetPlanner();
  $("#pobCode").value=xml;$("#impGo").click();
 }catch(err){$("#impStatus").textContent=err.message}
};
$("#reviewBuild").onclick=()=>{
 openChat(true);if(busy||!chatReady)return;
 if(thread.messages.length||draft.value||attachments.length)$("#newChat").click();
 $("#attachBuild").checked=true;$("#compareGuide").value="";
 fillDraft("Разбери мой текущий билд. Сначала проверь, каких данных не хватает и что стоит показать на скриншоте. Сопоставь уточнения из игры с импортом. Предложи ближайшее улучшение и проверь его расчётом, если данных достаточно.");
 saveChat();
};


function drawShots(){
 const box=$("#shots");box.replaceChildren();box.hidden=!attachments.length;
 for(const src of attachments){
  const b=el("button"),img=el("img");img.src=src;img.alt="Скриншот";
  b.title="Убрать скриншот";b.append(img,el("span","×"));
  b.onclick=()=>{if(busy)return;attachments.splice(attachments.indexOf(src),1);drawShots()};box.append(b);
 }
 box.append(el("small","Отправятся модели с вопросом. Скройте личные данные. В истории фото не сохраняются."));
 resizeDraft();
}
async function addScreens(files){
 if(readingShots||busy)return;
 const owner=thread;readingShots=true;resizeDraft();
 try{
  for(const file of files){
   if(attachments.length>=3)throw Error("До трёх снимков за сообщение");
   if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>15000000)throw Error("Нужен PNG, JPG или WebP до 15 МБ");
   const bitmap=await createImageBitmap(file);
   try{
    if(thread!==owner)break;
    const c=document.createElement("canvas"),scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
    c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
    c.getContext("2d").drawImage(bitmap,0,0,c.width,c.height);
    attachments.push(c.toDataURL("image/jpeg",.9));drawShots();
   }finally{bitmap.close()}
  }
 }catch(err){flash(err.message)}finally{readingShots=false;resizeDraft();draft.focus()}
}
$("#attachShot").onclick=()=>$("#shotFiles").click();
$("#shotFiles").onchange=e=>{addScreens([...e.target.files]);e.target.value=""};
draft.addEventListener("paste",e=>{if(e.clipboardData.files.length){e.preventDefault();addScreens([...e.clipboardData.files])}});
function visionContent(provider,text,photos){
 if(!photos.length)return text;
 if(provider==="claude")return [{type:"text",text},...photos.map(src=>({type:"image",source:{type:"base64",media_type:"image/jpeg",data:src.split(",")[1]}}))];
 return [{type:"input_text",text},...photos.map(image_url=>({type:"input_image",image_url}))];
}
