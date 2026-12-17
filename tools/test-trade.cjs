// Run against the isolated Tauri QA build, never against a user's normal profile.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const br=await chromium.connectOverCDP('http://127.0.0.1:19466');
 const ctx=br.contexts()[0],p=ctx.pages().find(page=>page.url()==='http://tauri.localhost/');
 assert(p);
 assert.equal(await p.evaluate(()=>window.__TAURI__.app.getIdentifier()),'local.poe2helper.qa30');
 const item='Item Class: Boots\nRarity: Rare\nStorm Steps\nIron Greaves\n--------\n+85 to maximum Life';
 const show=text=>p.evaluate(text=>window.__TAURI__.core.invoke('show_trade',{league:'Standard',text}),text);
 await p.evaluate(async()=>{
  const invoke=window.__TAURI__.core.invoke;
  await invoke('trade_hotkey',{enabled:true});
  await invoke('trade_hotkey',{enabled:false});
 });
 console.log('Registered and released global shortcut');
 const overlayPromise=ctx.waitForEvent('page',{timeout:15000});
 await show(item);
 const overlay=await overlayPromise;
 await overlay.waitForFunction(()=>document.querySelector('#name')?.textContent==='Storm Steps',null,{timeout:10000});
 assert.match(await overlay.locator('#scope').innerText(),/Iron Greaves/);
 assert.equal(await overlay.locator('#open').isEnabled(),true);
 await show('non item clipboard');
 await overlay.waitForFunction(()=>document.querySelector('#open').disabled);
 assert.equal(await overlay.locator('#input').inputValue(),'');
 await show('Редкость: Уникальный\nПример\nСапоги\n--------\nУровень предмета: 65');
 await overlay.waitForFunction(()=>document.querySelector('#name').textContent==='Пример');
 const closed=overlay.waitForEvent('close',{timeout:6000});
 // Closing on keydown may destroy the webview before Playwright sends keyup.
 await overlay.keyboard.down('Escape').catch(e=>{if(!overlay.isClosed())throw e});
 await closed;
 console.log('Overlay open, refresh, non-item filtering, RU, Esc passed');
 process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
