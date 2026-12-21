/* Floral scroll effects. Only the small flowers use canvas. The photographic
   layers and falling petals are composited using opacity and transforms. */
(()=>{
 const find=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=x=>Math.min(1,Math.max(0,x));
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const make=(name,host,cls='')=>{const el=document.createElement(name);el.className=cls;host.append(el);return el};
 const between=(a,b)=>a+Math.random()*(b-a);
 const drift=find('.drift'),burstPane=find('.bursts'),river=find('#dusk'),meeting=find('#meeting');
 const left=find('.left-hand'),right=find('.right-hand'),spark=find('.meeting-point'),glow=find('.glint');
 const sky=find('.panorama'),sun=find('.sun'),moon=find('.moon'),lake=find('.horizon');
 const gardens=all('.bouquet'), flowers=[], twoPi=Math.PI*2;

 for(let j=0;j<23;j++){
   const fall=make('i',drift);
   const margin=between(1,22),edge=j%2;
   fall.style.cssText='left:'+(edge?100-margin:margin)+'%;--w:'+between(7,15)+'px;--sway:'+between(-7,7)+'vw;--flip:'+between(2.5,5)+'s;--speed:'+between(9,17)+'s;--lag:-'+between(0,20)+'s;';
   make('b',fall);
 }
 for(const [field,top,bottom] of [['.stars',10,35],['.ripples',71,95]]){
   const parent=find(field);
   for(let i=0;i<48;i++){
     const grain=make('i',parent);
     grain.style.cssText='left:'+between(0,99)+'%;top:'+between(top,bottom)+'%;animation-delay:-'+between(0,5)+'s;animation-duration:'+between(1,3.4)+'s';
   }
 }
 function scatter(x,y,n=7){
   if(reduced.matches||document.hidden||burstPane.childElementCount>40)return;
   for(let i=0;i<n;i++){
     const el=make('b',burstPane);
     el.style.left=x+'px';el.style.top=y+'px';
     const rad=between(0,twoPi),speed=between(30,94),dx=speed*Math.cos(rad),dy=speed*Math.sin(rad)*.72-36;
     const size=between(.48,1.08),spin=between(-280,280);
     const frames=[0,.24,.58,1].map(t=>({
       transform:'translate3d('+(dx*(2*t-t*t))+'px,'+(dy*(2*t-t*t)+t*t*125)+'px,0) rotate('+(spin*t)+'deg) rotateX('+(t*280)+'deg) scale('+(size*(1-.35*t))+')',
       opacity:t===0?0:t===1?0:.95,offset:t
     }));
     el.animate(frames,{duration:between(1300,2100),easing:'ease-out'}).onfinish=()=>el.remove();
   }
 }
 function sprinkle(el,n=9){
   const r=el.getBoundingClientRect();
   if(r.bottom>0&&r.top<innerHeight)scatter(r.left+r.width/2,r.top+r.height/2,n);
 }
 // Light ripples on the lake are centred on the guest’s tap.
 lake.addEventListener('click',e=>{
   if(reduced.matches)return;
   const b=lake.getBoundingClientRect();
   for(let i=0;i<3;i++){
     const ripple=make('div',lake,'water-ring');
     ripple.style.left=(e.clientX-b.left)+'px';ripple.style.top=(e.clientY-b.top)+'px';
     ripple.animate([{transform:'scale(.1)',opacity:0},{transform:'scale(.32)',opacity:.9,offset:.23},{transform:'scale(1.45)',opacity:0}],{duration:1550,delay:i*210}).onfinish=()=>ripple.remove();
   }
 });
 find('#pull').addEventListener('click',()=>{if(find('#pull').ariaExpanded==='true')sprinkle(find('.cord'),7)});
 meeting.addEventListener('click',e=>scatter(e.clientX,e.clientY,14));

 // Petals unfurl in three rings. Their tips and widths open separately;
 // each thread follows a curve from the dark throat to the centre of the rim.
 const cache=[new Map(),new Map()];
 function paint(frame,ivory){
   const bank=cache[+ivory];if(bank.has(frame))return bank.get(frame);
   const open=frame/44;
   const tile=document.createElement('canvas');tile.width=tile.height=180;
   const g=tile.getContext('2d');
   g.translate(90,90);
   function pearl(x,y,size){
     const fill=g.createRadialGradient(x-size*.35,y-size*.5,.2,x,y,size);
     [[0,'#fffef3'],[.32,'#ffe5a0'],[.64,'#d4963c'],[.86,'#885026'],[1,'#ffd692']].forEach(([a,c])=>fill.addColorStop(a,c));
     g.fillStyle=fill;g.beginPath();g.arc(x,y,size,0,twoPi);g.fill();
   }
   for(let tier=0;tier<3;tier++){
     const count=[10,8,6][tier];
     for(let k=0;k<count;k++){
       const phase=smooth(.12*tier+.1*(k%2),.71+.105*tier+.065*(k%2),open);
       const angle=k*twoPi/count+tier*.46+.2*(1-phase);
       const len=(17+phase*(66-tier*19))*(1+.043*Math.sin(k*95.2));
       const width=(7+phase*(24-4.6*tier))*(1+.06*Math.cos(k*7.1));
       g.save();g.rotate(angle);g.translate(0,-2);
       const petal=new Path2D();
       petal.moveTo(0,0);
       petal.bezierCurveTo(-width*.45,-len*.29,-width*1.22,-len*.66,-width*.68,-len*.91);
       petal.bezierCurveTo(-width*.41,-len*1.05,-width*.16,-len*.91,.06*width,-len*.97);
       petal.bezierCurveTo(width*.62,-len*1.11,width*1.08,-len*.75,width*.75,-len*.49);
       petal.quadraticCurveTo(width*.56,-len*.26,0,0);
       const paint=g.createLinearGradient(0,0,0,-len);
       const hues=ivory?['#72412b','#ba7d49','#f3c788','#fff2d1','#d2a26e']:['#651e2a','#9c3440','#da7164','#fbb2a1','#e48273'];
       [0,.38,.67,.88,1].forEach((v,j)=>paint.addColorStop(v,hues[j]));
       g.fillStyle=paint;g.fill(petal);
       g.lineWidth=1.9;g.strokeStyle=ivory?'#926338':'#a23f3a';g.stroke(petal);
       g.save();g.clip(petal);
       for(let j=-12;j<=12;j++){
         const x=j*width/11;
         g.lineWidth=1;g.strokeStyle=j%2?'#fff0bf77':'#70211635';
         g.beginPath();g.moveTo(0,0);
         g.quadraticCurveTo(x*.84+width*.12,-len*.48,x,-len*1.04);
         g.stroke();
       }
       g.restore();
       g.strokeStyle='#ffe8ba';g.lineWidth=1;g.stroke(petal);
       g.restore();
     }
   }
   for(let i=0;i<10;i++){
     const a=i*twoPi/10,r=6+open*8;
     pearl(Math.cos(a)*r,Math.sin(a)*r,2+2.8*open);
   }
   pearl(0,0,5+4.2*open);
   bank.set(frame,tile);return tile;
 }
 for(const garland of gardens){
   const row=[];
   [9,28,50,72,91].forEach((x,i)=>{
     const button=make('button',garland,'bloom');
     button.setAttribute('aria-label','Bloom the flower and scatter petals');
     button.style.left=x+'%';
     const canvas=make('canvas',button);
     canvas.width=canvas.height=180;
     canvas.style.transform='rotate('+(i*57)+'deg)';
     const flower={button,ctx:canvas.getContext('2d'),frame:-1,ivory:i%2===1,delay:Math.abs(2-i)*.065,replay:0};
     row.push(flower);
     button.onclick=()=>{
       if(reduced.matches)return;
       sprinkle(button,12);
       flower.replay=performance.now();
       schedule();
     };
   });
   flowers.push(row);
 }
 function draw(f,v){
   const frame=Math.round(44*clamp(v));
   if(f.frame===frame)return;
   f.frame=frame;f.ctx.clearRect(0,0,180,180);
   f.ctx.drawImage(paint(frame,f.ivory),0,0);
 }

 let tick=0,previous=0,handPos,skyPos,lit=false;
 function schedule(){if(!tick)tick=requestAnimationFrame(frame)}
 function frame(now){
   tick=0;
   const h=innerHeight,still=reduced.matches,dt=Math.min(55,Math.max(8,now-previous));previous=now;
   // Read the geometry before any writes. These are unpinned scroll coordinates.
   const hr=meeting.getBoundingClientRect(),dr=river.getBoundingClientRect();
   const garlandRects=gardens.map(g=>g.getBoundingClientRect());
   const goal=still?1:smooth(.74,.035,hr.top/h);
   const dusk=still ? .5 : smooth(.55,-.32,dr.top/h);
   const follow=1-Math.exp(-dt/64);
   function ease(current,target,onscreen){
     if(still||current===undefined||!onscreen||Math.abs(current-target)<.0008)return target;
     return current+(target-current)*follow;
   }
   const near=hr.bottom>0&&hr.top<h,view=dr.bottom>0&&dr.top<h;
   let pending=false;
   const hands=ease(handPos,goal,near);
   if(handPos!==hands){
     handPos=hands;
     const gap=1-hands;
     left.style.transform='translate('+(-79.55-38*gap)+'%, '+(-53.3+9*gap)+'%) rotate('+(-5*gap)+'deg)';
     right.style.transform='translate('+(-4+43*gap)+'%, '+(-35-21*gap)+'%) rotate('+(-7-6*gap)+'deg)';
     spark.style.opacity=smooth(.90,1,hands);
     glow.style.opacity=smooth(.25,1,hands);
     if(hands>.976&&!lit){
       lit=true;
       if(near&&!still)requestAnimationFrame(()=>sprinkle(spark,20));
     }else if(hands<.65)lit=false;
   }
   const p=ease(skyPos,dusk,view);
   if(skyPos!==p){
     skyPos=p;
     if(!('IntersectionObserver' in window))river.classList.toggle('asleep',!view);
     river.style.setProperty('--night',smooth(.25,.83,p).toFixed(4));
     river.style.setProperty('--amber',Math.pow(Math.sin(Math.PI*p),3).toFixed(4));
     sky.style.transform='translate3d('+(still?0:Math.min(1,Math.max(0,1.55-innerWidth/h))*7*(.5-p))+'%,0,0)';
     sun.style.transform='translate('+(-40+108*p)+'%,'+(20+372*p)+'%)';
     sun.style.opacity=1-smooth(.41,.6,p);
     moon.style.transform='translate('+(-50+p*93)+'%,'+(178*(1-p))+'%)';
     moon.style.opacity=smooth(.57,.84,p);
     drift.style.opacity=(.8-.42*p).toFixed(2);
   }
   garlandRects.forEach((rect,index)=>{
     const y=(rect.top+rect.height/2)/h;
     const progress=still?1:smooth(1.03,.55,y);
     for(const f of flowers[index]){
       if(f.button.disabled!==still)f.button.disabled=still;
       let amount=still?1:clamp((progress-f.delay)/(1-f.delay));
       if(f.replay&&!still){
         const t=(now-f.replay)/1300;
         if(t<1){pending=true;amount=1-smooth(0,.18,t)+smooth(.18,.93,t)}
         else f.replay=0;
       }
       draw(f,amount);
     }
   });
   if(hands!==goal||p!==dusk||pending)schedule();
 }
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule,{passive:true});
 addEventListener('pageshow',schedule);
 reduced.addEventListener('change',schedule);
 document.addEventListener('visibilitychange',()=>{drift.classList.toggle('asleep',document.hidden);if(!document.hidden)schedule()});
 if('ResizeObserver'in window)new ResizeObserver(schedule).observe(document.body);
 if('IntersectionObserver'in window)new IntersectionObserver(([v])=>river.classList.toggle('asleep',!v.isIntersecting)).observe(river);
 schedule();
})();
