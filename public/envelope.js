(()=>{
 const root=document.documentElement,gate=document.getElementById('envelope'),invite=document.getElementById('wedding');
 const seal=document.getElementById('seal'),film=gate.querySelector('video');
 invite.inert=true;invite.setAttribute('aria-hidden','true');
 const previous=history.scrollRestoration;
 history.scrollRestoration='manual';
 const top=()=>{window.scrollTo(0,0);document.body.scrollTop=0};
 top();
 const lock=new AbortController(),signal=lock.signal;
 // Extend only the ivory outside the gilt lines. Sample each edge independently
 // so the light at the top and the warmer shadow on the right stay continuous.
 const paper=gate.querySelector('img'), backing=document.createElement('canvas');
 function extendPaper(){
   if(!paper.naturalWidth||!gate.isConnected)return;
   const w=gate.clientWidth,h=gate.clientHeight;
   if(!w||!h)return;
   const scale=Math.min(devicePixelRatio||1,2,2200/Math.max(w,h));
   const W=backing.width=Math.round(w*scale),H=backing.height=Math.round(h*scale);
   const ctx=backing.getContext('2d',{willReadFrequently:true});
   if(!ctx)return;
   const sw=paper.naturalWidth,sh=paper.naturalHeight;
   const dx=Math.max(0,Math.round((W-H*9/16)/2)),dy=Math.max(0,Math.round((H-W*16/9)/2));
   const ex=dx+Math.ceil((W-2*dx)*.019),ey=dy+Math.ceil((H-2*dy)*.01);
   // Reuse a blank patch of the same stock for the fibres in the margins.
   const size=Math.max(48,Math.round(220*(W-2*dx)/sw));
   ctx.drawImage(paper,360,215,220,220,0,0,size,size);
   const stock=ctx.getImageData(0,0,size,size).data;
   let mean=0;
   for(let n=1;n<stock.length;n+=4)mean+=stock[n];
   mean/=size*size;
   ctx.clearRect(0,0,W,H);
   function margin(sx,sy,a,b,x,y,width,height){
     // Average across the narrow strip before extending it, avoiding streaks.
     const strip=document.createElement('canvas');
     strip.width=a===1?1:width;strip.height=b===1?1:height;
     const c=strip.getContext('2d');
     c.imageSmoothingQuality='high';
     c.drawImage(paper,sx,sy,a===1?9:a,b===1?8:b,0,0,strip.width,strip.height);
     const line=c.getImageData(0,0,strip.width,strip.height);
     const raw=line.data.slice(),count=raw.length/4;
     const radius=Math.max(3,Math.round(size/14));
     for(let n=0;n<count;n++){
       // Keep the fold crisp while smoothing random fibre shadows along the edge.
       if(dx && Math.abs(n/H-.224)<.012)continue;
       for(let channel=0;channel<3;channel++){
         let sum=0;
         for(let t=-radius;t<=radius;t++)sum+=raw[4*Math.max(0,Math.min(count-1,n+t))+channel];
         line.data[n*4+channel]=sum/(2*radius+1);
       }
     }
     c.putImageData(line,0,0);
     ctx.drawImage(strip,x,y,width,height);
     const pixels=ctx.getImageData(x,y,width,height);
     for(let j=0,k=0;j<height;j++)for(let i=0;i<width;i++,k+=4){
       const grain=stock[4*((j%size)*size+i%size)+1]-mean;
       for(let p=k;p<k+3;p++)pixels.data[p]+=grain*.76;
     }
     ctx.putImageData(pixels,x,y);
   }
   if(dx){
     margin(5,0,1,sh,0,0,ex,H);
     margin(sw-15,0,1,sh,W-ex,0,ex,H);
   }else{
     margin(0,6,sw,1,0,0,W,ey);
     margin(0,sh-15,sw,1,0,H-ey,W,ey);
   }
   gate.classList.toggle('side-paper',Boolean(dx));
   gate.classList.add('paper-ready');
 }
 backing.setAttribute('aria-hidden','true');
 gate.prepend(backing);
 if(paper.complete)extendPaper();
 else paper.addEventListener('load',extendPaper,{once:true,signal});
 const resizePaper=new ResizeObserver(extendPaper);
 resizePaper.observe(gate);
 signal.addEventListener('abort',()=>resizePaper.disconnect(),{once:true});
 const prevent=e=>e.preventDefault();
 for(const name of ['wheel','touchmove'])gate.addEventListener(name,prevent,{passive:false,signal});
 window.addEventListener('scroll',top,{passive:true,signal});
 window.addEventListener('keydown',e=>{
   if(['PageDown','PageUp','Home','End','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)||(e.code==='Space'&&e.target!==seal))prevent(e)
 },{signal});
 const status=gate.querySelector("#openingStatus");
 film.addEventListener("waiting",()=>{if(started&&!done)status.hidden=false});
 film.addEventListener("playing",()=>status.hidden=true);
 let started=false,done=false,timer,watch;
 function reveal(){
   if(done||!started)return;
   status.hidden=true;done=true;clearTimeout(timer);clearInterval(watch);
   gate.classList.add('reveal-cover');
   const release=()=>{
     if(!gate.isConnected)return;
     lock.abort();top();root.classList.remove('sealed');gate.remove();
     invite.inert=false;invite.removeAttribute('aria-hidden');
     window.scrollTo({top:0,behavior:'instant'});
     history.scrollRestoration=previous;
     document.dispatchEvent(new Event('unsealed'));
     const heading=invite.querySelector('h1');heading.tabIndex=-1;heading.focus({preventScroll:true});
   };
   gate.addEventListener('transitionend',e=>{if(e.target===gate&&e.propertyName==='opacity')release()});
   setTimeout(release,820);
 }
 function progress(){
   if(!started||done)return;
   if(film.currentTime>=2.85)gate.classList.add('unfolding');
   if(film.currentTime>=5.28)reveal();
 }
 function watchdog(){
   clearTimeout(timer);timer=setTimeout(reveal,12000);
 }
 film.addEventListener('playing',()=>{gate.classList.add('playing');watchdog()});
 film.addEventListener('timeupdate',()=>{if(started&&!done){watchdog();progress()}});
 film.addEventListener('ended',reveal);
 film.addEventListener('error',reveal);
 function play(){
   film.muted=true;
   film.play().catch(()=>{
     if(done||document.hidden)return;
     reveal()
   })
 }
 document.addEventListener('visibilitychange',()=>{
   if(done||!started)return;
   if(document.hidden)clearTimeout(timer);
   else{watchdog();if(film.paused)play()}
 },{signal});
 let press;
 seal.addEventListener('pointerdown',e=>{press={x:e.clientX,y:e.clientY,moved:false}});
 seal.addEventListener('pointermove',e=>{
   if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12)press.moved=true
 });
 seal.addEventListener('click',e=>{
   if(started||(e.detail&&press?.moved))return;
   started=true;status.hidden=false;seal.disabled=true;watchdog();
   if(film.error){reveal();return}
   watch=setInterval(progress,40);play()
 });
})();
