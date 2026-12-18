// ---------- Импорт PoB (Path of Building PoE2): код или ссылка ----------
// Format reference: PathOfBuilding-PoE2 src/Classes/PassiveSpec.lua (Spec, WeaponSetN, Overrides),
// ItemsTab (Items/ItemSet/Slot), SkillsTab (Skills/SkillSet/Skill/Gem), BuildSiteTools.lua (share sites).
function openImport(group){impGroup=group;resetPlanner();$("#localFiles").hidden=true;$("#guideText").value="";$("#impTitle").textContent=group==="own"?"Свой билд":"Чужой билд";
 $("#pobCode").value="";$("#impStatus").textContent="";$("#impDlg").showModal()}
$("#impClose").onclick=()=>$("#impDlg").close();

// PoB slot name -> app slot. PoB calls the off hand "Weapon 2" and the second set "Weapon 1 Swap" / "Weapon 2 Swap".
const POB_SLOT_MAP=Object.fromEntries([...POB_SLOTS.map(([app,pob])=>[pob,app]),
 ["Flask 1","Flask 1"],["Flask 2","Flask 2"],["Charm 1","Charm 1"],["Charm 2","Charm 2"],["Charm 3","Charm 3"]]);
const POB_LINK_RE=/^(https?:\/\/)?(www\.)?(pobb\.in|maxroll\.gg|poe2?\.ninja|pob\.codes|poe2db\.tw|pastebin\.com|rentry\.co)\//i;

// Raw text from the dialog: a share link is fetched through Rust (the sites send no CORS headers), a code is used as is
async function pobCodeFrom(raw){const t=String(raw||"").trim();
 if(!POB_LINK_RE.test(t))return t;
 if(!TAURI)throw new Error("ссылки открываются только в десктопном приложении. Вставьте сам код PoB");
 return await invoke("fetch_pob",{link:t})}

async function pobXml(code){if(String(code).trimStart().startsWith("<"))return parsePobDocument(code);let c=String(code).replace(/\s+/g,"").replace(/-/g,"+").replace(/_/g,"/");c+="=".repeat((4-c.length%4)%4);
 let bytes;try{bytes=Uint8Array.from(atob(c),ch=>ch.charCodeAt(0))}catch(e){throw new Error("это не код PoB (не base64)")}
 let xml;try{xml=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).text()}catch(e){throw new Error("код повреждён или обрезан")}
 return parsePobDocument(xml)}
function parsePobDocument(xml){
 if(/<!DOCTYPE/i.test(xml)||xml.length>16000000)throw Error("Неподдерживаемый XML");
 const d=new DOMParser().parseFromString(xml,"text/xml");if(d.querySelector("parsererror")||!["PathOfBuilding2","PathOfBuilding"].includes(d.documentElement.nodeName)||!d.querySelector("Build"))throw new Error("внутри кода нет билда PoB");
 return d}

const pobIds=s=>String(s||"").split(",").map(x=>x.trim()).filter(x=>/^\d+$/.test(x));
// PoB colour codes in notes: ^1..^9 and ^xRRGGBB
const pobPlain=s=>String(s||"").replace(/\^x[0-9a-fA-F]{6}|\^\d/g,"");

// One <Spec>: class, ascendancy, nodes, weapon sets, attribute and variant picks
function pobSpec(spec,h){const out={nodes:[],ws:{},attr:{},variants:{},cls:null,asc:"",skipped:0,title:spec.getAttribute("title")||"",version:spec.getAttribute("treeVersion")||""};
 if(!TREE)return out;
 const ascInternal=spec.getAttribute("ascendancyInternalId");let cls=null,asc=null;
 if(ascInternal){const a=ascByInternal(ascInternal);if(a){cls=TREE.classes.find(c=>c.id===a.classId)||null;asc=cls&&cls.ascs.find(x=>x.id===a.id)||null}}
 if(!cls){const an=h.getAttribute("ascendClassName");for(const c of TREE.classes){const a=c.ascs.find(x=>x.name===an);if(a){cls=c;asc=a;break}}}
 if(!cls){const cn=h.getAttribute("className");
  cls=TREE.classes.find(c=>c.name===cn)||null}
 if(cls){out.cls=cls.id;if(asc)out.asc=asc.id}
 const ids=pobIds(spec.getAttribute("nodes"));
 out.nodes=[...new Set(ids.filter(id=>TREE.nodes[id]))];out.skipped=ids.length-out.nodes.length;
 const have=new Set(out.nodes);
 for(const n of [1,2,3])for(const ws of spec.querySelectorAll(`:scope > WeaponSet${n}`))for(const id of pobIds(ws.getAttribute("nodes")))if(have.has(id))out.ws[id]=n;
 for(const ov of spec.querySelectorAll(":scope > Overrides > AttributeOverride"))
  for(const [attr,key] of [["strNodes","str"],["dexNodes","dex"],["intNodes","int"]])for(const id of pobIds(ov.getAttribute(attr)))if(have.has(id))out.attr[id]=key;
 for(const v of spec.querySelectorAll(":scope > Overrides > VariantOverride")){const id=v.getAttribute("nodeId"),e=Number(v.getAttribute("effectId"));if(have.has(id)&&e)out.variants[id]=e}
 return out}

// Socket groups of the active skill set: one line per group, the active gem first, then its supports.
// Disabled groups and gems are left out, as PoB leaves them out of the calculations.
function pobGems(d){const sk=d.querySelector("Skills");const active=sk&&sk.getAttribute("activeSkillSet");
 const set=(active&&[...d.querySelectorAll("Skills > SkillSet")].find(x=>x.getAttribute("id")===active))||d.querySelector("Skills > SkillSet")||sk||d;
 const groups=[...set.querySelectorAll("Skill")].filter(s=>s.getAttribute("enabled")!=="false");
 return groups.map(s=>{const gems=[...s.querySelectorAll("Gem")].filter(g=>g.getAttribute("enabled")!=="false"&&g.getAttribute("nameSpec"));
   const isSup=g=>/SupportGem|Support$/i.test(g.getAttribute("gemId")||"")||/^Support/i.test(g.getAttribute("skillId")||"");
   gems.sort((a,b)=>isSup(a)-isSup(b));
   return gems.map(g=>g.getAttribute("nameSpec").trim())}).filter(l=>l.length).map(l=>[...new Set(l)].join(" + ")).join("\n")}

// PoB item text -> text in the game's Ctrl+C layout, so the existing parser and the game tooltip read it
const POB_META=/^(Unique ID|Item Level|LevelReq|Implicits|Quality|Sockets|Rune|Prefix|Suffix|Selected Variant|Has Alt Variant|Has Variants|Variant|League|Source|Armour|Evasion|Energy Shield|Ward|Spirit|Catalyst|CatalystQuality|Radius|Limited to|Requires|Crafted|Talisman Tier|BasePercentile|ArmourBasePercentile|EvasionBasePercentile|EnergyShieldBasePercentile|WardBasePercentile|Quality \([^)]*\)|Item Class|Corrupted|Mirrored|Unidentified|Split|Desecrated|Sanctified|Fractured Item|Synthesised Item)\b.*$/i;
function pobItem(raw){const lines=String(raw||"").split("\n").map(s=>s.trim()).filter(Boolean);
 const r=lines.findIndex(l=>/^Rarity:/i.test(l));if(r<0)return null;
 const rarity=lines[r].replace(/^Rarity:\s*/i,"");const rar=rarity.toLowerCase();
 const name=lines[r+1]||"Предмет";const twoNames=rar==="rare"||rar==="unique";const base=twoNames?(lines[r+2]||name):name;
 let ilvl=0,implicits=0,variant=null,corrupted=false;const body=[];
 for(const l of lines.slice(r+(twoNames?3:2))){
  let m;if((m=l.match(/^Item Level:\s*(\d+)/i))){ilvl=+m[1];continue}
  if((m=l.match(/^Implicits:\s*(\d+)/i))){implicits=+m[1];continue}
  if((m=l.match(/^Selected Variant:\s*(\d+)/i))){variant=m[1];continue}
  if(/^Corrupted$/i.test(l)){corrupted=true;continue}
  if(POB_META.test(l))continue;body.push(l)}
 // {variant:1,2}: the line exists only in those unique variants; {crafted}, {range:0.5} and others are PoB tags
 const keep=[];for(const l of body){const tags=[...l.matchAll(/\{([^}]*)\}/g)].map(x=>x[1]);
  const vt=tags.find(t=>/^variant:/i.test(t));if(vt&&variant&&!vt.slice(8).split(",").map(s=>s.trim()).includes(variant))continue;
  const kind=tags.find(t=>/^(crafted|fractured|desecrated|enchant|rune)$/i.test(t));
  const text=l.replace(/\{[^}]*\}/g,"").trim();if(!text)continue;keep.push({text,kind:kind?kind.toLowerCase():""})}
 const imp=keep.slice(0,implicits),exp=keep.slice(implicits);
 const out=[`Rarity: ${rarity.charAt(0)+rarity.slice(1).toLowerCase()}`,name];if(twoNames&&base!==name)out.push(base);
 const blocks=[out.join("\n")];if(ilvl)blocks.push("Item Level: "+ilvl);
 const ench=exp.filter(x=>x.kind==="enchant"||x.kind==="rune");
 if(ench.length)blocks.push(ench.map(x=>x.text+" ("+x.kind+")").join("\n"));
 if(imp.length)blocks.push(imp.map(x=>x.text+" (implicit)").join("\n"));
 const ex=exp.filter(x=>x.kind!=="enchant"&&x.kind!=="rune");
 if(ex.length)blocks.push(ex.map(x=>x.text+(x.kind==="crafted"||x.kind==="fractured"||x.kind==="desecrated"?` (${x.kind})`:"")).join("\n"));
 if(corrupted)blocks.push("Corrupted");
 return{name,base,rarity:rar,ilvl,text:blocks.join("\n--------\n")}}

function pobItems(d,report={}){const items={};const act=d.querySelector("Items")?.getAttribute("activeItemSet");
 const set=[...d.querySelectorAll("Items > ItemSet")].find(x=>x.getAttribute("id")===act)||d.querySelector("Items > ItemSet");
 const byId=new Map([...d.querySelectorAll("Items > Item")].map(x=>[x.getAttribute("id"),x]));
 // Older codes keep the slots straight under <Items>
 const slots=set?.children.length&&set.querySelector("Slot")?[...set.children].filter(x=>x.localName==="Slot"):d.querySelectorAll("Items > Slot");
 const source=set?.hasAttribute("weaponSet")||set?.hasAttribute("useSecondWeaponSet")?set:d.querySelector("Items");
 report.weapon=source?.getAttribute("weaponSet")==="2"||source?.getAttribute("useSecondWeaponSet")==="true"?2:1;
 report.stored=byId.size;report.unread=[];report.assigned=0;
 report.setId=set?.getAttribute("id");
 report.sets=[...d.querySelectorAll("Items > ItemSet")].map(x=>({id:x.getAttribute("id"),title:x.getAttribute("title"),count:[...x.querySelectorAll("Slot")].filter(s=>+s.getAttribute("itemId")>0).length}));
 report.otherSets=[...d.querySelectorAll("Items > ItemSet")].filter(x=>x!==set&&[...x.querySelectorAll("Slot")].some(s=>+s.getAttribute("itemId")>0)).length;
 for(const sl of slots){const app=POB_SLOT_MAP[sl.getAttribute("name")];const id=sl.getAttribute("itemId");if(!id||id==="0")continue;report.assigned++;if(!app){report.unread.push(sl.getAttribute("name"));continue}
  const node=byId.get(id);if(!node){report.unread.push(app);continue}
  // Item text: the element's own text without the <ModRange> children
  const raw=[...node.childNodes].filter(n=>n.nodeType===3||n.nodeType===4).map(n=>n.textContent).join("\n");
  const it=pobItem(raw);if(!it)report.unread.push(app);if(it)items[app]={name:it.name,text:it.text,ilvl:it.ilvl,rarity:it.rarity}}
 return items}

async function importPoB(raw,group){const d=await pobXml(await pobCodeFrom(raw));const h=d.querySelector("Build");
 const cn=h.getAttribute("className")||"",an=h.getAttribute("ascendClassName")||"",lvl=+h.getAttribute("level")||0;
 const b=blank([an&&an!=="None"?an:cn,lvl?"ур. "+lvl:""].filter(Boolean).join(", ")||"Импорт PoB",group);b.source="pob";b.pobXml=new XMLSerializer().serializeToString(d);
 if(lvl)b.level=lvl;
 b.gems=pobGems(d);b.importReport={};b.items=pobItems(d,b.importReport);b.wset=b.importReport.weapon;
 const notes=d.querySelector("Notes");if(notes&&notes.textContent.trim())b.notes=pobPlain(notes.textContent).trim();
 const tree=d.querySelector("Tree"),specs=[...d.querySelectorAll("Tree > Spec")];
 const activeIdx=Math.max(0,Math.min(specs.length-1,(+(tree&&tree.getAttribute("activeSpec"))||1)-1));
 let skipped=0;
 if(specs.length&&TREE){const parsed=specs.map(sp=>pobSpec(sp,h));const a=parsed[activeIdx];
  Object.assign(b.tree,{cls:a.cls,asc:a.asc,nodes:a.nodes,ws:a.ws,attr:a.attr,variants:a.variants});skipped=a.skipped;
  // Several tree specs (leveling steps in most guides): each becomes a stage, viewable in the tree tab
  if(parsed.length>1)b.variants=parsed.map((p,i)=>({name:p.title||`Дерево ${i+1}`,gems:b.gems,slotHints:{},nodes:p.nodes,cls:p.cls,asc:p.asc,ws:p.ws,attr:p.attr,variants:p.variants}));
  b.pobTree=a.version}
 b.pobSkipped=skipped;
 return b}

$("#impGo").onclick=async()=>{const st=$("#impStatus"),go=$("#impGo");st.textContent="Импортирую…";go.disabled=true;$("#pobCode").disabled=$("#impClose").disabled=true;$("#impDlg").oncancel=e=>e.preventDefault();
 try{const b=await importLinkOrCode($("#pobCode").value,impGroup);if(!b)return;$("#impDlg").close();addBuild(b);
  const n=Object.keys(b.items).length,g=(b.gems||"").split("\n").filter(Boolean).length;
  if(b.source==="guide")return flash("Ссылка на гайд сохранена");flash(`Импорт ${b.source==="maxroll"?"Maxroll":"PoB"}: пассивов ${b.tree.nodes.length}${b.pobSkipped?` (не найдено в дереве ${b.pobSkipped}${b.pobTree?", дерево PoB "+b.pobTree:""})`:""}, предметов ${n}, сетапов ${g}`)}
 catch(e){st.textContent="Не получилось: "+(e&&e.message||e)}
 finally{$("#impDlg").oncancel=null;$("#pobCode").disabled=$("#impClose").disabled=false;go.disabled=false}};
