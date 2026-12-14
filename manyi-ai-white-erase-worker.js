'use strict';
// MY-DEV-OCR-001 V0.3B.5: conservative, fully local cleanup for plain
// white manga balloons. No OpenCV, WASM or network dependency.
self.onmessage=e=>{
  const d=e.data||{};
  if(d.type!=='erase')return;
  try{
    const w=d.width,h=d.height,n=w*h;
    if(!Number.isInteger(w)||!Number.isInteger(h)||n<1||n>2000000)throw Error('离线白底擦字仅支持不超过 200 万像素的图片。');
    if(!d.sourceBuffer||!d.maskBuffer||d.sourceBuffer.byteLength!==n*4||d.maskBuffer.byteLength!==n*4)throw Error('图像或蒙版尺寸不一致。');
    const src=new Uint8ClampedArray(d.sourceBuffer),mask=new Uint8Array(d.maskBuffer);
    const active=new Uint8Array(n),seen=new Uint8Array(n),queue=new Uint32Array(n);
    let selected=0;
    for(let p=0;p<n;p++){
      if(mask[p*4]>32){active[p]=1;selected++;}
    }
    if(selected===0)throw Error('尚未标记日文字迹。请用擦字画笔少量涂抹。');
    if(selected>n*0.075)throw Error('红色擦字范围过大。请清除标记，只对单个气泡的文字重新小范围涂抹。');
    const out=new Uint8ClampedArray(src);
    const maxComponent=Math.max(100,Math.min(4000,Math.floor(n*0.015)));
    const limit=0.80;
    let count=0;
    for(let start=0;start<n;start++){
      if(!active[start]||seen[start])continue;
      let front=0,back=1,light=0,boundary=0,r=0,g=0,b=0;
      let edge=false;
      queue[0]=start;seen[start]=1;
      while(front<back){
        const p=queue[front++],x=p%w,y=(p-x)/w;
        if(x===0||x===w-1||y===0||y===h-1)edge=true;
        const neighbors=[x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1];
        for(const k of neighbors){
          if(k<0)continue;
          if(active[k]){
            if(!seen[k]){seen[k]=1;queue[back++]=k;}
          }else{
            boundary++;
            const a=k*4;
            if(src[a]>220&&src[a+1]>220&&src[a+2]>220){light++;r+=src[a];g+=src[a+1];b+=src[a+2];}
          }
        }
        if(back>maxComponent)throw Error('检测到过大的连续红色标记。缩小画笔，仅涂字迹，不要涂满气泡。');
      }
      if(edge||boundary<4||light/boundary<limit)throw Error('擦字范围碰到画面边缘、线稿或非白色背景。离线模式只允许白底气泡内部的小范围文字。');
      const R=Math.round(r/light),G=Math.round(g/light),B=Math.round(b/light);
      for(let j=0;j<back;j++){
        const k=queue[j]*4;out[k]=R;out[k+1]=G;out[k+2]=B;
      }
      count++;
    }
    self.postMessage({type:'result',width:w,height:h,regions:count,buffer:out.buffer},[out.buffer]);
  }catch(error){self.postMessage({type:'error',message:error?.message||String(error)});}
};
