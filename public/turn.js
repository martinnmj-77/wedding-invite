(()=>{
 const canvas=document.querySelector('#turn'),ctx=canvas.getContext('2d',{alpha:false});
 const section=document.querySelector('#meeting');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const count=240,mid=count/2, wrap=n=>(n%count+count)%count;
 const distance=(a,b)=>Math.abs(wrap(a-b+mid)-mid);
 const angleStatus=document.getElementById("angleStatus"),saveData=navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||"");
 let engaged=false;
 function loading(){angleStatus.hidden=!active||frames.filter(Boolean).length>=30||busy===0}
 const frames=[],decoded=new Map(),pending=new Set(),packs=new Set();
 let active=false,limit=0,busy=0,shown=-1,drag=null;
 let position=mid,target=mid,lastTime=0,raf=0,measure=true,direction=1,speed=1;
 const cover=new Image();
 cover.onload=()=>{if(shown<0)paint(mid,cover)};
 cover.src='turn/60.webp';
 const pin=section.querySelector('.turnStage'),wind=section.querySelector('.roseWind');
 const revolutionMs=18000;
 let visible=false,spinTime=null,spinDirection=1,resumeAt=0;
 pin.style.setProperty('--resolve',1);
 pin.style.setProperty('--light',1);
 for(let i=0;i<6;i++){
   const petal=document.createElement('i');
   petal.style.cssText='left:'+(i*37%99)+'%;top:'+(i*61%96)+'%;--size:'+(7+i%6*2)+'px;--delay:-'+(i*.89)+'s;--fall:'+(6+i%7)+'s';
   wind.append(petal);
 }
 function still(){
   drag=null;active=false;limit=0;position=target=mid;spinTime=null;
   decoded.forEach((_,i)=>release(i));
   canvas.tabIndex=-1;canvas.setAttribute('role','img');
   canvas.setAttribute('aria-label','Aarohi and Kabir touching foreheads beneath falling flowers');
   if(cover.naturalWidth)paint(mid,cover);
   for(const key of ['min','max','now','text'])canvas.removeAttribute('aria-value'+key);
   loading();
 }
 function mode(){
   if(reduced.matches){still();return}
   canvas.tabIndex=0;canvas.setAttribute('role','slider');
   canvas.setAttribute('aria-label','Swipe or use arrow keys to rotate. Hold to pause. Rotation resumes automatically.');
   canvas.setAttribute('aria-valuemin',1);canvas.setAttribute('aria-valuemax',count);
   canvas.setAttribute('aria-valuenow',wrap(shown-mid)+1);
   schedule()
 }
 function paint(i,img){
   ctx.drawImage(img,0,0,canvas.width,canvas.height);

   shown=i;
   if(reduced.matches)return;
   const pos=wrap(i-mid)+1;
   canvas.setAttribute('aria-valuenow',pos);
   canvas.setAttribute('aria-valuetext','View '+pos+' of '+count);
 }
 // Each pack contains 15 independent full-size WebP images, evenly
 // spaced around the couple. Each pass fills gaps between previous angles.
 const order=[0,8,4,12,2,10,6,14,1,9,5,13,3,11,7,15];
 async function fetchPack(k){
   busy++;packs.add(k);loading();
   try{
     const response=await fetch('angles/v'+k+'.bin');
     if(!response.ok)throw Error(response.status);
     const data=await response.arrayBuffer(),header=new DataView(data);
     let at=0;
     for(let i=k;i<count;i+=16){
       if(header.getUint32(at)!==0x52494646)throw Error('Image missing');
       const end=at+8+header.getUint32(at+4,true);
       if(end>data.byteLength)throw Error('Incomplete image');
       frames[i]=new Blob([new Uint8Array(data,at,end-at)],{type:'image/webp'});
       at=end;
     }
     if(active)request();
   }catch{failed.add(k)}
   finally{busy--;pump();loading()}
 }
 const failed=new Set();
 function pump(){
   for(const k of order.slice(0,limit)){
     if(busy>=2)break;
     if(!packs.has(k))fetchPack(k);
   }
 }
 function prepare(){
   engaged=true;active=true;limit=16;
   failed.forEach(k=>packs.delete(k));failed.clear();
   pump();request();
 }
 // Keep only a small moving window of decoded frames in phone memory.
 function release(i){
   decoded.get(i)?.close?.();
   decoded.delete(i);
 }
 async function decode(i){
   pending.add(i);
   try{
     let img;
     if(window.createImageBitmap){
       try{img=await createImageBitmap(frames[i])}catch{}
     }
     if(!img){
       const url=URL.createObjectURL(frames[i]);
       try{img=new Image();img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
     }
     if(!active){img.close?.();return}
     decoded.set(i,img);
     if(decoded.size>24){
       const center=wrap(Math.round(position));
       let far=-1,score=-1;
       for(const j of decoded.keys()){
         const d=distance(j,center);
         if(d>score&&j!==i){far=j;score=d}
       }
       release(far);
     }
     request();
   }catch{frames[i]=null}
   finally{pending.delete(i)}
 }
 function render(){
   const index=wrap(Math.round(position));
   let best=shown,error=shown<0?Infinity:distance(index,shown);
   if(error)for(const i of decoded.keys()){
     const d=distance(index,i);
     if(d<error){best=i;error=d;if(!d)break}
   }
   if(best!==shown&&best>=0)paint(best,decoded.get(best));
   const need=i=>{
     i=wrap(i);
     if(frames[i]&&!decoded.has(i)&&!pending.has(i)&&pending.size<4)decode(i);
   };
   // Prioritize nearby available samples while the finer passes load.
   for(let d=0;d<Math.min(error,16)&&pending.size<4;d++){
     need(index+d*direction);if(d)need(index-d*direction);
   }
   const stride=Math.min(8,Math.max(1,Math.round(speed)));
   for(let i=1;i<=4;i++)need(index+i*stride*direction);
   for(let d=1;d<=9&&pending.size<4;d++){
     need(index+d*direction);need(index-d*direction);
   }
 }
 function request(){if(!raf)raf=requestAnimationFrame(tick)}
 function tick(now){
   raf=0;
   if(reduced.matches)return;
   if(measure){
     measure=false;
     const rect=section.getBoundingClientRect(),vh=innerHeight;
     // Scrolling only gates loading and playback. The angle comes from elapsed time.
     const sealed=document.documentElement.classList.contains("sealed");
     visible=!sealed&&!document.hidden&&rect.bottom>0&&rect.top<vh;
     active=!sealed&&!document.hidden&&rect.bottom>=-vh*.4&&rect.top<=vh*1.4;
     if(!visible)spinTime=null;
     limit=sealed||document.hidden?0:active?((engaged||visible&&!saveData)?16:4):(rect.bottom>=0&&rect.top<=vh*2.15?(saveData?1:3):0);
     pin.classList.toggle('asleep',!visible);
     loading();
     pump();
     if(!active){
       position=target;lastTime=0;decoded.forEach((_,i)=>release(i));return;
     }
   }
   if(!active)return;
   const dt=lastTime?Math.min(48,now-lastTime):16;
   lastTime=now;
   if(visible&&!drag&&decoded.size){
     const elapsed=spinTime===null?0:Math.min(80,now-spinTime);
     spinTime=now;
     const ramp=Math.min(1,Math.max(0,(now-resumeAt)/500));
     target+=spinDirection*count*elapsed*ramp/revolutionMs;
     direction=spinDirection;
     request();
   }else spinTime=null;
   const gap=target-position;
   const delta=gap*(1-Math.exp(-dt/(drag?.active?12:24)));
   if(Math.abs(gap)<.28||reduced.matches){position=target;lastTime=0;speed=1}
   else{
     direction=Math.sign(gap);speed=Math.abs(delta);
     position+=delta;request();
   }
   render();
 }
 function schedule(){measure=true;request()}
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule);
 addEventListener('pageshow',schedule);
 document.addEventListener("unsealed",schedule,{once:true});
 reduced.addEventListener('change',mode);
 mode();
 function releaseDrag(){
   if(!drag)return;
   resumeAt=performance.now()+400;
   drag=null;spinTime=null;request();
 }
 window.addEventListener('blur',releaseDrag);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseDrag();schedule()});
 function set(n){
   if(n!==target)spinDirection=Math.sign(n-target);
   pin.classList.add('turned');target=n;resumeAt=performance.now()+400;request();
 }
 canvas.addEventListener('pointerdown',e=>{
   if(reduced.matches)return;
   if(!e.isPrimary||drag||e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,start:target,x:e.clientX,y:e.clientY,w:canvas.clientWidth};
 });
 canvas.addEventListener('pointermove',e=>{
   if(reduced.matches)return;
   if(!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.active){
     if(Math.max(Math.abs(dx),Math.abs(dy))<5)return;
     if(Math.abs(dy)>Math.abs(dx)){drag=null;request();return}
     drag.active=true;prepare();
   }
   set(drag.start+dx/drag.w*136);
 });
 for(const type of ['pointercancel','lostpointercapture','pointerup'])canvas.addEventListener(type,e=>{
   if(drag?.id===e.pointerId)releaseDrag();
 });
 canvas.addEventListener('keydown',e=>{
   if(reduced.matches)return;
   const i=Math.round(target);
   const n={ArrowRight:i+1,ArrowLeft:i-1,ArrowUp:i+1,ArrowDown:i-1,Home:mid,End:mid-1}[e.key];
   if(n!==undefined){e.preventDefault();prepare();set(n)}
 });
 canvas.addEventListener('wheel',e=>{
   if(reduced.matches)return;
   if(e.ctrlKey||Math.abs(e.deltaY)>=Math.abs(e.deltaX))return;
   e.preventDefault();prepare();set(target+e.deltaX*(e.deltaMode?16:1)*136/canvas.clientWidth);
 },{passive:false});
})();
