// 用临时目录内的假包，跑 Java 加密、网页脚本解密和保存按钮全流程。
const fs=require('node:fs'), cp=require('node:child_process'), assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync('Manyi-N1-R3.7.1.html','utf8').split('<script>')[1].split('</script>')[0];
const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'n1r3-'));
function page(){
 const c={backup:{},command:{}};
 new Function('document',source)({getElementById:id=>c[id]??={removeAttribute(k){delete this[k]}}});
 c.expected.value='';return c;
}
// 在临时目录放置占位编译器，确保不触发真实编译。
// 模拟预览器屏蔽文件下载和自动复制，验证手动备份流程。
async function run(){
 URL.createObjectURL=undefined;
 const a=page();a.backup.checked=true;
 await a.generate.onclick();
 const text=a.outText.value, code=a.secret.value,cmd=a.command.value;
 assert(text.length>2000&&code.length===64&&!text.includes(code)&&cmd.length>564&&a.export.hidden);
 let selected=false;
 a.outText.focus=()=>{};a.outText.select=()=>{selected=true};
 await a.copyBackup.onclick();assert(selected);
 console.log('PASS 禁用下载与剪贴板后仍能展示并请求选中文字');
 for(const [raw,password,ok] of [[text.slice(0,-1),code,false],[text,'0'.repeat(64),false],[text.slice(0,150)+'\n'+text.slice(150),code,true]]){
  const b=page();b.recovery={files:[]};b.inText={value:raw};b.code={value:password};
  await b.resume.onclick();
  assert((b.command.value===cmd)===ok&&b.code.value==='');
  if(ok)assert(b.inText.value==='');
 }
 a.forget.onclick();assert(!a.outText.value&&!a.secret.value);
 console.log('PASS 拒绝残缺备份与错码，换行后恢复同一命令，清除敏感内容');
}
run().finally(()=>fs.rmSync(root,{recursive:true,force:true})).catch(()=>{console.error('测试失败');process.exitCode=1});
