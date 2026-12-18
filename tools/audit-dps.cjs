const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const cwd=path.resolve(process.argv[2]),xml=fs.readFileSync(process.argv[3],"utf8");
const trials={original:xml,emptyTree:xml.replace(/ nodes="[^"]*"/g,' nodes=""'),noGear:xml.replace(/<Items .*?<\/Items>/s,'<Items/>'),noSupports:xml.replace(/(<Gem [^>]+\/>)(?:<Gem [^>]+\/>)+/,'$1'),level20:xml.replaceAll('level="14"','level="20"'),normal:xml.replace('string="Boss"','string="None"')};
for(const m of xml.matchAll(/<Gem nameSpec="([^"]+)"[^>]*\/>/g))if(!['Ice Nova','Frostbolt'].includes(m[1]))trials['without '+m[1]]=xml.replace(m[0],'');
for(const [name,input] of Object.entries(trials)){
const r=JSON.parse(cp.execFileSync(path.join(cwd,"calc.exe"),[],{cwd,input,encoding:'utf8',timeout:60000}));
console.log(name,r.skill,r.CombinedDPS,r.AverageDamage,r.Speed,r.CritChance,r.Life,r.items,r.unparsed,r.FullDPS);
}
