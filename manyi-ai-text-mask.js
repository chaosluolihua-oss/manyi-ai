'use strict';
// MY-DEV-OCR-001 / V0.3B.8. Conservative OCR-box text mask generator.
// It never uploads images and never edits originals. Skips uncertain boxes.
self.manyiBuildAutoTextMask=function(src,w,h,boxes){
  if(!Array.isArray(boxes)||!boxes.length)throw Error('没有可用 OCR 气泡框，请先识别漫画文字。');
  const out=new Uint8Array(w*h);
  let total=0,used=0;
  const list=boxes.slice(0,40);
  for(const box of list){
    if(!box||![box.x,box.y,box.w,box.h].every(Number.isFinite))continue;
    const pad=Math.max(2,Math.floor(Math.min(box.w,box.h)*0.035));
    const x0=Math.max(0,Math.floor(box.x)+pad),y0=Math.max(0,Math.floor(box.y)+pad);
    const x1=Math.min(w,Math.ceil(box.x+box.w)-pad),y1=Math.min(h,Math.ceil(box.y+box.h)-pad);
    const bw=x1-x0,bh=y1-y0,size=bw*bh;
    if(bw<16||bh<16||size>1200000)continue;
    const pale=new Uint8Array(size),ink=new Uint8Array(size),labels=new Int32Array(size);
    const queue=new Int32Array(size);
    for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){
      const j=y*bw+x,i=((y0+y)*w+x0+x)*4;
      const r=src[i],g=src[i+1],b=src[i+2];
      pale[j]=(r>=220&&g>=220&&b>=220)?1:0;
      ink[j]=(r<=174&&g<=174&&b<=174)?1:0;
    }
    // Identify the broad, nearly-white balloon interior rather than a whole
    // rectangular OCR box (which often overlaps faces and panel borders).
    let label=0,best=0,bestScore=0;
    let interiorMinX=0,interiorMaxX=0,interiorMinY=0,interiorMaxY=0;
    for(let i=0;i<size;i++){
      if(!pale[i]||labels[i])continue;
      const id=++label;let read=0,write=1,count=0,sumX=0,sumY=0;
      let minX=bw,maxX=0,minY=bh,maxY=0;
      queue[0]=i;labels[i]=id;
      while(read<write){
        const p=queue[read++],x=p%bw,y=(p-x)/bw;
        count++;sumX+=x;sumY+=y;
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        const four=[x>0?p-1:-1,x<bw-1?p+1:-1,y>0?p-bw:-1,y<bh-1?p+bw:-1];
        for(const next of four)if(next>=0&&pale[next]&&!labels[next]){labels[next]=id;queue[write++]=next;}
      }
      if(count<size*.10)continue;
      const dx=(sumX/count-bw/2)/(bw/2),dy=(sumY/count-bh/2)/(bh/2);
      const distance=Math.sqrt(dx*dx+dy*dy);
      if(distance>.9)continue;
      const score=count/(1+distance*2.5);
      if(score>bestScore){best=id;bestScore=score;interiorMinX=minX;interiorMaxX=maxX;interiorMinY=minY;interiorMaxY=maxY;}
    }
    if(!best)continue;
    // Dark-component detection: avoid large connected outlines/panel lines.
    const visited=new Uint8Array(size),candidate=new Uint8Array(size);
    let marked=0;
    for(let seed=0;seed<size;seed++){
      if(!ink[seed]||visited[seed])continue;
      let read=0,write=1,minX=bw,maxX=0,minY=bh,maxY=0,neighbors=0;
      queue[0]=seed;visited[seed]=1;
      while(read<write){
        const p=queue[read++],x=p%bw,y=(p-x)/bw;
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        const four=[x>0?p-1:-1,x<bw-1?p+1:-1,y>0?p-bw:-1,y<bh-1?p+bw:-1];
        for(const k of four){
          if(k<0)continue;
          if(labels[k]===best)neighbors++;
          if(ink[k]&&!visited[k]){visited[k]=1;queue[write++]=k;}
        }
        // Diagonal joins approximate Japanese brush strokes without joining
        // distant dark connected components.
        const ds=[x>0&&y>0?p-bw-1:-1,x<bw-1&&y>0?p-bw+1:-1,x>0&&y<bh-1?p+bw-1:-1,x<bw-1&&y<bh-1?p+bw+1:-1];
        for(const k of ds)if(k>=0&&ink[k]&&!visited[k]){visited[k]=1;queue[write++]=k;}
      }
      const cw=maxX-minX+1,ch=maxY-minY+1;
      const tooWide=cw>Math.min(56,bw*.62),tooTall=ch>Math.min(64,bh*.62);
      if(tooWide||tooTall||write>Math.min(750,size*.16))continue;
      if(minX<1||minY<1||maxX>=bw-1||maxY>=bh-1)continue;
      if(minX<interiorMinX-1||maxX>interiorMaxX+1||minY<interiorMinY-1||maxY>interiorMaxY+1)continue;
      if(neighbors<Math.max(2,write*.12))continue;
      for(let q=0;q<write;q++)candidate[queue[q]]=1;
      marked+=write;
    }
    if(!marked||marked>size*.18)continue;
    // One-pixel fringe removal for antialiased text. No pixels outside the
    // accepted OCR interior are ever touched.
    let added=0;
    for(let y=1;y<bh-1;y++)for(let x=1;x<bw-1;x++){
      const p=y*bw+x;
      if(!candidate[p]&&!candidate[p-1]&&!candidate[p+1]&&!candidate[p-bw]&&!candidate[p+bw])continue;
      const idx=((y0+y)*w+x0+x)*4;
      if(!candidate[p] && src[idx]>245&&src[idx+1]>245&&src[idx+2]>245)continue;
      out[(y0+y)*w+x0+x]=255;
      added++;
    }
    used++;total+=added;
  }
  if(!total)throw Error('没有在气泡框内检测到可靠的白底文字区域。未修改图片；可缩小或调整气泡框后重试。');
  if(total>w*h*.09)throw Error('自动擦字区域过大，已安全停止。原图未修改。');
  return {mask:out,boxesUsed:used,pixels:total};
};
