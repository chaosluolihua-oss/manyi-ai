// Synthetic inputs only. No external requests or credentials.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const html=read('index.html'),app=html.split('<script>')[1].split('</script>')[0];
const hash=require('node:crypto').createHash('sha384').update(app).digest('base64');
assert(html.includes("script-src-elem 'sha384-"+hash+"'"));
const setup=read('test-privacy.cjs').split('const nodes=')[1].split('vm.createContext')[0];
const {sandbox,$}=Function('Blob','const nodes='+setup+';return {sandbox,$}')(Blob);
let calls=0,network=0,results=[],reads=[],items=[];
Object.assign(sandbox,{File,confirm:()=>false,fetch(){network++;throw Error()},capture:f=>results.push(f)});
sandbox.navigator.clipboard={read:async()=>{calls++;return items}};
vm.createContext(sandbox);
const run=s=>vm.runInContext(s,sandbox);
run(app);
assert.equal(calls,0);
run('loadImageFile=capture;imageLoaded=true');
const click=()=>$('pasteImageBtn').onclick();
const entry=(types,size=4)=>({types,getType:async type=>{
  reads.push(type);
  return size>1000?{size,type}:new Blob(['fake'],{type});
}});
(async()=>{
  await click();assert.equal(calls,0);
  sandbox.confirm=()=>true;
  items=[entry(['text/plain'])];await click();
  items=[entry(['image/png'],30000000)];await click();
  assert.equal(results.length,0);
  for(const type of ['image/png','image/jpeg','image/webp']){
    items=[entry(['text/plain',type]),entry(['image/png'])];
    await Promise.all([click(),click()]);
    assert.equal(results.at(-1).type,type);
  }
  assert.equal(results.length,3);
  assert.deepEqual(reads,['image/png','image/png','image/jpeg','image/webp']);
  sandbox.navigator.clipboard.read=async()=>{throw Error()};
  await click();assert.equal(run('busy'),false);
  delete sandbox.navigator.clipboard;await click();
  assert.equal(results.length,3);
  assert.equal(network,0);
  console.log('PASS: deliberate read, cancel, formats, size, first image, double click, denial, fallback, no text or fetch');
})().catch(e=>{console.error(e);process.exitCode=1});
