import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const nodes = new Map();
const $ = key => {
  if (!nodes.has(key)) nodes.set(key, {replaceChildren(){},append(){}});
  return nodes.get(key);
};
const ctx = vm.createContext({
  $, Blob, clearTimeout, setTimeout, window:{addEventListener(){}},
  sessionStorage:{getItem(){}}, document:{createElement:()=>({})},
  modal:{hidden:true}, validData:()=>true, toast(){}, render(){}, sync:null,
  state:{name:'Local'}
});
const source = fs.readFileSync(new URL('../cloud.js',import.meta.url),'utf8');
vm.runInContext(source.replace('globalThis.paintCloud = paint;',
  'globalThis.testSession = sdk => {store=sdk; return workspace({}, "test", 1)};'),ctx);
let listener;
let data = {revision:1,payload:'{}'};
const session = ctx.sync = ctx.testSession({
  onSnapshot(ref,cb){listener=cb;return ()=>{}},
  runTransaction(db,fn){return fn({get:async()=>({data:()=>data}),set(ref,item){data=item}})}
});
session.listen();
session.save();
await session.flush();
assert.equal(data.revision,2);
assert.equal(JSON.parse(data.payload).name,'Local');
function receive(revision,name) {
  data={revision,payload:JSON.stringify({name})};
  listener({exists:()=>true,metadata:{},data:()=>data});
}
receive(3,'Remote');
assert.equal(ctx.state.name,'Remote');
ctx.state.name='Draft';
session.save();
receive(4,'Other device');
await session.flush();
assert.equal(session.conflict,true);
assert.equal(ctx.state.name,'Draft');
assert.equal(data.revision,4);
session.stop();
console.log('PASS: cloud save, incoming update, concurrent edit protection');
