(()=>{
 const pond=document.getElementById('livingPond'),c=pond.getContext('2d',{alpha:false});
 const mirror=document.createElement('canvas'),mc=mirror.getContext('2d');mirror.width=172;mirror.height=112;
 const {sin,cos,PI}=Math, tau=2*PI, glints=[];
 let seed=216,clock=0,prior=0,raf=0,visible=false;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<490;i++)glints.push([rand()*400,rand()*600,rand()*tau,rand()*17+2,rand()]);
 function grad(x,y,u,v,...colors){
   const g=c.createLinearGradient(x,y,u,v);colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
 }
 function oval(x,y,w,h,color,r=0){
   c.beginPath();c.ellipse(x,y,w,h,r,0,tau);c.fillStyle=color;c.fill()
 }
 function path(d,fill,line,w=.6){
   const p=new Path2D(d);
   if(fill){c.fillStyle=fill;c.fill(p)}
   if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
 }
 function ring(x,y,r,alpha,ratio=.155){
   c.save();c.globalAlpha*=alpha;c.lineWidth=.85;c.strokeStyle='#ffe6a2';
   c.beginPath();c.ellipse(x,y,r,r*ratio,0,.16,2.77);c.ellipse(x,y,r,r*ratio,0,3.33,6.16);c.stroke();c.restore()
 }
 function wake(x,y,t,r){
   for(let i=0;i<3;i++){const f=((i/3+t*.28)%1+1)%1;ring(x,y,r*(.52+f),.56*(1-f))}
 }
 const basin=pond.parentElement,fleet=document.getElementById('fleet');
 let hulls=[],stroke=null,suppressUntil=0;
 // Positions in the same 400 × 600 water coordinates as the canvas.
 function refresh(){
   hulls=Array.from(fleet.children,(el,i)=>{
     const x=parseFloat(el.style.left)*4,y=parseFloat(el.style.top)*6;
     return {el,x,y,x0:x,y0:y,vx:0,vy:0,roll:0,spin:0,phase:i*2.4,r:el.classList.contains('blank')?36:45}
   });
 }
 new MutationObserver(refresh).observe(fleet,{childList:true});refresh();
 function drift(t,dt){
   for(const b of hulls){
     b.fixed=b.el.classList.contains('away')||b.el.style.visibility==='hidden';
     if(b.fixed){b.vx=b.vy=b.spin=0;continue}
     // A circulating current and smaller eddies. Linear drag relaxes each
     // disturbed boat towards the local flow rather than its starting slot.
     const u=10*sin((b.y-253)*.011)+4*sin(t*.56+b.phase)+3*cos(b.x*.025-t*.3);
     const v=9*sin((200-b.x)*.014)+4*cos(t*.42+b.phase)+2*sin(b.y*.03+t*.5);
     const drag=1-Math.exp(-1.32*dt);
     b.vx+=(u-b.vx)*drag;b.vy+=(v-b.vy)*drag;
     b.spin-=dt*(18*b.roll+5*b.spin);b.roll+=dt*b.spin;
     b.x+=dt*b.vx;b.y+=dt*b.vy;
   }
   // Resolve contact in an elliptical footprint, sharing the impulse.
   for(let pass=0;pass<3;pass++){
     for(let i=0;i<hulls.length;i++){
       const a=hulls[i];
       for(let j=i+1;j<hulls.length;j++){
         const b=hulls[j],dx=b.x-a.x,dy=(b.y-a.y)*1.15,d=Math.hypot(dx,dy)||.001;
         const gap=a.r+b.r+5-d;
         if(gap<=0||a.fixed&&b.fixed)continue;
         const nx=dx/d,ny=dy/d,share=a.fixed||b.fixed?1:.5;
         const impulse=Math.max(0,1.23*((a.vx-b.vx)*nx+(a.vy-b.vy)*ny))*share;
         for(const h of [a,b]){
           if(h.fixed)continue;
           const s=h===a?-1:1;
           h.x+=s*gap*share*nx;h.y+=s*gap*share*ny/1.15;
           h.vx+=s*impulse*nx;h.vy+=s*impulse*ny;h.spin+=s*impulse*.28*nx;
         }
       }
     }
     for(const b of hulls){
       if(b.fixed)continue;
       for(const [axis,lo,hi] of [['x',b.r+17,383-b.r],['y',114,357]]){
         const speed='v'+axis;
         if(b[axis]<lo){b[axis]=lo;b[speed]=Math.abs(b[speed])*.34}
         if(b[axis]>hi){b[axis]=hi;b[speed]=-Math.abs(b[speed])*.34}
         if(!pass)b[speed]+=dt*1.3*(Math.max(0,lo+30-b[axis])-Math.max(0,b[axis]-hi+30));
       }
     }
   }
   const px=pond.width/400/Math.min(devicePixelRatio,2.5);
   for(const b of hulls){
     if(b.fixed)continue;
     const tilt=2.1*sin(t*1.85+b.phase)+Math.min(8,Math.max(-8,b.roll+b.vx*.047));
     b.el.style.transform='translate3d('+((b.x-b.x0)*px)+'px,'+((b.y-b.y0+1.6*sin(t*2+b.phase))*px)+'px,0) rotate('+tilt+'deg)';
   }
 }
 // A damped height field lets crossing wave fronts interfere. Perspective
 // compresses the vertical component in the rendered reflection.
 const W=200,H=400,layer=document.createElement('canvas');
 layer.width=W;layer.height=H;
 const ctx=layer.getContext('2d'),light=ctx.createImageData(W,H),rgba=light.data;
 let field=new Float32Array(W*H),prev=new Float32Array(W*H),until=-1,stepTime=0;
 function touch(x,y,power=1){
   if(motion.matches)return;
   if(clock>until){field.fill(0);prev.fill(0);stepTime=clock}
   until=clock+2.5;
   const cx=x/2,cy=y/1.5;
   for(let j=Math.max(1,Math.floor(cy)-6);j<=Math.min(H-2,cy+6);j++)
     for(let i=Math.max(1,Math.floor(cx)-6);i<=Math.min(W-2,cx+6);i++){
       const d=((i-cx)**2+(j-cy)**2)/7;
       field[j*W+i]-=Math.exp(-d)*(1-d*.65)*power;
     }
 }
 function reflect(t){
   if(t>until)return;
   while(stepTime+1/60<=t){
     stepTime+=1/60;
     for(let j=1;j<H-1;j++){
       for(let i=j*W+1;i<(j+1)*W-1;i++){
         const h=field[i];
         prev[i]=h+.956*(h-prev[i])+.414*(field[i-1]+field[i+1]+field[i-W]+field[i+W]-4*h);
       }
     }
     const old=prev;prev=field;field=old;
   }
   const fade=Math.min(1,(until-t)*2);
   for(let i=W;i<W*(H-1);i++){
     const slope=field[i+W]-field[i-W]+.32*(field[i+1]-field[i-1]),k=i*4;
     rgba[k]=slope>0?255:0;rgba[k+1]=slope>0?229:12;rgba[k+2]=slope>0?170:21;
     rgba[k+3]=Math.min(155,Math.abs(slope)*256)*fade;
   }
   ctx.putImageData(light,0,0);c.drawImage(layer,0,0,400,600)
 }
 function push(x,y,dx,dy,speed){
   if(motion.matches)return;
   const len=Math.hypot(dx,dy)||1;
   for(const b of hulls){
     if(b.el.classList.contains('away'))continue;
     const rx=b.x-x,ry=b.y-y,d=Math.hypot(rx,ry);
     if(d>126)continue;
     const force=(1-d/126)**2*(dx||dy?len*(.78+Math.min(1.8,speed/300)):38);
     const nx=rx/Math.max(12,d),ny=ry/Math.max(12,d);
     b.vx+=force*(nx+.48*dx/len);b.vy+=force*(ny+.48*dy/len);
     const limit=Math.max(1,Math.hypot(b.vx,b.vy)/114);
     b.vx/=limit;b.vy/=limit;b.spin=Math.max(-60,Math.min(60,b.spin+force*(nx+.4*dx/len)));
   }
 }
 function pos(e){
   const r=pond.getBoundingClientRect();
   return {x:(e.clientX-r.left)*400/r.width,y:(e.clientY-r.top)*600/r.height,time:performance.now()}
 }
 function start(e,down){
   const p=pos(e);stroke={...p,down,travel:0};
   if(down){
     suppressUntil=0;touch(p.x,p.y);
     if(!e.target.closest('.vessel'))push(p.x,p.y,0,0,0);
   }
 }
 function sweep(p){
   const s=stroke,dx=p.x-s.x,dy=p.y-s.y,len=Math.hypot(dx,dy);
   if(len<1)return;
   const speed=len*1000/Math.max(8,p.time-s.time),steps=Math.ceil(len/5);
   s.travel+=len;if(s.down&&s.travel>8)suppressUntil=performance.now()+500;
   for(let j=1;j<=steps;j++){
     const x=s.x+j*dx/steps,y=s.y+j*dy/steps;
     touch(x,y,Math.min(1,len/steps/5)*(.54+Math.min(.52,speed/1100)));
     push(x,y,dx/steps,dy/steps,speed);
   }
   Object.assign(s,p);
 }
 basin.addEventListener('click',e=>{
   if(e.detail&&performance.now()<suppressUntil){e.preventDefault();e.stopPropagation()}
 },true);
 basin.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch')return;
   start(e,true);
 });
 basin.addEventListener('pointermove',e=>{
   if(e.pointerType==='touch')return;
   if(!stroke)start(e,false);else sweep(pos(e))
 });
 for(const event of ['pointerup','pointerleave','pointercancel'])basin.addEventListener(event,e=>{
   if(e.pointerType!=='touch')stroke=null;
 });
 // Leave quick vertical strokes to native scrolling. Once a water stroke
 // begins, allow it to turn in any direction until the finger lifts.
 basin.addEventListener('touchstart',e=>{
   if(e.touches.length===1)start(e.touches[0],true);else stroke=null
 },{passive:true});
 basin.addEventListener('touchmove',e=>{
   if(!stroke||e.touches.length!==1||!e.cancelable){stroke=null;return}
   const p=pos(e.touches[0]);
   if(!stroke.stirring&&p.time-stroke.time<145&&Math.abs(p.y-stroke.y)>1.2*Math.abs(p.x-stroke.x)){
     stroke=null;return
   }
   e.preventDefault();stroke.stirring=true;sweep(p)
 },{passive:false});
 for(const event of ['touchend','touchcancel'])basin.addEventListener(event,()=>{stroke=null},{passive:true});
 document.getElementById('pond').addEventListener('splash',()=>touch(200,145));
 const scene=new Image();
 scene.onload=()=>{if(visible)water(clock)};
 const waterLoader=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){scene.src="art/moonwater.webp";waterLoader.disconnect()}},{rootMargin:"700px"});waterLoader.observe(pond);
 const plants=[[14,153,.47,-.22],[382,201,.49,.33],[18,281,.97,-.42],[377,323,.94,.53],[364,429,.65,.34],[24,465,.7,-.53],[354,557,1.95,.26],[44,534,1.92,-.25]];
 // Render silk stitches once per petal, then project separate petals
 // around the receptacle as each ring opens.
 function petalTile(layer){
   const tile=document.createElement('canvas');tile.width=144;tile.height=216;
   const p=tile.getContext('2d');p.translate(72,210);p.scale(2,2);
   p.beginPath();p.moveTo(0,0);p.bezierCurveTo(-42,-15,-34,-67,-1,-102);
   p.bezierCurveTo(17,-72,53,-28,0,0);p.closePath();
   const tint=p.createLinearGradient(-22,-18,19,-87);
   const colors=[['#752435','#b44149','#e37972','#ffbd83'],['#882835','#e46160','#f5997d','#ffdbc2'],['#a13541','#d95360','#f5a890','#ffdf97']][layer];
   colors.forEach((color,i)=>tint.addColorStop(i/3,color));p.fillStyle=tint;p.fill();p.strokeStyle='#ffce78';p.lineWidth=1.5;p.stroke();p.clip();
   for(let i=-36;i<=36;i++){
     const a=i/36;
     p.strokeStyle=i%2?'#ffdba075':'#7c192c4a';p.lineWidth=.5+rand()*.8;p.beginPath();p.moveTo(a*3,0);
     p.bezierCurveTo(a*46,-24,a*28,-66,-1+a,-102);p.stroke()
   }
   for(let j=0;j<730;j++){
     const x=rand()*68-34,y=-rand()*100;
     p.fillStyle=rand()>.5?'#fff3c885':'#b2343844';p.fillRect(x,y,.5,rand()*3)
   }
   return tile;
 }
 const petals=[0,1,2].map(petalTile);
 function lotus(x,y,s,t,index,tilt){
   const px=x+1.7*sin(t*.68+index),py=y+1.65*cos(t*.9+index);
   c.save();c.translate(px,py);c.scale(s,s);c.rotate(tilt+.055*sin(t*.87+index));
   const bloom=.52+.46*sin(t*.56+index*1.43);
   const open=index<2?.1*bloom:.24+.76*bloom;
   function petal(angle,h,w,level,baseX,baseY){
     c.save();c.translate(baseX,baseY);c.rotate(angle);
     c.drawImage(petals[level],-w/2,-h,w,h*1.03);c.restore()
   }
   for(let j=-3;j<=3;j++){
     let d=Math.abs(j);
     petal(j*(.14+.29*open),27-d*.86+1.5*cos(j*3.4),16+d,0,j*1.26,-1);
   }
   for(let j=-2;j<=2;j++)petal(j*(.31+.56*open),20+Math.abs(j)*1.4,15,1,j*2,-2);
   oval(0,-6,7.1,3.9,'#8b4220');
   for(let j=0;j<48;j++){
     const a=j*2.4,r=6.65*Math.sqrt(j/48);
     oval(cos(a)*r,-6+sin(a)*r*.52,.67,.78,j%3?'#ebb540':'#fff3a8');
   }
   for(let j=-2;j<=2;j++){
     const d=Math.abs(j);
     petal(j*(.38+.47*open),15+3*d-11*open,14+d,2,j*2,2);
   }
   c.restore()
 }
 const birdScale=1.35;
 function swan(x,y,side,t,tilt){
   const wing=sin(t*1.7)*1.8,nod=tilt*12;
   c.save();c.translate(x,y);c.scale(side,1);
   const ivory=grad(0,-24,0,6,'#fff8dc','#fffdf6','#e6cda8','#9c805c');
   // A flexible neck connects the moving head to the breast.
   function neck(width,color,dx){
     c.beginPath();c.moveTo(15+dx,-4);
     c.bezierCurveTo(30+dx,-15,6+dx,-37+nod,17+dx,-45+nod);
     c.bezierCurveTo(23+dx,-51+nod,31+dx,-47+nod,33+dx,-42+nod);
     c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke()
   }
   neck(10,'#b68955',0);neck(8.8,grad(10,0,29,0,'#ffe9b9','#fffef8','#e2c997'),0);neck(1.1,'#fffbe4',-2.2);
   for(let j=-4;j<=4;j++)neck(.28,j%2?'#fffde97f':'#92643d55',j*.78);
   c.save();c.translate(33,-42+nod);c.rotate(.39+tilt*.54);
   oval(-1,-1,6.4,4.9,'#fff1d7',.2);path('M2 -2L13 2Q15 5 4 4Z','#e59030','#8c492a');
   path('M1 -3L6 -1L4 4L2 1Z','#34211b');oval(.5,-2,1.25,1.25,'#211815');oval(.2,-2.4,.4,.4,'#fff');c.restore();
   path('M-35 -15Q-18 -8 -8 -12Q10 -22 20 -13Q31 5 6 5Q-21 7 -35 -15Z',ivory,'#ebc483');
   c.save();c.translate(9,-3);c.rotate(wing*.025);
   for(let i=0;i<9;i++){
     c.save();c.rotate(i*(-.057+.003*sin(t*1.7+i*.2)));c.scale(1-i*.045,1);
     path('M0 0Q-19 2 -42 -22Q-33 -16 -25 -18Q-8 -18 0 0Z',grad(0,-20,0,0,'#fffbe8','#ffefd1','#d5b189'),'#c9a16c',.55);
     path('M-4 -2Q-15 -6 -33 -17',null,'#fffdf3',.8);
     for(let j=1;j<13;j++){
       const a=j/13;
       c.beginPath();c.moveTo(-30*a,-14*a*a-2*a);
       c.quadraticCurveTo(-34*a-2,-14*a*a-2*a,-33*a-5,-15*a*a-2*a-1.4);
       c.strokeStyle=j%2?'#bd8b4c9e':'#fffddd';c.lineWidth=.36;c.stroke()
     }
     c.restore()
   }
   c.restore();c.restore();
 }
 function water(t){
   c.fillStyle='#04172a';c.fillRect(0,0,400,600);
   if(scene.naturalWidth)c.drawImage(scene,0,0,400,600);
   // Short, wind-driven highlights move across the dark water.
   for(const [x,y,a,len,bright] of glints){
     const phase=t*1.45+a+y*.074;
     const xx=x+sin(phase)*7,yy=y+cos(phase)*1.35;
     const flash=Math.pow(.5+.5*sin(phase),3);
     c.globalAlpha=(.022+.47*flash)*bright;
     oval(xx,yy,(len*.9+1)*(.55+flash),.13+bright*.32,bright>.76?'#ffc664':'#56afa9',.025*sin(phase));
   }
   c.globalAlpha=1;
   const pairX=200+9*sin(t*.41),pairY=507+5*sin(t*.57),separation=45*birdScale+6*(1-cos(t*.67));
   // All surface effects share the water plane, including the boats' wakes.
   reflect(t);
   for(const b of hulls){
     if(b.fixed||b.el.classList.contains('away'))continue;
     for(const offset of [0,.5]){
       const phase=(t/3.6+b.phase+offset)%1;
       ring(b.x,b.y+20+1.6*sin(t*2+b.phase),b.r*(.67+.65*phase),.43*(1-phase),.15);
     }
   }
   for(const side of [1,-1]){
     const x=pairX-side*separation,y=pairY+side*1.7*sin(t*.67);
     wake(x,y+3*birdScale,t+side*2,40*birdScale);
   }
   plants.forEach(([x,y,s],i)=>wake(x,y+4*s,t+i,17*s));
   for(let j=0;j<45;j++){
     c.globalAlpha=.38*(.5+.5*sin(t*2.7+j*1.6));oval(pairX+cos(j*2.18+t*.48)*35,pairY+10+j*1.29,3+2.8*sin(t+j*1.2),.42,'#ffe893')
   }
   c.globalAlpha=1;
   for(const side of [1,-1]){
     const x=pairX-side*separation,y=pairY+side*1.7*sin(t*.67);
     c.save();c.translate(x,y);c.scale(birdScale,birdScale);c.translate(-x,-y);
     oval(x,y+3,34,4,'#0006');
     swan(x,y,side,t+side,.49-.46*cos(t*.67)+.1*sin(t*1.21+side));
     // Mirror the current articulated bird in broken bands under its wake.
     const k=pond.width/400;mc.drawImage(pond,(x-43*birdScale)*k,(y-51*birdScale)*k,86*k*birdScale,56*k*birdScale,0,0,172,112);
     for(let j=0;j<26;j++){
       c.globalAlpha=.39*Math.pow(1-j/26,1.9);
       c.drawImage(mirror,0,(54-j*1.9)*2,172,2.9,x-43+3.5*sin(j*1.53+t*2.4)+1.25*cos(j*5-t),y+6+j*1.39,86,1.24);
     }
     c.restore();
   }
   for(let i=0;i<plants.length;i++){
     const [x,y,s,tilt]=plants[i];
     const baseX=x+(x<200?-12:11);
     path('M'+baseX+' '+(y+21*s)+' Q'+x+' '+(y+11*s)+' '+(x+1.7*sin(t*.68+i))+' '+y,null,'#a99849',1.45);
     lotus(x,y,s,t,i,tilt)
   }

 }
 let painted=-1;
 function frame(now){
   raf=0;if(!visible)return;
   if(!motion.matches&&prior){
     const dt=Math.min(.06,(now-prior)/1000);clock+=dt;drift(clock,dt)
   }
   prior=now;
   if(clock-painted>=.031||!now||motion.matches){
     painted=clock;
     if(motion.matches)for(const b of hulls)b.el.style.transform="";
     water(clock);
   }
   if(!motion.matches)raf=requestAnimationFrame(frame)
 }
 function restart(){cancelAnimationFrame(raf);prior=0;frame(0)}
 new ResizeObserver(()=>{
   const w=Math.min(1200,Math.ceil(pond.clientWidth*Math.min(devicePixelRatio,2.5)));
   pond.width=w;pond.height=Math.round(w*1.5);c.setTransform(w/400,0,0,w/400,0,0);restart()
 }).observe(pond);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;restart()},{rootMargin:'150px'}).observe(pond);
 motion.addEventListener('change',restart);
})();
