async function readKey(){
 return new Promise(resolve=>{
  let value="";process.stdin.setRawMode(true);
  process.stdin.on("data",chunk=>{value+=chunk;if(/[\r\n]/.test(value)){process.stdin.setRawMode(false);process.stdin.pause();resolve(value.trim());value=""}});
  console.log("QA ready");
 });
}
async function models(key){
 const r=await fetch("https://api.anthropic.com/v1/models?limit=100",{headers:{"x-api-key":key,"anthropic-version":"2023-06-01"}});
 if(!r.ok)throw Error("HTTP "+r.status);
 return (await r.json()).data.filter(x=>/haiku/i.test(x.id)).map(x=>x.id);
}
module.exports={readKey,models};
if(require.main===module)readKey().then(models).then(m=>{console.log(m);process.exit()}).catch(e=>{console.log(e.message);process.exit(1)});
