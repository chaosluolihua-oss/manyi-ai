// 用临时目录内的假包，跑 Java 加密、网页脚本解密和保存按钮全流程。
const fs=require('node:fs'), cp=require('node:child_process'), assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(process.argv[2]||'Manyi-N1-R3.7.html','utf8').split('<script>')[1].split('</script>')[0];
const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'n1r3-'));
function page(){
 const c={backup:{},command:{}};
 new Function('document',source)({getElementById:id=>c[id]??={removeAttribute(k){delete this[k]}}});
 c.expected.value='';return c;
}
// 在临时目录放置占位编译器，确保不触发真实编译。
async function run(){
 const c=page();c.backup.checked=true;await c.generate.onclick();
 const cmd=c.command.value;
 assert.ok(cmd&&cmd.includes(c.pub.value)&&!cmd.includes(c.secret.value),c.status.textContent);
 console.log('PASS 命令不含恢复码');
 const dest=path.join(root,'native-probe');fs.mkdirSync(dest);
 for(const file of ['cloud-build.sh','build.sh','permission.fragment.json','Index.ets','secure_build.py','SealN1.java','prepare_release.py'])
   fs.copyFileSync(file,path.join(dest,file));
 const py=cp.execFileSync('python3',['-c','import sys;print(sys.executable)'],{encoding:'utf8'}).trim();
 const mock='#!'+py+'\n'+fs.readFileSync('mock_hvigor.py','utf8')+'\nprint("SECRET_SENTINEL")\n';
 const tool=path.join(root,'hvigorw');
 fs.writeFileSync(tool,mock,{mode:0o700});
 // 使用独立测试公钥。按云任务的实际短命令运行，验证参数不必出现在脚本中。
 const short='sh native-probe/cloud-build.sh "${N1_PUBLIC}"';
 const invoke=(line,pub=c.pub.value)=>cp.spawnSync('/bin/sh',['-c',line],{cwd:root,encoding:'utf8',env:{PATH:root+path.delimiter+process.env.PATH,N1_PUBLIC:pub}});
 const result=invoke(short),log=result.stdout;
 assert(log.includes('N1_SHORT=READY')&&!log.includes(c.pub.value)&&!log.includes(c.secret.value));
 assert.equal(result.status,0,result.stderr+log.slice(0,100));
 assert.ok(log.includes('N1_R37=COMPLETE')&&!log.includes('SECRET_SENTINEL')&&!log.includes('MYN1:'));
 assert.deepEqual(fs.readdirSync(dest).filter(n=>n.includes('output')),[]);
 console.log('PASS 按页面命令隔离运行，未输出占位编译日志或留包');
 const digest=log.match(/N1_SHA256=([a-f0-9]{64})/)[1];
 const decorated=log.trim().split('\n').map(x=>'[2026-12-19 08:00] '+x).join('\r\n');
 const record=await (await fetch(c.export.href)).blob(),code=c.secret.value;
 c.forget.onclick();assert.equal(c.command.value,'');assert.equal(c.cloud.hidden,true);
 c.recovery.files=[new File([record],'backup.json')];c.code.value=code;await c.resume.onclick();
 assert.equal(c.command.value,cmd);console.log('PASS 切页后恢复加密备份和同一条命令');
 async function check(body,ok,title,hash=digest,name='test.log'){
   c.expected.value=hash;c.file.files=[new File([body],name)];await c.file.onchange();
   assert.equal(c.save.hidden,!ok,c.status.textContent);
   if(ok){
     const bytes=await require('node:buffer').resolveObjectURL(c.save.href).arrayBuffer();
     assert.equal(require('node:crypto').createHash('sha256').update(Buffer.from(bytes)).digest('hex'),digest);
   }
   console.log('PASS '+title);
 }
 await check(decorated,true,'带时间前缀的日志还原并逐字节核对摘要');
 const zip=cp.execFileSync(py,['-c',"import zipfile,sys,io;b=io.BytesIO();z=zipfile.ZipFile(b,'w',8);z.writestr('build.log',sys.stdin.buffer.read());z.close();sys.stdout.buffer.write(b.getvalue())"],{input:decorated});
 await check(zip,true,'压缩日志还原',digest,'step.zip');
 await check(log.replace(/MYN3:0001:.+/,''),false,'缺行被拒绝');
 await check(log+log,false,'重复记录被拒绝');
 await check(log,false,'错误指纹被拒绝','0'.repeat(64));
 await check(log.replace(/MYN3:0000:(.)/,(_,x)=>'MYN3:0000:'+(x==='A'?'B':'A')),false,'密文被改动时拒绝');
 // 验证失败路径没有密文或明文回退。
 function reject(line,marker,title,pub){
   const r=invoke(line,pub);assert.ok(r.status!==0&&!r.stdout.includes('MYN3:')&&(r.stdout+r.stderr).includes(marker),title);
   console.log('PASS '+title);
 }
 reject(short,'N1_STOP=PUBLIC','无取包码拒绝运行','');
 reject(short,'N1_STOP=PUBLIC','恢复码长度不符被拒绝','a'.repeat(64));
 reject(short,'N1_STOP=PUBLIC','整段备份被拒绝','{"format":"N1-R34"}');
 reject(short,'N1_STOP=JAVA_OR_PUBLIC','无效公钥被拒绝','A'.repeat(563)+'=');
 reject('sh native-probe/cloud-build.sh other','N1_STOP=CONFLICT','冲突参数被拒绝');
 const envOnly=invoke('sh native-probe/cloud-build.sh');
 assert(envOnly.status===0&&envOnly.stdout.includes('N1_R37=COMPLETE'));
 console.log('PASS 仅传环境变量也完成加密');
 fs.writeFileSync(tool,mock+"\nwith zipfile.ZipFile('build/outputs/mock-unsigned.app','a') as z:z.writestr('pad',bytes(270000))\n");
 reject(short,'N1_STOP=OVER_256K','超过取包限制拒绝输出');
 fs.appendFileSync(path.join(dest,'Index.ets'),'\n// 测试变更');
 reject(short,'N1_STOP=SOURCE','源码变化拒绝运行');
 fs.appendFileSync(path.join(dest,'secure_build.py'),'\n# 测试变更');
 reject(short,'N1_STOP=SCRIPT','入口被替换拒绝运行');
}
run().finally(()=>fs.rmSync(root,{recursive:true,force:true})).catch(e=>{console.error(e.message.slice(0,250));process.exitCode=1});
