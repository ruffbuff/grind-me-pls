const port=9444;
const app=process.env.APP_EXE;
const env={...process.env,WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:`--remote-debugging-port=${port}`};
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const proc=spawn(app,[],{env,stdio:'ignore'});
let targets=null;
for(let i=0;i<90;i++){try{targets=await (await fetch(`http://127.0.0.1:${port}/json`)).json();if(targets.some(t=>t.type==='page'&&t.url.includes('tauri')||t.url.includes('localhost')||t.url.includes('index'))||targets.some(t=>t.type==='page'))break}catch{}await new Promise(r=>setTimeout(r,1000))}
const page=targets.find(t=>t.type==='page');
const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const pend=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
await send('Runtime.enable');
const expr=process.env.TEST_JS;
let res=null;for(let i=0;i<60;i++){res=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});if(res.result?.result?.value&&!String(res.result.result.value).startsWith('wait'))break;await new Promise(r=>setTimeout(r,1000))}
console.log('RESULT:', JSON.stringify(res.result?.result?.value ?? res.result?.exceptionDetails?.text ?? null));
const shot=await send('Page.captureScreenshot',{format:'png'});
writeFileSync(process.env.TEST_OUT,Buffer.from(shot.result.data,'base64'));
console.log('shot bytes',Buffer.from(shot.result.data,'base64').length);
ws.close();proc.kill();