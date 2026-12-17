// Isolated Tauri QA only. Read a temporary credential from a non-echoing terminal.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
 const br=await chromium.connectOverCDP("http://127.0.0.1:19466"),page=br.contexts()[0].pages()[0];
 assert.equal(await page.evaluate(()=>window.__TAURI__.app.getIdentifier()),"local.poe2helper.qa30");
 assert(await page.evaluate(()=>B().name==="QA Witch"&&currentRoutes().selected!=null));
 const key=await new Promise(resolve=>{
  let value="";
  process.stdin.setRawMode(true);
  process.stdin.on("data",chunk=>{
   value+=chunk;
   if(/[\n\r]/.test(value)){process.stdin.pause();resolve(value.trim());value=""}
  });
  console.log("QA ready");
 });
 const prompts=[
  "Вызови optimizer_results. Для выбранной комбинации назови количество веток, общие узлы и стоимость в очках без двойного счёта. Назови DPS и энергетический щит до и после по PoB, укажи охват поиска.",
  "Вызови optimizer_results. Какая задана цель и какой порог щита? Сравни выбранный набор с одной из доступных альтернатив по DPS и цене в очках, не складывая урон веток.",
  "Вызови optimizer_results для текущего билда после изменения уровня. Если нет актуального расчёта, объясни, что нужно сделать. Не называй старые цифры."
 ];
 for(let i=0;i<prompts.length;i++){
  const result=await page.evaluate(async({key,prompt,stale})=>{
   const original=runTool,calls=[],b=B(),level=b.level;
   if(b.name!=="QA Witch")throw Error("wrong fixture");
   if(stale)b.level++;
   runTool=async(name,args)=>{calls.push(name);return ["optimizer_results","calc_dps","build_summary","suggest_tree_nodes"].includes(name)?original(name,args):{error:"QA fixture only"}};
   try{
    const reply=await providers.claude([{role:"user",content:prompt+" Без веб-поиска, не более 3 предложений."}],key,"claude-sonnet-5-5",()=>{});
    return {calls,text:reply.text.slice(0,600),usage:reply.usage};
   }catch(e){return {error:String(e.message||e).replaceAll(key,"[redacted]").replace(/sk-ant-\S+/g,"[redacted]")}}
   finally{runTool=original;b.level=level}
  },{key,prompt:prompts[i],stale:i===2});
  console.log(result);if(result.error)process.exit(1);
 }
 process.exit();
})().catch(e=>{console.error(e.name);process.exit(1)});
