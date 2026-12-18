// 仅运行受信任的仓库源文件，用模拟控制器驱动原页面的方法，不启动真机或云任务。
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const {stripTypeScriptTypes}=require('node:module');
// 去掉 ArkUI 视图与装饰器，保留实际状态机和事件处理函数。
const src=readFileSync(process.argv[2]||'Index.ets','utf8');
const logic=src.slice(src.indexOf('struct Index'),src.indexOf('  build()'))
 .replace('struct Index','class Index').replaceAll('@State ','')+'}\n';
const factory=new Function('floatingBall','canIUse',stripTypeScriptTypes(logic)+'\nreturn Index;');
function delayed(){
 let resolve,reject;
 const promise=new Promise((r,j)=>{resolve=r;reject=j});
 return {promise,resolve,reject};
}
function setup(){
 const log=[],listeners=new Map();
 const ball={
   on(name,fn){listeners.set(name,fn)},off(name){listeners.delete(name)},
   startFloatingBall(){log.push('start');return Promise.resolve()},
   stopFloatingBall(){log.push('stop');return Promise.resolve()}
 };
 const api={isFloatingBallEnabled:()=>true,create:async()=>{log.push('create');return ball},
   FloatingBallTemplate:{SIMPLE:0},FloatingBallState:{STOPPED:3}};
 const Index=factory(api,()=>true);
 const page=new Index();page.getUIContext=()=>({getHostContext:()=>({})});
 return {page,ball,log,listeners,api,click:()=>listeners.get('click')?.(),stopped:()=>listeners.get('stateChange')?.(3)};
}
const cases=[];
const test=(title,fn)=>cases.push([title,fn]);
// 模拟异步回调次序，包括先收到停止事件，再收到启动或停止结果的情况。
test('点击与主动停止',async({page,click,listeners})=>{
 await page.start();click();click();assert.equal(page.count,2);await page.stop();
 assert.equal(page.running,false);assert.equal(listeners.size,0);
});
test('重复点击启动只创建一次',async({page,log})=>{
 await Promise.all([page.start(),page.start()]);assert.deepEqual(log,['create','start']);
});
test('重复点击停止只处理一次',async({page,log})=>{
 await page.start();await Promise.all([page.stop(),page.stop()]);assert.equal(log.filter(x=>x==='stop').length,1);
});
test('未启用时不创建',async({api,page,log})=>{
 api.isFloatingBallEnabled=()=>false;await page.start();assert.equal(log.length,0);assert.equal(page.busy,false);
});
test('缺少前台上下文',async({page,log})=>{
 page.getUIContext=()=>({getHostContext:()=>null});await page.start();assert.equal(log.length,0);assert.match(page.status,/上下文/);
});
test('监听注册失败清理',async({page,ball,listeners})=>{
 const on=ball.on;ball.on=(k,f)=>{on(k,f);if(k==='stateChange')throw {code:22}};
 await page.start();assert.equal(listeners.size,0);assert.equal(page.controller,undefined);assert.equal(page.busy,false);
});
test('启动完成前收到系统停止',async({page,ball,stopped})=>{
 ball.startFloatingBall=async()=>stopped();await page.start();assert.equal(page.running,false);assert.match(page.status,/系统已停止/);
});
test('创建中退出后快速重进不启动旧请求',async({page,log})=>{
 const task=page.start();page.aboutToDisappear();page.aboutToAppear();await task;
 assert.deepEqual(log,['create']);assert.equal(page.busy,false);await page.start();assert.equal(page.running,true);
});
test('启动中退出后快速重进仍停止旧球',async({page,ball,log})=>{
 const d=delayed();ball.startFloatingBall=()=>d.promise;
 const task=page.start();await Promise.resolve();page.aboutToDisappear();page.aboutToAppear();d.resolve();await task;
 assert.equal(page.running,false);assert.equal(log.at(-1),'stop');
});
test('启动失败保留上一轮点击数',async({page,ball,click})=>{
 await page.start();click();click();await page.stop();ball.startFloatingBall=async()=>{throw {code:77}};
 await page.start();assert.equal(page.count,2);assert.match(page.status,/77/);
});
test('系统已停止时保留系统提示',async({page,ball,stopped})=>{
 await page.start();ball.stopFloatingBall=async()=>stopped();await page.stop();assert.match(page.status,/系统已停止/);
});
test('旧监听延迟到达不重复计数',async({page,listeners})=>{
 await page.start();const stale=listeners.get('click');await page.stop();await page.start();stale();assert.equal(page.count,0);
});
test('旧系统回调不能关掉重新启动的同一控制器',async({page,listeners})=>{
 await page.start();const stale=listeners.get('stateChange');await page.stop();await page.start();stale(3);assert.equal(page.running,true);
});
test('停止失败允许重试',async({page,ball})=>{
 await page.start();const stop=ball.stopFloatingBall;ball.stopFloatingBall=async()=>{throw {code:44}};
 await page.stop();assert.equal(page.running,true);assert.equal(page.busy,false);ball.stopFloatingBall=stop;
 await page.stop();assert.equal(page.running,false);
});
test('系统关闭后重新启动',async({page,stopped,click})=>{
 await page.start();click();stopped();await page.start();assert.equal(page.count,0);assert.equal(page.running,true);
});
test('启动异常为空仍可继续',async({page,api})=>{
 api.create=async()=>{throw null};await page.start();assert.equal(page.busy,false);assert.match(page.status,/失败/);
});
test('系统已停后再报启动失败',async({page,ball,stopped})=>{
 ball.startFloatingBall=async()=>{stopped();throw {code:77}};
 await page.start();assert.equal(page.running,false);assert.match(page.status,/系统已停止/);
});
test('退出触发的停止失败后可重试并继续计数',async({page,ball,click})=>{
 await page.start();const stop=ball.stopFloatingBall;
 ball.stopFloatingBall=async()=>{throw {code:30}};
 page.aboutToDisappear();await Promise.resolve();page.aboutToAppear();click();
 assert.equal(page.count,1);ball.stopFloatingBall=stop;await page.stop();assert.equal(page.running,false);
});
test('急停同时收到空异常也可重试',async({page,ball})=>{
 await page.start();ball.stopFloatingBall=async()=>{throw null};await page.stop();
 assert.equal(page.busy,false);assert.match(page.status,/可重试/);
});
test('连续一百轮启动停止无监听残留',async({page,click,listeners})=>{
 for(let i=0;i<100;i++){
   await page.start();click();assert.equal(page.count,1);await page.stop();assert.equal(listeners.size,0);
 }
});
(async()=>{let pass=0;
 for(const [title,fn] of cases){
  try{await fn(setup());pass++;console.log('PASS',title)}
  catch(e){console.log('FAIL',title,e.message?.split('\n')[0]);process.exitCode=1}
 }
 console.log(pass+'/'+cases.length);
})();
