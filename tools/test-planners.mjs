import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=f=>fs.readFileSync(f,'utf8');
const env={URL,CLS_JSON:JSON.parse(read('frontend/tree-assets/classes.json')),TREE:JSON.parse(read('frontend/tree-assets/data.json')),GEMDATA:JSON.parse(read('frontend/gem-assets/gems.json')),GEMSEG2NAME:{},segOf:s=>s.split('/').pop(),ALL_SLOTS:['Weapon 1','Weapon 2','Offhand 1','Offhand 2','Helmet','Gloves','Body Armour','Ring 1','Ring 2','Boots','Belt','Amulet'],blank:(name,group)=>({name,group,tree:{},items:{}})};
vm.runInNewContext(read('frontend/js/planners.js').replace('initPlannerLinks();','globalThis.links=GUIDE_LINKS;'),env);
for(const [i,[name,url]] of env.links.entries()){
 const l=env.plannerLink(url);assert.equal(l.url,url);
 if(i<5){assert.equal(l.type,'guide');continue}
 const html=process.argv[2]?read(process.argv[2]+i):await (await fetch(url,{headers:{'user-agent':'PoE2Helper/'+JSON.parse(read('package.json')).version+' (personal desktop app)'}})).text();
 const d=env.decodePlanner(html);
 assert.equal(d.profiles.length,[4,3,1][i-5]);
 for(const [j,p] of d.profiles.entries())for(const k of p.skills.steps.keys()){
  const b=env.maxrollBuild(d,j,k,url,'foreign',{});
  console.log(name,p.name,k,b.tree.asc,b.tree.nodes.length,b.pobSkipped,Object.keys(b.items).length,b.gems.split('\n').length);
  assert.ok(b.tree.nodes.length>20&&Object.keys(b.items).length>5&&b.gems);
 }
}
assert.equal(env.plannerLink('https://maxroll.gg.example.org/poe2/planner/abc'),null);
assert.throws(()=>env.decodePlanner('<html>error</html>'));
assert.deepEqual([...env.plannerTree([1,2,{remove:[1],add:[3]}],{1:{},2:{},3:{}}).nodes],['2','3']);
