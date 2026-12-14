'use strict';
// V0.3B.4: OpenCV/WASM runs exclusively inside this classic Worker.
let cvModule=null;
self.onmessage=async event=>{
  const d=event.data||{};
  if(d.type==='init'){
    try{
      self.postMessage({type:'stage',stage:'loading'});
      importScripts(d.source);
      self.postMessage({type:'stage',stage:'loaded'});
      let c=self.cv;
      if(!c)throw Error('OpenCV 脚本已加载，但未建立 cv 模块');
      self.postMessage({type:'stage',stage:'initializing'});
      // Legacy Emscripten Module.then calls its callback with Module itself.
      // Awaiting that self-resolving thenable loops indefinitely.
      if(typeof c.then==='function'){
        let instance=c;
        await new Promise((resolve,reject)=>{
          try{c.then(value=>{instance=value||c;resolve();},reject);}
          catch(err){reject(err);}
        });
        c=instance;
      }else if(typeof c.Mat!=='function'){
        await new Promise((resolve,reject)=>{
          const prev=c.onRuntimeInitialized;
          c.onRuntimeInitialized=()=>{try{if(typeof prev==='function')prev();resolve();}catch(e){reject(e);}};
        });
      }
      if(!c||typeof c.Mat!=='function'||typeof c.inpaint!=='function')throw Error('OpenCV 缺少背景修复功能');
      cvModule=c;
      self.postMessage({type:'ready'});
    }catch(e){self.postMessage({type:'error',message:'加载失败：'+(e?.message||String(e))});}
  }
  if(d.type==='process'){
    const cv=cvModule,mats=[];
    const mat=(...args)=>{const m=new cv.Mat(...args);mats.push(m);return m;};
    try{
      const w=d.width,h=d.height;
      if(!cv||w<1||h<1||w*h>12000000||d.sourceBuffer.byteLength!==w*h*4||d.maskBuffer.byteLength!==w*h*4)throw Error('图像尺寸或数据错误');
      const rgba=mat(h,w,cv.CV_8UC4),mask=mat(h,w,cv.CV_8UC4);
      rgba.data.set(new Uint8Array(d.sourceBuffer));
      mask.data.set(new Uint8Array(d.maskBuffer));
      const rgb=mat(),gray=mat(),binary=mat(),dst=mat(),out=mat();
      cv.cvtColor(rgba,rgb,cv.COLOR_RGBA2RGB);
      cv.cvtColor(mask,gray,cv.COLOR_RGBA2GRAY);
      cv.threshold(gray,binary,10,255,cv.THRESH_BINARY);
      cv.inpaint(rgb,binary,dst,3,cv.INPAINT_TELEA);
      cv.cvtColor(dst,out,cv.COLOR_RGB2RGBA);
      const bytes=new Uint8ClampedArray(out.data);
      self.postMessage({type:'result',width:w,height:h,buffer:bytes.buffer},[bytes.buffer]);
    }catch(e){self.postMessage({type:'error',message:'修复失败：'+(e?.message||String(e))});}
    finally{for(const m of mats){try{m.delete();}catch(_e){}}}
  }
};
