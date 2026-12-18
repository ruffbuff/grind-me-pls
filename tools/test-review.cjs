const {chromium}=require("playwright-core"),fs=require("fs"),assert=require("node:assert/strict");
(async()=>{
 const br=await chromium.connectOverCDP("http://127.0.0.1:19466"),p=br.contexts()[0].pages()[0];
 assert.equal(await p.evaluate(()=>window.__TAURI__.app.getIdentifier()),"local.poe2helper.qa30");
 const result=await p.evaluate(async b=>{
  await Promise.all([loadItemData(),loadGemData()]);
  addBuild({...b,id:uid()});const old=JSON.stringify(B());
  calculationTrace=[];
  const checkLink=await runTool("review_supports",{mode:"boss",gem_level:14});
  if(!checkLink.changed||!calculationTrace.draft||JSON.stringify(B())!==old||JSON.stringify(calculationTrace.draft.b.items)!==JSON.stringify(b.items))throw Error("copy mismatch "+checkLink.error);
  calculationTrace=null;
  const {winner,r,review}=await reviewDraft(b,{weapon:"Wand",gem_level:14,mode:"boss",gear_budget:"flexible"});
  const weaker={r:{...r,CombinedDPS:r.CombinedDPS*2,Life:r.Life-1}};
  if(chooseDraft([{r},weaker]).r!==r||!weaker.error)throw Error("defence guard");
  winner.name="Ice Nova Lich · PoB 0.13";
  winner.notes=["Контрольный вариант по исходному QA-билду. Уровень камней 14, качество 0%, Boss. Без подтверждения цен или доступности.",winner.gems,...review.tradeoffs].join("\n");
  return {review,dps:r.CombinedDPS,links:winner.gems,winner,xml:withTarget(pobInput(winner,1,14).xml,"Boss")};
 },JSON.parse(fs.readFileSync(process.argv[2],"utf8")));
 console.table(result.review.compared);console.log(result.review.tradeoffs);
 assert.equal(result.review.compared[0].dps,436.5675);
 assert(result.dps>436.5675);
 assert(result.review.mana_model.regen_only_dps<result.dps);
 if(process.argv[3]){
  fs.writeFileSync(process.argv[3]+".json",JSON.stringify(result.winner,null,2));
  fs.writeFileSync(process.argv[3]+".xml",result.xml);
  fs.writeFileSync(process.argv[3]+"-comparison.json",JSON.stringify(result.review,null,2));
 }
 process.exit();
})().catch(e=>{console.error(e);process.exit(1)});
