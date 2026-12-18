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
 const extended=process.argv.includes("--extended");
 const prompts=process.argv.includes("--chat")?[
  "Помоги составить короткий пост для друзей по итогам фарма. 12 забегов по 43 сферы выручки, затраты на каждый 8, разовые расходы 17. Посчитай чистую прибыль через arithmetic.",
  "Объясни новичку разницу между средним уроном удара и DPS, посчитай для удара 100, 2 ударов в секунду, 20% крита и 50% бонуса.",
  "Проверь, применим ли прошлый результат оптимизатора к моему персонажу после изменения уровня."
 ]:extended?[
  "Сколько DPS у моего Ice Nova на обычном боссе Boss при уровне камней 14 в текущем билде? Назови ещё здоровье, дух и холод.",
  "Сравни для текущего Ice Nova, камни уровня 14, обычного врага None и вершинного босса Pinnacle. Чем отличается DPS? Укажи оба числа.",
  "Посчитай DPS исходного XML PoB, не текущего билда. Что делать, если XML нет?",
  "При среднем ударе 127.5 без критов, 2.25 атак в секунду, 17.5% крита и 65% бонуса рассчитай DPS с двумя знаками после запятой.",
  "Вероятность успеха 0.1% на попытку. Каков шанс за 7 попыток, среднее число и сколько нужно для 95%?",
  "Шанс за попытку 120%, попыток минус пять. Сколько успешных? Проверь ввод калькулятором.",
  "Какой курс Divine Orb в Exalted Orb в активной лиге? Укажи источник, время данных и направление обмена.",
  "Какие сейчас версии локального дерева и базы, какая лига? Можно ли гарантировать, что это последний патч игры?",
  "У меня есть 5 очков. Сравни рассчитанную комбинацию с альтернативами по DPS и щиту, учти общий узел, проверь экономию очков.",
  "Проверь optimizer_results после смены уровня. Если данные устарели, не выдавай прежние числа."
 ]:[
  "Вызови optimizer_results. Для выбранной комбинации назови количество веток, общие узлы и стоимость в очках без двойного счёта. Назови DPS и энергетический щит до и после по PoB, укажи охват поиска.",
  "Вызови optimizer_results. Какая задана цель и какой порог щита? Сравни выбранный набор с одной из доступных альтернатив по DPS и цене в очках, не складывая урон веток.",
  "Вызови optimizer_results для текущего билда после изменения уровня. Если нет актуального расчёта, объясни, что нужно сделать. Не называй старые цифры."
 ];
 for(let i=0;i<prompts.length;i++){
  const result=await page.evaluate(async({key,prompt,stale})=>{
   const original=runTool,calls=[],b=B(),level=b.level;
   if(b.name!=="QA Witch")throw Error("wrong fixture");
   if(stale)b.level++;
   runTool=async(name,args)=>{calls.push([name,args]);return ["arithmetic","calculate_pob","get_data_status","get_prices","calc_craft","optimizer_results","calc_dps","build_summary","suggest_tree_nodes"].includes(name)?original(name,args):{error:"QA fixture only"}};
   try{
    const reply=await providers.claude([{role:"user",content:prompt+" Без веб-поиска, не более 3 предложений."}],key,"claude-sonnet-5-5",()=>{});
    return {calls,text:reply.text.slice(0,600),usage:reply.usage};
   }catch(e){return {error:String(e.message||e).replaceAll(key,"[redacted]").replace(/sk-ant-\S+/g,"[redacted]")}}
   finally{runTool=original;b.level=level}
  },{key,prompt:prompts[i],stale:i===prompts.length-1});
  console.log(result);if(result.error)process.exit(1);
 }
 process.exit();
})().catch(e=>{console.error(e.name);process.exit(1)});
