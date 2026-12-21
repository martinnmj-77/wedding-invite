(()=>{
 const wings=[...document.querySelectorAll('.wings>div')],portrait=matchMedia('(max-aspect-ratio:1/1)'),cinema=matchMedia('(min-aspect-ratio:21/10)');
 const {sin,cos,PI}=Math;
 const smooth=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)};
 function tile(w,h){
   const el=document.createElement('canvas');el.width=w;el.height=h;
   return el.getContext('2d')
 }
 let painters=[],version=0,visible=false,frame=0,elapsed=0,last=0;
 function mount(c,wing,x,y,W,H){
   const k=cinema.matches?1.12:1;
   c.canvas.style.cssText='position:absolute;pointer-events:none;left:'+100*x/W+'%;top:'+(50+(100*y/H-50)*k)+'%;width:'+100*c.canvas.width/W+'%;height:'+100*c.canvas.height/H*k+'%';
   wings[wing].append(c.canvas)
 }
 // Each bird is sampled from its own embroidery in inward-facing coordinates.
 function bird(src,side,m){
   const W=src.width,H=src.height,w=m?111:140,h=m?130:175,X=m?55:240,Y=m?1172:456;
   const orig=tile(w,h),out=tile(w,h);
   if(side){orig.translate(w,0);orig.scale(-1,1)}
   orig.drawImage(src,side?W-X-w:X,Y,w,h,0,0,w,h);
   const original=orig.getImageData(0,0,w,h),raw=original.data,result=out.createImageData(w,h);
   const cloth=tile(w,h);
   cloth.drawImage(src,side?W-X-w*2-5:X+w+5,Y,w,h,0,0,w,h);
   const linen=cloth.getImageData(0,0,w,h).data;
   // Restrict the moving joints to the crest, head and upper neck.
   const mask=tile(w,h),outline=new Path2D(m?
     'M12 46 Q17 10 43 9 Q74 6 59 31 L58 42 Q72 42 79 56 Q91 60 92 73 Q80 66 71 68 C46 69 49 82 61 90 Q86 107 91 120 L43 120 Q49 111 39 101 Q17 66 42 49 L42 52 Z':
     'M9 73 Q4 23 42 17 Q86 12 73 34 Q64 48 70 58 Q91 57 102 74 Q118 81 122 98 Q107 88 94 91 C59 96 60 119 77 130 Q93 142 97 159 L46 148 Q22 99 52 74 Z');
   mask.fill(outline);mask.lineWidth=3;mask.stroke(outline);
   const alpha=mask.getImageData(0,0,w,h).data;
   const pivotX=m?39:51,pivotY=m?76:102,root=m?117:147;
   mount(out,side,side?W-X-w:X,Y,W,H);
   const beats=side?[[1.6,.75,.32,.22],[4.7,-.58,.56,.8],[7.35,.86,.42,.38],[8.65,.28,.27,.15],[12,-.55,.8,.6]]:[[.22,-.42,.36,.53],[2.8,.94,.5,.39],[4.3,.39,.28,.15],[6.1,-.76,.72,.83],[10,.65,.51,.32]];
   painters.push(t=>{
     const phase=side?t%14.8:t%12.4;
     let nod=0;
     for(const [at,depth,dur,hold] of beats)nod+=depth*(smooth((phase-at)/dur)-smooth((phase-at-dur-hold)/(dur*1.32)));
     const angle=.225*nod+.028*sin(t*1.82+side*3)+.014*sin(t*3.4);
     const reach=(m?7:9)*nod+2.3*sin(t*1.41+side*2),rise=(m?3:4)*nod+1.1*sin(t*2.08+side*4);
     const dst=result.data;
     for(let y=0;y<h;y++){
       const neck=smooth((root-y)/(root-pivotY)),bend=smooth((pivotY+17-y)/24);
       const a=angle*bend,ca=cos(a),sa=sin(a),dy=y-pivotY-rise*neck;
       let sx=pivotX+(-pivotX-reach*neck)*ca+dy*sa,sy=pivotY+dy*ca+(pivotX+reach*neck)*sa;
       for(let x=0;x<w;x++,sx+=ca,sy-=sa){
         const k=(y*w+x)*4,idx=side?(y*w+w-1-x)*4:k;
         dst[idx+3]=255;
         if(!neck||sx<0||sx>=w-1||sy<0||sy>=h-1){
           dst[idx]=raw[k];dst[idx+1]=raw[k+1];dst[idx+2]=raw[k+2];continue
         }
         const u=sx|0,v=sy|0,fx=sx-u,fy=sy-v,p=(u+v*w)*4,r=p+4*w;
         const sample=(data,j)=>(data[p+j]*(1-fx)+data[p+j+4]*fx)*(1-fy)+(data[r+j]*(1-fx)+data[r+j+4]*fx)*fy;
         const opacity=sample(alpha,3)/255,clear=alpha[k+3]/255*smooth(neck*7);
         for(let j=0;j<3;j++){
           const base=raw[k+j]*(1-clear)+(linen[k+j]-(m?6:2))*clear;
           dst[idx+j]=base+(sample(raw,j)-base)*opacity;
         }
       }
     }
     out.putImageData(result,0,0)
   })
 }
 function lake(src,m){
   const W=src.width,H=src.height,Y=m?1152:431,X=m?200:480,top=m?323:407,w=m?540:720,h=H-Y-top;
   const base=tile(w,h),water=tile(w,h),hull=tile(140,78);
   const bx=(m?470:775)-X,by=(m?340:410)-top;
   base.drawImage(src,X,Y+top,w,h,0,0,w,h);
   // Keep the cutouts between the posts transparent.
   const shape=new Path2D(m?
     'M11 36 Q22 44 44 46 L44 26 H39 L52 14 H57 V11 H61 V14 H92 V11 H96 V14 H104 L112 26 H108 V47 Q126 46 132 41 Q123 60 72 58 Q19 60 11 36 M47 46 H59 V33 Q52 20 47 33 Z M62 46 H73 Q75 40 78 40 V32 Q71 21 62 33 Z M80 40 H92 V32 Q85 21 80 33 Z M94 40 H102 L101 46 H105 V33 Q99 21 94 33 Z':
     'M8 32 L42 45 V23 H35 L43 6 L48 10 H108 V7 H113 V10 L123 23 H116 V45 Q128 44 134 39 L117 55 H28 Z M44 43 H50 V26 H44 Z M54 46 H57 V41 H63 V39 H70 V45 H72 L77 40 V27 H54 Z M80 40 L90 41 V28 H80 Z M93 40 H101 V28 H93 Z M105 39 L112 41 V28 H105 Z');
   hull.save();hull.clip(shape,'evenodd');hull.drawImage(base.canvas,bx,by,140,78,0,0,140,78);hull.restore();
   // Continue adjacent woven reflections through the original boat mooring.
   const still=tile(w,h);still.drawImage(base.canvas,0,0);
   const line=m?57:55;
   for(let j=m?9:5;j<h-by;j++){
     const left=m?Math.max(6,34-(j-22)*2):4;
     const lower=m&&j>=43;
     const shift=m?137:151;
     for(let x=left;x<139;x++){
       const f=Math.min(1,(x-left)/4,(139-x)/5);
       base.globalAlpha=f;
       const sx=lower?bx-31+Math.abs((x+13)%66-33):bx+x-shift;
       base.drawImage(still.canvas,sx,by+j,1,1,bx+x,by+j,1,1)
     }
     if(m&&j>88)break
   }
   base.globalAlpha=1;
   const boundary=new Path2D(m?
    'M23 5 L505 3 L520 25 L481 38 L462 57 L482 81 L458 89 L445 79 L440 87 L417 83 L423 100 L407 123 L376 133 L337 157 L283 176 L257 143 L243 134 L234 104 L209 120 L202 144 L171 115 L186 102 L174 97 L182 83 L165 88 L146 63 L123 75 L91 65 L83 59 L61 40 L82 46 L48 18 Z':
    'M30 4 H684 L676 26 L658 34 L677 56 L645 62 L604 81 L590 103 H148 L123 83 L99 72 L72 54 L50 41 Z');
   const halves=[0,1].map(side=>{
     const c=tile(w,h);mount(c,side,X,Y+top,W,H);return c
   });
   const glints=Array.from({length:112},(_,i)=>[w*(.5+.46*sin(i*34.271)),h*((i*.618)%1),i*17.8]);
   painters.push(t=>{
     water.clearRect(0,0,w,h);water.save();water.clip(boundary);
     for(let j=0;j<h;j++){
       const shift=(1.55*sin(.27*j+t*1.55)+1.06*sin(.53*j-1.9*t)+.88*sin(.071*j+t))*smooth(j/18);
       water.drawImage(base.canvas,0,j,w,1,shift,j,w,1)
     }
     water.fillStyle='#fff2bc';
     for(const [x,y,seed] of glints){
       const a=.5+.5*sin(seed+t*(1.3+.48*sin(seed)));
       water.globalAlpha=.66*a**4;water.fillRect(x+3*sin(seed+t),y,2+9*a,1.25)
     }
     water.globalAlpha=1;
     const phase=t*(m?.155:.099)+(m?.91:.04);
     const x=(m?202:285)+(m?105:219)*sin(phase);
     const y=by+1.18*sin(2.2*t)+.65*sin(3.14*t)+2.7*cos(phase);
     const velocity=cos(phase);
     // The wake trails the stern and dissipates as the boat slows.
     for(let k=0;k<3;k++){
       water.strokeStyle='rgba(255,239,191,'+(.45*Math.abs(velocity))+')';
       water.beginPath();water.moveTo(x+70,y+line-1);
       water.quadraticCurveTo(x+70-velocity*60,y+line+k*2,x+70-velocity*(117+8*sin(t*2+k)),y+line+7+k*4);water.stroke()
     }
     water.save();water.translate(x+70,y+line);water.rotate(.015*sin(t*1.77)+.007*sin(t*2.88));
     water.shadowColor='#33210fcc';water.shadowBlur=3;water.shadowOffsetY=2;
     water.drawImage(hull.canvas,-70,-line);water.restore();
     for(let j=0;j<line;j++){
       water.globalAlpha=.56*(1-j/line)**2;
       water.drawImage(hull.canvas,0,line-j-1,140,1,x+sin(j*1.4+t*2)*(1+j*.29),y+line+j+1,140,1)
     }
     water.restore();
     for(const c of halves){c.clearRect(0,0,w,h);c.drawImage(water.canvas,0,0)}
   })
 }
 function animate(now){
   frame=0;if(!visible||motion.matches)return;
   if(!last||now-last>=30){
     if(last)elapsed+=Math.min(.09,(now-last)/1000);
     last=now;
     for(const paint of painters)paint(elapsed)
   }
   frame=requestAnimationFrame(animate)
 }
 function load(){
   const ticket=++version;wings.forEach(w=>w.replaceChildren());painters=[];
   if(motion.matches)return;
   const img=new Image(),m=portrait.matches;
   img.onload=()=>{if(version!==ticket)return;bird(img,0,m);bird(img,1,m);lake(img,m)};
   img.src=m?'art/udaipur-portrait.webp':'art/garden.webp'
 }
 function resume(){
   cancelAnimationFrame(frame);last=0;
   if(visible&&!document.documentElement.classList.contains("sealed")&&!motion.matches)frame=requestAnimationFrame(animate)
 }
 document.addEventListener("unsealed",resume,{once:true});
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe(wings[0].parentElement);
 for(const query of [portrait,cinema,motion])query.addEventListener('change',()=>{load();resume()});
 load()
})();
