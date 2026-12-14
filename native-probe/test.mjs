import {stripTypeScriptTypes} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const src=readFileSync(new URL('./Index.ets',import.meta.url),'utf8');
const logic=src.slice(src.indexOf('struct Index'),src.indexOf('  build()')).replace('struct Index','class Index').replaceAll('@State ','')+'}';
let enabled=false,fail=false,starts=0,stops=0;
const events={};
const controller={on:(k,f)=>events[k]=f,off:k=>delete events[k],
  async startFloatingBall(){starts++;if(fail)throw {code:201}},
  async stopFloatingBall(){stops++}};
const floatingBall={isFloatingBallEnabled:()=>enabled,create:async()=>controller,
  FloatingBallState:{STOPPED:2},FloatingBallTemplate:{SIMPLE:4}};
const page=vm.runInNewContext(stripTypeScriptTypes(logic)+';new Index()', {canIUse:()=>true,floatingBall});
page.getUIContext=()=>({getHostContext:()=>({})});
await page.start();assert.equal(starts,0);
enabled=true;fail=true;await page.start();assert.match(page.status,/201/);assert(!events.click);
fail=false;await Promise.all([page.start(),page.start()]);assert.equal(starts,2);
events.click();assert.equal(page.count,1);
await page.stop();assert(!page.running&&!events.click);assert.equal(stops,1);
await page.start();events.stateChange(2);assert(!page.running&&!events.click);
await page.start();page.aboutToDisappear();await Promise.resolve();assert.equal(stops,2);
console.log('PASS: disabled, denied, double start, click, manual stop, system stop, exit');
