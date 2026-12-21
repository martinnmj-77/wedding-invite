// All dimensions in CSS pixels. The anchor shares the lower roller's
// coordinate system, including while the timetable is changing height.
(()=>{
 const canvas=cord.querySelector('canvas'),c=canvas.getContext('2d');
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),tau=Math.PI*2;
 let seed=431;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const fibers=Array.from({length:180},(_,i)=>{
   const u=random()*2-1,layer=i/180,shine=Math.cos(u*9+layer*3);
   const light=15+layer*7+shine*6+random()*13;
   return {u,tip:u*(16+random()*5)+(random()-.5)*4,phase:random()*tau,
    length:54+random()*8-3*u*u,lag:random()*.7+.5,
    hue:i%21===0?'#deb869':'hsl('+(164+random()*15)+' 59% '+light+'%)',width:.28+random()*.66};
 });
 function fillGradient(x,w,stops){
   const g=c.createLinearGradient(x,0,x+w,0);
   stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g;
 }
 const metal=['#66330e','#c38329','#ffda77','#fff5c6','#dea449','#8d4912','#eeaf46','#66320d'];
 function bead(x,y,r,colors){
   const g=c.createRadialGradient(x-r*.32,y-r*.45,.02,x,y,r);
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
   c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=g;c.fill();
 }
 const gold=['#fffcd7','#ffe08e','#d19436','#783806','#e4a545','#68340e'];
 const stone=['#fff1dc','#ed8580','#bc263e','#6b091f','#3b0c1a','#d35251'];
 function band(y,w,h){
   c.fillStyle=fillGradient(-w/2,w,metal);c.beginPath();c.roundRect(-w/2,y,w,h,h/2);c.fill();
   c.fillStyle='#fff7c49e';c.fillRect(-w/2+1,y+.45,w-2,.5);
   c.fillStyle='#5c290b9c';c.fillRect(-w/2+1,y+h-.65,w-2,.6);
 }
 let held=null,visible=false,raf=0,last=0,swing=.11,omega=0,stretch=0,vy=0;
 let silk=0,sv=0,tips=0,tv=0,prevY=0,prevSpeed=0,blockUntil=0;
 function draw(){
   c.setTransform(3,0,0,3,300,0);c.clearRect(-100,0,200,180);
   // A wrapped brass collar and a threaded eyelet.
   band(0,11,14);
   for(const x of [-4,4])for(let i=0;i<7;i++)bead(x,1.5+i*1.86,1.12,gold);
   bead(0,7,4.4,gold);bead(0,7,2.85,stone);
   c.translate(0,12);c.rotate(-swing);
   const len=22+stretch;
   c.fillStyle=fillGradient(-2.3,4.6,metal);c.fillRect(-2.3,0,4.6,len);
   for(let i=0;i<len;i+=2.4){
     c.beginPath();c.moveTo(-2.2,i+1);c.lineTo(2.2,i-1);c.strokeStyle='#71360eb3';c.lineWidth=.65;c.stroke();
     c.beginPath();c.moveTo(-2.2,i+1.8);c.lineTo(2.2,i-.2);c.strokeStyle='#fff7c5';c.lineWidth=.55;c.stroke();
   }
   c.translate(0,len);
   bead(0,0,4.1,gold);band(2,9,3);
   bead(0,15,11.9,gold);
   for(let i=0;i<20;i++){
     let a=tau*i/20;
     bead(10.7*Math.sin(a),15+10.7*Math.cos(a),1.75,gold);
   }
   bead(0,15,9.1,gold);bead(0,15,7.55,stone);
   bead(-2.4,11.8,1.25,['#fff','#ffe0ca66']);
   bead(0,28,4.6,gold);
   c.save();c.translate(0,40);c.rotate(swing-silk);
   for(const f of fibers){
     const x=f.u*8,lag=clamp((tips-silk)*f.lag,-.7,.7);
     const dx=f.tip+lag*f.length*.66+Math.sin(f.phase)*.8;
     const y=f.length*(1-.18*lag*lag);
     c.beginPath();c.moveTo(x,-3);
     c.bezierCurveTo(x*1.1,14,x*1.22+lag*8,32,dx,y);
     c.strokeStyle=f.hue;c.lineWidth=f.width;c.stroke();
   }
   c.restore();
   c.fillStyle=fillGradient(-12,24,metal);
   c.beginPath();c.moveTo(-12,41);c.quadraticCurveTo(-10,30,0,29);c.quadraticCurveTo(10,30,12,41);c.closePath();c.fill();
   for(let i=-4;i<=4;i++){
     c.beginPath();c.moveTo(i*1.05,30);c.quadraticCurveTo(i*2.25,34,i*2.45,40);c.strokeStyle='#7c421974';c.lineWidth=.65;c.stroke();
   }
   band(39,25,4);
   for(let i=-6;i<=6;i++)bead(i*1.75,42.8,1.12,gold);
 }
 function wake(){if(visible&&!raf)raf=requestAnimationFrame(step)}
 function step(now){
   raf=0;if(!visible)return;
   const dt=clamp((now-last)*.001,.005,.035),y=cord.getBoundingClientRect().top;
   const speed=clamp((y-prevY)/dt,-1700,1700),kick=clamp(speed-prevSpeed,-500,500);
   prevY=y;prevSpeed=speed;last=now;
   const desired=held?clamp(held.dx/99,-.66,.66):0;
   const extension=held?clamp(held.dy*.77,-9,30):0;
   if(motion.matches){swing=desired;stretch=extension;silk=tips=0;omega=vy=sv=tv=0}
   else{
     if(!held){omega+=kick*.00055;vy-=kick*.083}
     // Gravity and damping on the pendant, with two coupled modes for
     // the flexible silk. Integrate in small substeps even on slow phones.
     const steps=Math.ceil(dt/.006),h=dt/steps;
     for(let i=0;i<steps;i++){
       const force=held?560*(desired-swing)-37*omega:-84*Math.sin(swing)-3.5*omega;
       omega+=force*h;swing=clamp(swing+omega*h,-.72,.72);
       vy+=((extension-stretch)*(held?610:285)-(held?32:14)*vy)*h;
       stretch=clamp(stretch+vy*h,-10,31);
       sv+=(-120*silk-9*sv+36*swing-.36*force)*h;
       silk=clamp(silk+sv*h,-.73,.73);
       tv+=((silk-tips)*150-8*tv)*h;tips=clamp(tips+tv*h,-.83,.83);
     }
   }
   draw();
   if(!motion.matches&&(Math.abs(omega)+Math.abs(vy)+Math.abs(sv)+Math.abs(tv)+Math.abs(stretch-extension)+Math.abs(swing-desired)+Math.abs(tips)+Math.abs(silk)>.012||speed))wake();
 }
 new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;
   if(visible){prevY=cord.getBoundingClientRect().top;prevSpeed=0;last=performance.now();if(!motion.matches)omega+=.94;wake()}
 },{rootMargin:'160px'}).observe(cord);
 addEventListener('scroll',wake,{passive:true});
 new ResizeObserver(wake).observe(paper);
 motion.addEventListener('change',wake);
 for(const handle of [cord,pull]){
 handle.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||held)return;
   handle.setPointerCapture(e.pointerId);
   held={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};wake();
 });
 handle.addEventListener('pointermove',e=>{
   if(held?.id!==e.pointerId)return;
   held.dx=e.clientX-held.x;held.dy=e.clientY-held.y;wake();
 });
 function release(e){
   if(held?.id!==e.pointerId)return;
   const {dx,dy}=held;held=null;wake();
   if(Math.hypot(dx,dy)>8){
     blockUntil=performance.now()+400;
     if(e.type==='pointerup'&&Math.abs(dy)>13)unfold(dy>0);
   }
 }
 for(const t of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(t,release);
 handle.onclick=e=>{
   if(e.detail&&performance.now()<blockUntil)return;
   unfold(plan.inert);omega+=1.2;wake();
 };
 }
 draw();
})();
