// Synthetic inputs only. No external requests or credentials.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const html=read('index.html'),app=html.split('<script>')[1].split('</script>')[0];
const hash=require('node:crypto').createHash('sha384').update(app).digest('base64');
assert(html.includes("script-src-elem 'sha384-"+hash+"'"));
const setup=read('test-privacy.cjs').split('const nodes=')[1].split('vm.createContext')[0];
const {sandbox,$}=Function('Blob','const nodes='+setup+';return {sandbox,$}')(Blob);
let requests=0,copied='',approve=true;
sandbox.fetch=()=>{requests++;throw Error()};
sandbox.confirm=()=>approve;
sandbox.navigator.clipboard={writeText:t=>{copied=t}};
vm.createContext(sandbox);
const run=s=>vm.runInContext(s,sandbox);
run(app);
run("deviceStore=async()=>null;regions=['R1','R2'].map(id=>({id,original:'本',literal:'old',translation:'prior'}));selectedId='R1';renderRegionList=()=>{}");
$('scopeRows').value='all';
$('roleNotes').value='private note';
const paste=items=>{
  $('pasteReply').value=JSON.stringify({items});
  $('applyReply').onclick();
};
const a={id:'R1',literal:'书'},b={id:'R2',literal:'书本'};
(async()=>{
  run('previewTranslation(1)');
  await run('sendTranslation()');
  assert($('importHint').textContent.includes('没有可用绑定'));
  await $('copyTask').onclick();
  assert(copied.includes('R2')&&!copied.includes('private note'));
  for(const items of [[a],[a,a],[a,{...b,literal:' '}],[a,{...b,literal:'sk-'+'x'.repeat(22)}]]){
    paste(items);assert.equal(run('regions[0].literal'),'old');
    assert.equal($('pasteReply').value,'');
  }
  approve=false;paste([b,a]);assert.equal(run('regions[0].translation'),'prior');
  approve=true;await run('sendTranslation()');assert($('importHint').textContent.includes('粘贴内容'));
  $('applyReply').onclick();assert.equal(run('regions[0].literal'),'书');
  assert.equal(run('regions[0].translation'),'');
  run('previewTranslation(2);regions[0].original="文"');
  const polished=[{id:'R2',translation:'那本书'},{id:'R1',translation:'这本书'}];
  paste(polished);assert.equal(run('regions[0].translation'),'');
  $('cancelTask').onclick();assert.equal($('pasteReply').value,'');assert.equal($('payloadText').textContent,'');
  $('payloadDialog').showModal=undefined;
  run('previewTranslation(2)');paste(polished);
  assert.equal(run('regions[0].translation'),'这本书');
  run("regions[0].original='sk-'+'x'.repeat(22);previewTranslation(1)");
  assert.equal(run('pendingTranslation'),null);assert.equal(requests,0);
  run("imageLoaded=true;dbPut=()=>{throw Error()};");
  await $('saveProjectBtn').onclick();
  assert($('storageStatus').textContent.includes('疑似密钥'));
  $('storageStatus').textContent='';
  $('exportJsonBtn').onclick();
  assert($('storageStatus').textContent.includes('疑似密钥'));
  run("regions[0].original='本'");
  assert.equal(run('blockSensitiveProject()'),false);
  console.log('PASS: CSP digest, no binding, notes, copy, invalid and reordered replies, cancellation, stale edits, fallback, secret guard, zero fetch');
})().catch(e=>{console.error(e);process.exitCode=1});
