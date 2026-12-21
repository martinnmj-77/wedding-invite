(()=>{
 const canvas=document.querySelector('#turn'),ctx=canvas.getContext('2d',{alpha:false});
 const section=document.querySelector('#meeting'),stage=canvas.parentElement;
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
 // Suspended chameli. Project the curled petal surfaces from the camera's
 // current bearing, then soften each bloom according to its distance.
 const buds=[],N=80,S=72,half=S/2;
 const {sin,cos,PI}=Math;
 let lastAngle;
 const layer=document.createElement('div');layer.className='chameli';layer.setAttribute('aria-hidden','true');stage.append(layer);
 const pixels=new Float32Array(S*S*4);
 function bloom(b,yaw){
   const ca=cos(yaw),sa=sin(yaw),ct=cos(b.pitch),st=sin(b.pitch);
   pixels.fill(0);
   const p=b.points;
   for(let i=0;i<p.length;i+=7){
     const x=p[i],y=p[i+1]*ct-p[i+2]*st,z=p[i+1]*st+p[i+2]*ct;
     const zoom=57/(1-.21*(z*ca-x*sa));
     const u=half+Math.floor((x*ca+z*sa)*zoom),v=half+Math.floor(y*zoom);
     if(u<0||u>=S||v<0||v>=S)continue;
     const k=(u+v*S)*4;
     pixels[k]+=p[i+3];pixels[k+1]+=p[i+4];pixels[k+2]+=p[i+5];pixels[k+3]+=p[i+6];
   }
   const d=b.image.data;
   for(let i=0;i<d.length;i+=4){
     const a=pixels[i+3];
     if(!a){d[i+3]=0;continue}
     d[i]=pixels[i]/a;d[i+1]=pixels[i+1]/a;d[i+2]=pixels[i+2]/a;d[i+3]=Math.min(255,a*134);
   }
   b.ctx.putImageData(b.image,0,0)
 }
 function flowers(){
   if(!buds.length)return;
   const a=(position-mid)*2*PI/count;
   if(a===lastAngle)return;lastAngle=a;
   for(const b of buds){
     const view=a+b.phase,depth=1-b.radius*cos(view);
     const x=.5-b.radius*sin(view)*1.13/depth,y=.5+b.height/depth;
     const size=b.size/depth;
     const alpha=Math.min(1,Math.max(0,(cos(view)-.16)*2.3));
     const style=b.node.style;
     if(!alpha||x< -size||x>1+size){style.visibility='hidden';continue}
     style.visibility='visible';style.opacity=alpha*(b.radius>.68?.94:1);
     const yaw=b.yaw-Math.atan2(sin(view),cos(view)-b.radius)*.79;
     if(b.last===undefined||Math.abs(yaw-b.last)>.19){bloom(b,yaw);b.last=yaw}
     style.transform='translate3d('+((x-.5)*100)+'%, '+((y-.5)*177.77778)+'%,0) rotate('+(b.roll+sin(view)*.42)+'rad) scale('+(size*S/57)+')';
   }
 }
 function addFlowers(flower,kind){
   const src=document.createElement('canvas');src.width=src.height=N;
   const sc=src.getContext('2d');sc.drawImage(flower,0,0,N,N);
   const tex=sc.getImageData(0,0,N,N).data,points=[];
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){
     const k=(j*N+i)*4,w=tex[k+3]/255;if(w<.04)continue;
     const x=i/N-(kind==="jasmine"?.455:.5),y=j/N-.496,r=Math.hypot(x,y),theta=Math.atan2(y,x);
     const z=kind==="mogra"?.32*Math.sqrt(Math.max(0,1-4.65*r*r))-.11+.03*cos(26*r+theta*3):
        kind==="tuberose"?.22*sin(6*r)*cos(3*theta)+.13*(x+y):
        .19*sin(5*r)+.075*sin(theta*5+r*4)*r+.13*r*cos(theta-1.2);
     points.push(x,y,z,w*tex[k],w*tex[k+1],w*tex[k+2],w);
   }
   // Rounded mogra, open chameli and swept-back tuberose have distinct relief.
   const cloud=new Float32Array(points);
   // Bearing, orbit radius, height, diameter, softness, pitch, yaw, roll.
   const arrangement={
    jasmine:[
     [-.43,.44,-.177,.099,2.4,.34,.12,-.3],
     [1.68,.51,.155,.145,3.65,-.58,.36,.1],
     [2.56,.52,-.17,.103,3.2,.58,.3,1.4],
     [-2.39,.45,.048,.084,2.95,.45,-.49,.7],
     [-1.34,.53,.15,.126,4.1,-.33,-.31,3.4],
     [-.66,.745,.079,.166,3.95,.25,-.12,1.08],
     [2.18,.725,-.099,.156,4.1,-.6,.47,-.85]
    ],
    tuberose:[
     [.118,.735,.057,.181,3.45,-.18,.08,.48],
     [-1.06,.48,-.178,.087,2.5,.63,.36,-1],
     [-2.7,.746,-.094,.158,4.25,.26,-.28,2.5],
     [1.12,.5,-.143,.12,3.3,.47,-.32,2.25],
     [2.94,.5,.167,.127,3.6,-.4,-.16,-1.78],
     [-1.9,.704,.048,.167,3.6,-.55,.21,-.83]
    ],
    mogra:[
     [-.34,.55,.115,.129,2.8,-.24,-.17,1.1],
     [.48,.55,-.13,.085,2.2,.38,-.18,-.6],
     [.91,.722,.072,.152,4.7,.31,.26,-.24],
     [1.67,.49,-.181,.091,2.3,-.32,-.16,2.3],
     [-2.07,.5,-.164,.101,2.7,.17,.24,1.6],
     [-3.12,.712,.078,.181,4.45,-.26,-.32,1.76]
    ]
   }[kind];
   for(const [phase,radius,height,size,blur,pitch,yaw,roll] of arrangement){
     const node=document.createElement('canvas');node.width=node.height=S;
     const ctx=node.getContext('2d');
     node.style.zIndex=Math.round(radius*100);
     node.style.filter='brightness('+(kind==='mogra'?1.08:1.2)+') saturate(.78) blur('+blur+'cqw)';
     layer.append(node);
     buds.push({node,ctx,points:cloud,image:ctx.createImageData(S,S),phase,radius,height,size,pitch,yaw,roll})
   }
   lastAngle=undefined;flowers()
 }
 let budsStarted=false;
 function startBuds(){
   if(budsStarted)return;
   budsStarted=true;
 for(const kind of ['jasmine','mogra','tuberose']){
   const flower=new Image();
   flower.onload=()=>addFlowers(flower,kind);
   flower.src='art/'+kind+'.webp';
 }
 }
 const pin=section.querySelector('.turnStage'),wind=section.querySelector('.roseWind');
 const revolutionMs=18000;
 let visible=false,spinTime=null,spinDirection=1,resumeAt=0,paused=false;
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
   canvas.setAttribute('aria-label','Swipe or use arrow keys to rotate. Tap or press Space to pause or resume.');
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
     if(active)startBuds();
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
   if(visible&&!paused&&!drag&&decoded.size){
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
   flowers();
 }
 function schedule(){measure=true;request()}
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule);
 addEventListener('pageshow',schedule);
 document.addEventListener("unsealed",schedule,{once:true});
 reduced.addEventListener('change',mode);
 mode();
 document.addEventListener('visibilitychange',schedule);
 function set(n){
   if(n!==target)spinDirection=Math.sign(n-target);
   pin.classList.add('turned');target=n;resumeAt=performance.now()+900;request();
 }
 function toggleSpin(){
   paused=!paused;spinTime=null;resumeAt=0;
   pin.classList.add('turned');request();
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
   if(drag?.id!==e.pointerId)return;
   if(drag.active)resumeAt=performance.now()+900;
   else if(type==='pointerup')toggleSpin();
   drag=null;spinTime=null;request();
 });
 canvas.addEventListener('keydown',e=>{
   if(reduced.matches)return;
   if(e.key===' '||e.key==='Enter'){
     e.preventDefault();if(!e.repeat)toggleSpin();return;
   }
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
