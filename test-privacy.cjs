'use strict';
// node test-privacy.cjs — no network or real user data.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(__dirname+'/'+p,'utf8');
const html=read('index.html'),code=html.split('<script>')[1].split('</script>')[0];
assert(!/api\.deepseek|Authorization|apiKey|localStorage/.test(code));
const nodes={},noop=()=>{},ctx=new Proxy({},{get:(o,k)=>o[k]||noop});
function element(){return {value:'',style:{},classList:{toggle:noop,add:noop,remove:noop},getContext:()=>ctx,addEventListener:noop,replaceChildren:noop,append:noop,showModal:noop};}
const $=id=>nodes[id]??=element();
let yes=false;
const sandbox={document:{getElementById:$,createElement:element,querySelectorAll:()=>[]},window:{addEventListener:noop},location:{protocol:'https:'},navigator:{},confirm:()=>yes,URL,Image:class{naturalWidth=10;naturalHeight=10;async decode(){}},fake:new Blob(['test']),console};
vm.createContext(sandbox);
const run=s=>vm.runInContext(s,sandbox);
run(code);
(async()=>{
  $('roleNotes').value='old memo';$('comicName').value='private';$('withNotes').checked=true;
  await run('loadImageFile(fake)');
  assert.equal($('roleNotes').value,'');assert.equal($('comicName').value,'');assert(!$('withNotes').checked);
  run("regions=[{id:'a',original:'first',speaker:'secret',literal:'translated'},{id:'b',original:'second'}];selectedId='a';previewTranslation(1)");
  assert.match($('payloadText').textContent,/first/);
  assert.doesNotMatch($('payloadText').textContent,/second|secret|translated/);
  $('withNotes').checked=true;run('previewTranslation(2)');
  assert.match($('payloadText').textContent,/secret/);assert.match($('payloadText').textContent,/translated/);
  let saved=true;
  sandbox.db={close:noop,transaction(store,mode){
    assert.equal(store,'projects');assert.equal(mode,'readwrite');
    const t={objectStore:()=>({delete(k){assert.equal(k,'last');saved=false;queueMicrotask(()=>t.oncomplete());}})};return t;
  }};
  sandbox.hasRecord=()=>saved;
  run('openDB=async()=>db;dbGet=async()=>hasRecord()');
  await $('removeProject').onclick();assert(saved);
  yes=true;await $('removeProject').onclick();assert(!saved);assert(!run('imageLoaded||busy||regions.length'));
  const ev={},deleted=[],cache=new Map(),href='https://fixture.invalid/app/sw.js',resolve=p=>new URL(p,href).href;
  const storage={addAll:async a=>a.forEach(p=>cache.set(resolve(p),p)),match:async r=>cache.get(r.url)};
  vm.runInNewContext(read('sw.js'),{self:{location:{href},clients:{claim:noop},addEventListener:(k,f)=>ev[k]=f},URL,caches:{open:async()=>storage,keys:async()=>['other','manyi-ai-models-v0.3B.0','manyi-ai-shell-v0.3B.9-r1'],delete:async k=>deleted.push(k)},fetch:async()=>{throw Error('offline')}});
  for(const k of ['install','activate']){let promise;ev[k]({waitUntil:p=>promise=p});await promise;}
  assert.deepEqual(deleted,['manyi-ai-shell-v0.3B.9-r1']);
  function request(path,method='GET'){let result;ev.fetch({request:{url:resolve(path),method},respondWith:p=>result=p});return result;}
  const paths=[...code.matchAll(/new Worker\('([^']+)'/g),...read('manyi-ai-inpaint-worker.js').matchAll(/importScripts\('([^']+)'/g)];
  assert.equal(paths.length,4);
  for(const [,path] of paths)assert.equal(await request(path),path);
  for(const path of ['../other','./index.html?test=1','https://third.invalid/a'])assert.equal(request(path),undefined);
  assert.equal(request('./index.html','POST'),undefined);
  console.log('PASS: offline workers + mask, cache isolation, context reset, preview scope, cancel/delete');
})().catch(e=>{console.error(e);process.exitCode=1});
