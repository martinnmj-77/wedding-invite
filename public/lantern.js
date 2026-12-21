(()=>{
 const button=document.querySelector('#launch'),line=document.querySelector('.blessing'),original=line.textContent;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const {sin,cos,PI,max,min}=Math, tau=2*PI;
 const smooth=x=>{x=max(0,min(x,1));return x*x*(3-2*x)};
 function stops(g,colors){colors.forEach(([at,c])=>g.addColorStop(at,c));return g}
 function light(c,x,y,r,alpha){
   const g=stops(c.createRadialGradient(x,y,0,x,y,r),[[0,'#fffcc3'],[.18,'#ffbe42da'],[.45,'#ff832590'],[1,'#fd551000']]);
   c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
 }
 // A spun paper shell. Rings are joined by bamboo ribs, with the closer
 // half of the open lower hoop drawn in front of the flame.
 function lantern(c,x,y,r,pitch,yaw,roll,t,grain){
   const cp=cos(pitch),sp=sin(pitch),flame=1+.045*sin(t*12)+.025*sin(t*27);
   const ring=(a,h,w)=>{
     const X=w*sin(a),Z=w*cos(a),scale=5/(5-Z*cp-h*sp);
     return [scale*X,scale*(h*cp-Z*sp)]
   };
   const path=(points,fill,stroke,width)=>{
     c.beginPath();for(const p of points)c.lineTo(...p);
     if(fill){c.closePath();c.fillStyle=fill;c.fill()}
     if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
   };
   const arc=(h,w,start,end,n=36)=>Array.from({length:n+1},(_,i)=>ring(start+(end-start)*i/n,h,w));
   const profile=[[-1.36,.7],[-1.33,.82],[-1.23,.95],[-1.1,.99],[-.84,1],[-.35,.99],[.2,.955],[.72,.86],[1.05,.745],[1.22,.615],[1.26,.58]];
   c.save();c.translate(x,y);c.rotate(roll);c.scale(r,r);
   light(c,0,.35,2.4,.5*flame);
   // Tangent outline of the projected rings, including the far edge
   // when the camera looks down on the cap or up through the hoop.
   const points=profile.flatMap(([h,w])=>arc(h,w,0,tau,grain?64:24)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
   function chain(list){
     const edge=[];
     for(const p of list){
       while(edge.length>=2){
         const a=edge[edge.length-2],b=edge[edge.length-1];
         if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break;
         edge.pop()
       }
       edge.push(p)
     }
     return edge
   }
   const shape=new Path2D();
   for(const p of [...chain(points),...chain(points.reverse())])shape.lineTo(...p);
   shape.closePath();
   const paper=stops(c.createRadialGradient(.035*sin(t*3),1.04,.08,0,.65,2.45),[[0,'#fffde0'],[.16,'#fff5a9'],[.38,'#ffc44c'],[.63,'#f8892a'],[.86,'#db4315'],[1,'#a52b14']]);
   c.fillStyle=paper;c.fill(shape);
   c.save();c.clip(shape);
   const edge=stops(c.createLinearGradient(-1,0,1,0),[[0,'#6b13058c'],[.2,'#b4310810'],[.55,'#ffed9f24'],[.76,'#ef741000'],[1,'#6f1407a1']]);
   c.fillStyle=edge;c.fillRect(-1.2,-2.2,2.4,4.4);
   if(grain){
     c.save();c.translate(yaw,0);c.scale(.002,.002);c.fillStyle=grain;c.fillRect(-1500,-1200,3000,2400);c.restore();
     for(let n=0;n<52;n++){
       const h=-1.28+n*.048;
       const j=profile.findIndex(p=>p[0]>h),[a,u]=profile[j-1],[b,v]=profile[j];
       const w=u+(v-u)*(h-a)/(b-a);
       path(arc(h,w,-1.52,1.52),null,n%2?'#9b310519':'#fffac22b',.003);
     }
   }
   for(let n=-6;n<=6;n++){
     const a=yaw+(n+.5)*tau/14;if(Math.abs(a)>1.51)continue;
     const seam=profile.map(([h,w])=>ring(a,h,w));
     path(seam,null,'#902e0b45',.012);
     path(seam.map(([x,y])=>[x+.007,y]),null,'#fff8bc7a',.004);
   }
   if(grain){
     // A gilded lotus printed onto the turning paper.
     const project=(u,v)=>ring(yaw+u,v,.97-.07*v);
     const petal=(angle,len)=>{
       const pts=[];
       for(let j=0;j<=40;j++){
         const a=tau*j/40,l=len*(1-cos(a))*.5,w=.10*sin(a)*(.5+.5*Math.abs(sin(a)));
         pts.push(project(l*sin(angle)+w*cos(angle),.32-l*cos(angle)+w*sin(angle)));
       }
       path(pts,'#ffe69240','#a84918b0',.012);path(pts.map(([x,y])=>[x,y-.006]),null,'#fff9b3',.005)
     };
     for(const n of [-3,3,-2,2,-1,1,0])petal(n*.44,.68-Math.abs(n)*.075);
     for(const side of [-1,1]){
       let pts=[];for(let j=0;j<=30;j++){let u=j/30;pts.push(project(side*(.02+.64*u),.35+.052*sin(u*PI)))}
       path(pts,null,'#b65a20aa',.009)
     }
     for(const [h,w] of [[-1.1,.99],[-1.065,.991],[.92,.79],[.954,.778]]){
       path(arc(h,w,-1.5,1.5),null,'#9b451c96',.018);path(arc(h-.009,w,-1.5,1.5),null,'#ffef91',.008)
     }
   }
   c.restore();
   if(sp<-.272){
     const cap=stops(c.createLinearGradient(0,-1.7,0,-.89),[[0,'#b73b15'],[1,'#ff9837']]);
     path(arc(-1.36,.7,0,tau),cap,'#ac401b',.012)
   }
   const hoop=arc(1.26,.58,0,tau,64);
   if(sp>.252){
     c.save();c.globalAlpha*=smooth((sp-.252)/.14);
     path(hoop,'#ffba3a','#99441e',.02);
     const center=ring(0,1.26,0);
     for(let a of [yaw+.45,yaw+2])path([ring(a,1.26,.58),ring(a+PI,1.26,.58)],null,'#923912',.012);
     light(c,...center,.78,.78*flame);
     c.beginPath();for(const p of hoop)c.lineTo(...p);c.closePath();c.clip();c.translate(...center);
     c.fillStyle='#aa4317';c.fillRect(-.115,-.01,.23,.057);
     c.scale(1,flame);c.beginPath();c.moveTo(0,.01);c.bezierCurveTo(-.2,-.035,.02,-.17,.025*sin(t*8),-.31);c.bezierCurveTo(.035,-.19,.18,-.03,0,.01);c.fillStyle='#ffffeb';c.fill();c.restore();
   }
   path(arc(1.26,.58,-1.46,1.46),null,'#b45424',.022);
   path(arc(1.25,.58,-1.46,1.46),null,'#fff5ac',.009);
   c.restore()
 }
 let running=false;
 button.onclick=()=>{
   if(running)return;
   running=true;button.setAttribute('aria-pressed','true');line.textContent='Thank you for wishing us well.';
   const scene=document.createElement('canvas');scene.className='lanternSky';scene.setAttribute('aria-hidden','true');document.body.append(scene);
   const c=scene.getContext('2d'),start=performance.now();
   let id,timer;
   function finish(){
     cancelAnimationFrame(id);clearTimeout(timer);scene.remove();running=false;
     button.setAttribute('aria-pressed','false');line.textContent=original;
     reduce.removeEventListener('change',finish);document.removeEventListener('visibilitychange',finish);
     window.removeEventListener('pagehide',finish)
   }
   reduce.addEventListener('change',finish);document.addEventListener('visibilitychange',finish);window.addEventListener('pagehide',finish);
   const paper=document.createElement('canvas');paper.width=paper.height=384;
   const p=paper.getContext('2d');
   for(let j=0;j<29000;j++){
     p.fillStyle=j%2?'#6a1c0814':'#fffae820';p.fillRect(Math.random()*384,Math.random()*384,Math.random()*3+.5,1)
   }
   const grain=c.createPattern(paper,'repeat');
   const distant=document.createElement('canvas');distant.width=distant.height=188;
   lantern(distant.getContext('2d'),94,87,38,.48,0,0,0,null);
   function draw(now){
     const w=innerWidth,h=innerHeight,d=min(devicePixelRatio||1,2,Math.sqrt(1550000/(w*h)));
     if(scene.width!==Math.round(w*d)||scene.height!==Math.round(h*d)){scene.width=Math.round(w*d);scene.height=Math.round(h*d)}
     c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
     const t=(now-start)/1000;
     if(reduce.matches){
       for(let x of [.13,.87])c.drawImage(distant,w*x-w*.12,h*.12,w*.24,w*.24);
       timer=setTimeout(finish,2800);return
     }
     if(t>=6.8){finish();return}
     const fade=smooth(t/.6)*smooth((6.8-t)/1.2);
     c.globalAlpha=fade*.73;c.fillStyle='#041425';c.fillRect(0,0,w,h);
     c.globalAlpha=fade;
     for(let i=0;i<21;i++){
       const u=(t-(i*1.31%3.1))/(4+i%5*.46),size=min(w,h)*(.085+i%6*.039);
       const x=w*((i*.618+.08)%1+.038*sin(i*7+t*.79)),y=h*(1.2-u*1.46);
       c.drawImage(distant,x-size/2,y-size/2,size,size)
     }
     for(let i=0;i<72;i++){
       const x=w*((i*.619)%1)+sin(i+t)*14,y=h*(1-((t*.18+i*.37)%1));
       light(c,x,y,2+3*(1+sin(t*2+i)),.78)
     }
     // The lantern climbs past eye level and catches a breeze away from the viewer.
     const u=min(1,t/5.9),near=max(.72*w,.505*h),far=min(w,h)*.032;
     const r=far+(near-far)*(.42+.58*smooth(u/.43))*(1-smooth((u-.44)/.53));
     const y=h*(1.09-1.26*u)+near*.83*(1-smooth(u/.49));
     const x=w*(.5+.04*sin(u*8)+.13*smooth((u-.58)/.4));
     c.globalAlpha=1;
     lantern(c,x,y,r,-.36+.99*smooth(u/.8),-.56+1.08*u,.093*sin(t*1.52-.9),t,grain);
     id=requestAnimationFrame(draw)
   }
   id=requestAnimationFrame(draw);
 };
})();
