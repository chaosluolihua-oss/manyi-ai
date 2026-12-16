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
  yes=true;await run('loadImageFile(fake)');
  // Empty OCR results must leave original text, edits and the undo stack intact.
  const keep=run("newRegion({x:1,y:2,w:8,h:8},'original')");
  keep.literal='draft';keep.translation='edited';
  sandbox.keep=keep;
  const reply={text:' ',blocks:[]};
  sandbox.mockWorker={setParameters:async()=>{},recognize:async()=>({data:reply})};
  run("regions=[keep];selectedId=keep.id;manualBoxHistory=[{id:keep.id}];"+
      "getOCRWorker=async()=>mockWorker;prepareOCRCanvas=source=>({canvas:source,scale:1})");
  for(const scope of ['page','selected']){
    await run("runOCR('"+scope+"')");
    assert(run('regions[0]===keep && selectedId===keep.id && manualBoxHistory.length===1 && !busy'));
    assert.deepEqual([keep.original,keep.literal,keep.translation],['original','draft','edited']);
    assert.match($('status').textContent,/保留/);
  }
  reply.text='new text';
  await run("runOCR('selected')");
  assert.deepEqual([keep.original,keep.literal,keep.translation],['new text','','']);
  const ev={},deleted=[],cache=new Map(),href='https://fixture.invalid/app/sw.js',resolve=p=>new URL(p,href).href;
  const storage={addAll:async a=>a.forEach(p=>cache.set(resolve(p),p)),match:async r=>cache.get(r.url)};
  const scope=resolve('./'), family='manyi-ai/shell/'+encodeURIComponent(scope)+'/';
  const names=['other','manyi-ai-models-v0.3B.0','manyi-ai-shell-v0.3B.9-r1',
    'manyi-ai/shell/'+encodeURIComponent(resolve('../another/'))+'/old',family+'previous',family+'0.3B.10-rc6'];
  vm.runInNewContext(read('sw.js'),{
    self:{location:{href},registration:{scope},clients:{claim:noop},addEventListener:(k,f)=>ev[k]=f},URL,
    caches:{open:async name=>{assert.equal(name,family+'0.3B.10-rc6');return storage;},
      keys:async()=>names,delete:async k=>deleted.push(k)},
    fetch:async()=>{throw Error('offline')}
  });
  for(const k of ['install','activate']){let promise;ev[k]({waitUntil:p=>promise=p});await promise;}
  assert.deepEqual(deleted,[family+'previous']);
  function request(path,method='GET'){let result;ev.fetch({request:{url:resolve(path),method},respondWith:p=>result=p});return result;}
  const paths=[...code.matchAll(/new Worker\('([^']+)'/g),...read('manyi-ai-inpaint-worker.js').matchAll(/importScripts\('([^']+)'/g)];
  assert.equal(paths.length,4);
  for(const [,path] of paths)assert.equal(await request(path),path);
  for(const path of ['../other','./index.html?test=1','https://third.invalid/a'])assert.equal(request(path),undefined);
  assert.equal(request('./index.html','POST'),undefined);
  console.log('PASS: offline workers + mask, cache isolation, context reset, preview scope, cancel/delete, empty OCR');
})().catch(e=>{console.error(e);process.exitCode=1});
