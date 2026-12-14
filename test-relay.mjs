// node test-relay.mjs — no external traffic, no real account.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import worker,{Budget} from './relay/worker.mjs';
const app=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0];
const setup=fs.readFileSync(new URL('./test-privacy.cjs',import.meta.url),'utf8').split('const nodes=')[1].split('vm.createContext')[0];
const {sandbox,$}=Function('Blob','const nodes='+setup+';return {sandbox,$}')(Blob);
const origin='https://chaosluolihua-oss.github.io';
const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
assert.equal(pair.privateKey.extractable,false);
pair.host='test.account.workers.dev';
let state,requests=[],upstream=0,mode='normal';
const budget=new Budget({storage:{transaction:f=>f({get:async()=>structuredClone(state),put:async(_,s)=>{state=structuredClone(s)}})}});
const env={DEVICE_PUBLIC:Buffer.from(await crypto.subtle.exportKey('raw',pair.publicKey)).toString('base64'),
  DEEPSEEK_API_KEY:'TEST_ONLY_NOT_A_REAL_KEY',
  LIMIT:{idFromName:x=>x,get:()=>({fetch:(url,opt)=>budget.fetch(new Request(url,opt))})}};
globalThis.fetch=async(url,opt)=>{
  upstream++;
  assert.equal(url,'https://api.deepseek.com/chat/completions');
  assert.equal(opt.headers.Authorization,'Bearer '+env.DEEPSEEK_API_KEY);
  assert.equal(opt.redirect,'error');
  const body=JSON.parse(opt.body),input=JSON.parse(body.messages[1].content);
  assert.equal(body.model,'deepseek-flash');
  assert(!opt.body.includes('private-note'));
  if(mode==='error')return new Response(env.DEEPSEEK_API_KEY,{status:500});
  const items=input.items.map(r=>({id:mode==='invalid'?'bad':r.id,...(r.literal?{translation:'等我一下！'}:{literal:'请稍等。'})}));
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({items})}}]});
};
function request(url,opt,source=origin){
  return worker.fetch(new Request(url,{...opt,headers:{...opt.headers,Origin:source,'Content-Length':String(Buffer.byteLength(opt.body))}}),env);
}
Object.assign(sandbox,{crypto,btoa,TextEncoder,AbortController,setTimeout,clearTimeout,pair,confirm:()=>true,
  fetch:async(url,opt)=>{
    assert.equal(opt.redirect,'error');assert.equal(opt.credentials,'omit');
    assert(!opt.body.includes('private-note'));assert(!JSON.stringify(opt).includes(env.DEEPSEEK_API_KEY));
    requests.push([url,opt]);const res=await request(url,opt);
    assert(!(await res.clone().text()).includes(env.DEEPSEEK_API_KEY));
    return res;
  }});
vm.createContext(sandbox);
const run=s=>vm.runInContext(s,sandbox);
run(app);
run("deviceStore=async()=>pair;regions=[{id:'R1',original:'待って',literal:'',translation:''}];selectedId='R1';renderRegionList=()=>{}");
$('roleNotes').value='private-note';
run('previewTranslation(1)');sandbox.confirm=()=>false;await run('sendTranslation()');assert.equal(requests.length,0);
sandbox.confirm=()=>true;
run('previewTranslation(1)');await run('sendTranslation()');
assert.equal(run('regions[0].literal'),'请稍等。');
assert.equal(run('pendingTranslation.stage'),2);
$('payloadDialog').onclose();await run('sendTranslation()');assert.equal(upstream,1);
assert.equal(run('regions[0].literal'),'请稍等。');
run('previewTranslation(2)');await run('sendTranslation()');
assert.equal(run('regions[0].translation'),'等我一下！');
const [url,opt]=requests[0];
assert.equal((await request(url,opt)).status,429);
assert.equal((await request(url,{...opt,body:opt.body+' '})).status,403);
assert.equal((await request(url,opt,'https://other.invalid')).status,403);
assert.equal(upstream,2);
for(mode of ['error','invalid','normal']){
  run('previewTranslation(1)');await run('sendTranslation()');
  assert.equal(run('regions[0].translation'),'等我一下！');
  assert(!$('status').textContent.includes(env.DEEPSEEK_API_KEY));
}
assert.equal(upstream,4);
assert.equal(state.count,4);
assert(!JSON.stringify(state).includes('待って'));
console.log('PASS: P256, cancellation, translation, polish, replay, tamper, origin, errors, invalid IDs, quota');
