'use strict';
// Offline regression tests. Only synthetic model bytes, no external requests.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {webcrypto,createHash}=require('node:crypto');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
const app=read('index.html').split('<script>')[1].split('</script>')[0];
const worker=read('manyi-ai-vision-worker.js');

async function checkLoader(){
  const nodes=[],window={},noop=()=>{};
  let timeout;
  const context=vm.createContext({
    window,crypto:{getRandomValues:b=>webcrypto.getRandomValues(b)},
    document:{createElement:()=>({integrity:'',remove(){this.removed=true}}),head:{append:tag=>nodes.push(tag)}},
    setTimeout:(fn,ms)=>{assert.equal(ms,30000);timeout=fn;},clearTimeout:noop
  });
  const run=s=>vm.runInContext(s,context);
  run("let tesseractPromise=null;"+app.match(/const TESSERACT_JS = [^;]+;/)[0]+
    app.slice(app.indexOf('const TESSERACT_SRI'),app.indexOf('async function getOCRWorker')));
  const load=()=>run('loadTesseract()');
  const a=load();
  assert.equal(a,load());
  assert.equal(nodes.length,1);
  assert.match(nodes[0].integrity,/^sha384-[a-zA-Z0-9+/]{64}$/);
  assert.equal(nodes[0].crossOrigin,'anonymous');
  nodes[0].onerror();
  await assert.rejects(a,/校验失败/);
  assert(nodes[0].removed);
  const b=load();
  timeout();
  await assert.rejects(b,/超时/);
  assert(nodes[1].removed);
  const c=load();
  nodes[2].onload();
  await assert.rejects(c,/内容不完整/);
  const d=load();
  window.Tesseract={createWorker:noop};
  nodes[3].onload();
  assert.equal(await d,window.Tesseract);
  assert.equal(await load(),window.Tesseract);
  assert.equal(nodes.length,4);
  const ids=new Set(Array.from({length:32},()=>run('requestId()')));
  assert.equal(ids.size,32);
  for(const id of ids)assert.match(id,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
}

async function checkModel(){
  const valid='test-model',bad='bad-model';
  const hash=createHash('sha256').update(valid).digest('hex');
  const body=worker.replace(/const BUBBLE_SHA256 = '[a-f0-9]{64}'/,"const BUBBLE_SHA256 = '"+hash+"'");
  assert.notEqual(worker,body);
  let stored,online,calls=0;
  const cache={
    match:async()=>stored&&new Response(stored),
    delete:async()=>{stored=null;},
    put:async(_,response)=>{stored=await response.text();}
  };
  const ctx=vm.createContext({self:{crypto:webcrypto,postMessage(){}},crypto:webcrypto,caches:{open:async()=>cache},
    fetch:async(_,opts)=>{calls++;assert.equal(opts.cache,'no-store');if(!online)throw Error('offline');return new Response(online);}});
  vm.runInContext(body,ctx);
  const load=()=>vm.runInContext("loadBytes(BUBBLE_MODEL_URL, 'test')",ctx);
  stored=valid;
  assert.equal(Buffer.from(await load()).toString(),valid);
  assert.equal(calls,0);
  stored=bad;
  await assert.rejects(load(),/offline/);
  assert.equal(stored,null);
  online=bad;
  await assert.rejects(load(),/完整性/);
  assert.equal(stored,null);
  stored=bad;online=valid;
  assert.equal(Buffer.from(await load()).toString(),valid);
  assert.equal(stored,valid);
  assert.equal(calls,3);
}
(async()=>{
  await checkLoader();await checkModel();
  console.log('PASS: SRI loader, deduplication, error/timeout retries, UUID fallback, verified model cache');
})().catch(e=>{console.error(e);process.exitCode=1;});
