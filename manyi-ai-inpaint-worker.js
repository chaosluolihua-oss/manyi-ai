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
      if(!cv||w<1||h<1||w*h>12000000||!d.sourceBuffer||d.sourceBuffer.byteLength!==w*h*4)throw Error('图像尺寸或数据错误');
      const sourceBytes=new Uint8Array(d.sourceBuffer);
      let safeMask,meta={boxesUsed:0,pixels:0};
      if(d.mode==='auto'){
        if(typeof self.manyiBuildAutoTextMask!=='function')importScripts('./manyi-ai-text-mask.js?v=0.3B.8');
        meta=self.manyiBuildAutoTextMask(sourceBytes,w,h,d.boxes||[]);
        safeMask=meta.mask;
      }else{
        if(!d.maskBuffer||d.maskBuffer.byteLength!==w*h*4)throw Error('手工擦字蒙版缺失');
        const strokes=new Uint8Array(d.maskBuffer);
        safeMask=new Uint8Array(w*h);
        let count=0;
        for(let k=0;k<w*h;k++)if(strokes[k*4]>64){safeMask[k]=255;count++;}
        if(!count)throw Error('请先涂抹原文，或使用「按气泡框智能擦字」。');
        if(count>w*h*.12)throw Error('红色涂抹范围过大，拒绝擦除漫画线稿。请使用「按气泡框智能擦字」。');
        meta={boxesUsed:0,pixels:count};
      }
      const rgba=mat(h,w,cv.CV_8UC4),binary=mat(h,w,cv.CV_8UC1);
      rgba.data.set(sourceBytes);
      binary.data.set(safeMask);
      const rgb=mat(),dst=mat(),out=mat();
      cv.cvtColor(rgba,rgb,cv.COLOR_RGBA2RGB);
      cv.inpaint(rgb,binary,dst,2,cv.INPAINT_TELEA);
      cv.cvtColor(dst,out,cv.COLOR_RGB2RGBA);
      const bytes=new Uint8ClampedArray(out.data);
      self.postMessage({type:'result',width:w,height:h,buffer:bytes.buffer,boxesUsed:meta.boxesUsed,maskPixels:meta.pixels},[bytes.buffer]);
    }catch(e){self.postMessage({type:'error',message:'修复失败：'+(e?.message||String(e))});}
    finally{for(const m of mats){try{m.delete();}catch(_e){}}}
  }
};
