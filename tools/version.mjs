import fs from 'node:fs';

const read=f=>fs.readFileSync(f,'utf8');
const pkg=JSON.parse(read('package.json'));
const v=pkg.version;
if(!/^\d+\.\d+\.\d+$/.test(v))throw Error('Expected major.minor.patch');
const update=process.env.npm_lifecycle_event==='version';
for(const [file,pattern] of [['src-tauri/Cargo.toml',/^version = "[^"]+"/m],['src-tauri/tauri.conf.json',/"version": "[^"]+"/]]){
 const s=read(file),next=s.replace(pattern,m=>m.replace(/"[^"]+"$/,JSON.stringify(v)));
 if(!pattern.test(s)||(!update&&s!==next))throw Error('Version mismatch '+file);
 if(update)fs.writeFileSync(file,next);
}
if(update){
 const file='src-tauri/Cargo.lock';
 const old=read(file);
 const next=old.replace(/(name = "poe2-helper"\r?\nversion = )"[^"]+"/,(_,prefix)=>prefix+JSON.stringify(v));
 if(next!==old)fs.writeFileSync(file,next);
}
const lock=JSON.parse(read('package-lock.json'));
if(lock.version!==v||lock.packages[''].version!==v||!read('src-tauri/Cargo.lock').replaceAll('\r','').includes('name = "poe2-helper"\nversion = "'+v+'"'))throw Error('Lockfile version mismatch');
console.log('PoE2 Helper '+v);
