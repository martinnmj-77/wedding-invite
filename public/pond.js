(()=>{
 const q=s=>document.querySelector(s),page=q('#pond'),fleet=q('#fleet'),form=q('#letterForm'),paper=q('#paper'),info=q('#pondInfo'),reader=q('#openNote'),note=q('#wishText'),sender=q('#wishFrom'),submit=q('#floatWish');
 const slots=[[49,20],[19,22],[80,20],[20,35],[78,34],[48,46],[18,48],[81,47],[32,60],[70,60],[50,59],[50,33]];
 const anonymous=q('#anonymousWish');
 function syncName(){
   sender.required=!anonymous.checked;
   sender.hidden=sender.disabled=anonymous.checked;
   q('#wishError').textContent='';
 }
 anonymous.onchange=syncName;
 syncName();
 function vessel(id){
   return '<img class="hull" src="art/vessel.webp" alt="" draggable="false" style="transform:scaleX('+(id%2?-1:1)+')">'
 }
 let myBoatId=null;
 let boats=[],total=0,index=0,opened=0,revision=0,busy=false,visible=false,receipt='',lastDraft='';
 const sea=q('.shimmers');
 for(let i=0;i<28;i++){
   const f=document.createElement('i');
   f.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*96+'%;animation-delay:-'+Math.random()*8+'s';sea.append(f);
 }
 function compose(){if(busy)return;
   form.hidden=false;paper.hidden=true;
   note.focus({preventScroll:true});form.scrollIntoView({block:'center',behavior:motion.matches?'instant':'smooth'});
 }
 paper.onclick=compose;
 // Let the fixed controls scroll away before the lettering crosses them.
 function clearHeading(){
   const top=page.getBoundingClientRect().top;
   document.body.classList.toggle('readingPond',top < -8 && q('.water').getBoundingClientRect().top > 0);
 }
 window.addEventListener('scroll',clearHeading,{passive:true});
 window.addEventListener('resize',clearHeading);
 const letter=q('#wishLetter');
 let source=null,editing=false,transitioning=false,closeAfter=false;
 // The hull, its two inner folds and the sail expand into matching
 // panels on the sheet. Run the same geometry backwards on dismissal.
 async function transformPaper(opening){
   const sheet=editing?form:letter;
   if(motion.matches||!source)return;
   transitioning=true;
   reader.classList.add('folding');
   const ship=source.querySelector('.hull'),r=ship.getBoundingClientRect();
   const box=sheet.getBoundingClientRect(),frame=reader.getBoundingClientRect();
   const x=r.left+r.width/2-frame.left,y=r.top+r.height/2-frame.top;
   const tx=box.left+box.width/2-frame.left,ty=box.top+box.height/2-frame.top;
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('class','foldShape');svg.setAttribute('aria-hidden','true');
   const [a,b,d]=['#fff3d6','#f4d59a','#be8743'];
   const panels=[
    [d,[2,24,48,37,98,24,50,52],[1,50,50,38,99,50,50,92],[0,50,50,50,100,50,50,100]],
    [a,[24,39,50,4,50,4,50,43],[2,50,40,5,50,4,50,54],[0,50,0,0,50,0,50,50]],
    [b,[50,4,50,4,77,39,50,43],[50,4,60,5,98,50,50,54],[50,0,100,0,100,50,50,50]],
    [b,[2,24,70,53,29,53,29,53],[1,50,50,54,50,94,34,94],[0,50,50,50,50,100,0,100]],
    [a,[29,53,98,24,70,53,70,53],[50,54,99,50,66,94,50,94],[50,50,100,50,100,100,50,100]]
   ].map(([color,from,mid,to])=>{
     const p=document.createElementNS(svg.namespaceURI,'polygon');svg.append(p);
     return {p,from,mid,to,rgb:color.slice(1).match(/../g).map(n=>parseInt(n,16))}
   });
   reader.append(svg);
   const ease=n=>{n=Math.min(1,Math.max(0,n));return n*n*(3-2*n)};
   const mix=(u,v,f)=>u+(v-u)*f;
   function paint(p){
     const travel=ease(p/.65),expand=ease((p-.19)/.48),spread=ease((p-.55)/.39);
     const size=mix(r.width,box.width,travel),height=mix(size*.58,box.height,spread);
     const cx=mix(x,tx,travel),cy=mix(y,ty,travel)-24*Math.sin(Math.PI*travel);
     svg.style.opacity=1-ease((p-.86)/.14);
     sheet.style.opacity=ease((p-.80)/.19);
     panels.forEach(({p:poly,from,mid,to,rgb},i)=>{
       const f=ease((spread-(i%2)*.1)/.9);
       const pts=from.map((v,j)=>{
         const n=mix(mix(v,mid[j],expand),to[j],f);
         return j%2?cy+(n-50)*height/100:cx+(n-50)*size/100;
       });
       poly.setAttribute('points',pts.join(' '));
       const color='rgb('+rgb.map((v,k)=>Math.round(mix(v,[255,244,220][k],spread*.92))).join(',')+')';
       poly.setAttribute('fill',color);poly.setAttribute('stroke','#c69954');poly.setAttribute('stroke-width',1-spread)
     })
   }
   try{
     paint(opening?0:1);
     await new Promise(resolve=>{
       const start=performance.now();
       function frameTick(now){
         const t=Math.min(1,Math.max(0,(now-start)/(opening?980:790)));
         paint(opening?t:1-t);if(t<1)requestAnimationFrame(frameTick);else resolve()
       }
       requestAnimationFrame(frameTick)
     })
   }finally{
     svg.remove();sheet.style.opacity='';reader.classList.remove('folding');transitioning=false;
   }
 }
 function restore(){
   if(source)source.classList.remove('away');
   source=null;
   if(editing){form.hidden=true;paper.hidden=false;q('.dock').append(form);letter.hidden=false;editing=false}
   reader.close();
 }
 async function dismiss(next){
   if(busy||!reader.open)return;
   if(transitioning){closeAfter=true;return}
   if(editing)document.activeElement?.blur();
   await transformPaper(false);
   const old=source;
   restore();closeAfter=false;
   if(typeof next==='number')read(next);
   else{old?.focus({preventScroll:true});load(index)}
 }
 async function read(i){
   if(busy||transitioning||reader.open)return;
   revision++;opened=i;source=fleet.children[i];editing=!boats[i];
   if(editing){
     letter.hidden=true;reader.append(form);form.hidden=false;reader.setAttribute('aria-label','Write a wish');reader.removeAttribute('aria-labelledby')
   }else{
     q('#noteBody').textContent=boats[i].note;
     q('#signature').hidden=!boats[i].sender;
     q('#signature').textContent=boats[i].sender?'— '+boats[i].sender:'';
     q('#nextWish').hidden=boats.length<2;reader.setAttribute('aria-labelledby','toCouple');reader.removeAttribute('aria-label')
   }
   source.classList.add('away');
   reader.showModal();letter.scrollTop=0;
   await transformPaper(true);
   if(closeAfter){closeAfter=false;dismiss()}
 }
 q('#shutNote').onclick=()=>dismiss();
 q('#nextWish').onclick=()=>dismiss((opened+1)%boats.length);
 reader.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 reader.onclick=e=>{if(e.target===reader)dismiss()};
 q('#cancelWish').onclick=()=>{
   if(reader.open)return dismiss();
   form.hidden=true;paper.hidden=false;paper.focus({preventScroll:true})
 };
 function render(){
   fleet.replaceChildren();
   for(let i=0;i<Math.max(10,boats.length);i++){
     const boat=boats[i],el=document.createElement('button'),[x,y]=slots[i];
     el.className='vessel'+(boat?'':' blank');
     if(boat && boat.id===myBoatId)el.classList.add('just-floated');
     el.style.cssText='left:'+x+'%;top:'+y+'%;--period:'+(4+i%4)+'s;--lag:-'+i*1.47+'s';
     el.innerHTML=vessel(boat?boat.id:i);
     el.setAttribute('aria-label',boat?(boat.sender?'Read a wish from '+boat.sender:'Read a wish'):'Write a wish on this empty boat');
     el.onclick=()=>read(i);
     fleet.append(el);
   }
   info.textContent='';
   q('.tides').hidden=total<=12;q('#newer').disabled=!index;q('#older').disabled=(index+1)*12>=total;
   q('#pageCount').textContent=(index+1)+' / '+Math.ceil(total/12);
 }
 async function load(n){
   if(busy||reader.open)return;
   const mine=++revision;
   try{
     const r=await fetch('/api/boats?page='+n,{cache:'no-store',signal:AbortSignal.timeout(12000)});
     if(!r.ok)throw Error();
     const data=await r.json();
     if(mine!==revision||reader.open||busy)return;
     q('#retryPond').hidden=true;
     if(data.total===total&&index===n&&data.boats.length===boats.length&&data.boats.every((b,i)=>b.id===boats[i]?.id)&&fleet.childElementCount){
       info.textContent='';return
     }
     if(n>0&&!data.boats.length)return load(n-1);
     boats=data.boats;total=data.total;index=n;render();
   }catch{
     if(mine===revision){info.textContent='Couldn’t refresh the pond.';q('#retryPond').hidden=false}
   }
 }
 q('#newer').onclick=()=>load(index-1);q('#older').onclick=()=>load(index+1);q('#retryPond').onclick=()=>load(index);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)load(index)},{rootMargin:'300px'}).observe(page);
 setInterval(()=>{if(visible&&!document.hidden&&form.hidden)load(index)},15000);
 document.addEventListener('visibilitychange',()=>{if(visible&&!document.hidden)load(index)});
 async function fold(boat){
   const dock=q('.dock'),dest=fleet.firstElementChild;
   form.hidden=true;paper.hidden=false;paper.disabled=true;
   if(motion.matches)return;
   const folded=document.createElement('div');folded.className='origami';folded.setAttribute('aria-hidden','true');
   folded.innerHTML='<i></i><i></i><i></i>'+vessel(boat.id);
   dock.append(folded);paper.style.visibility='hidden';dest.style.visibility='hidden';
   try{
     const [sheet,left,right,hull]=folded.children;
     const words=document.createElement("span");words.textContent=boat.note;folded.append(words);words.animate([{opacity:1},{opacity:0}],{duration:480,fill:"forwards"});
     dock.scrollIntoView({block:'start',behavior:'smooth'});
     const fly=(el,keyframes,ms,delay=0)=>el.animate(keyframes,{duration:ms,delay,fill:'both',easing:'cubic-bezier(.37,.04,.23,1)'});
     const rect='polygon(0 0,50% 0,100% 0,100% 100%,0 100%)',tri='polygon(50% 0,50% 0,50% 0,100% 100%,0 100%)';
     fly(sheet,[{clipPath:rect},{clipPath:tri,offset:.58},{clipPath:tri,transform:'scale(.58,.79) translateY(-12%)'},{opacity:0,clipPath:tri,transform:'scale(.51,.72) translateY(-13%)'}],1000);
     [left,right].forEach((el,i)=>fly(el,[{transform:'rotateY(0)'},{transform:'rotateY('+(i?175:-175)+'deg)',opacity:1,offset:.75},{transform:'rotateY(180deg) scale(.65)',opacity:0}],780,i*90));
     await fly(hull,[{opacity:0,transform:'scaleY(.12) rotateX(73deg)'},{opacity:1,transform:'scaleY(1) rotateX(0deg)'}],560,580).finished;
     const a=hull.getBoundingClientRect(),b=dest.querySelector('.hull').getBoundingClientRect();
     const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2;
     await fly(folded,[{transform:'translate(0,0)'},{transform:'translate(-20px,24px) rotate(-10deg) scale(.61)',offset:.38},{transform:'translate('+dx+'px,'+dy+'px) rotate(3deg) scale('+b.width/a.width+')'}],1110).finished;
     page.dispatchEvent(new Event('splash'));
   }finally{folded.remove();dest.style.visibility='';paper.style.visibility=''}
 }
 form.onsubmit=async e=>{
   e.preventDefault();
   if(busy||transitioning)return;
   const msg=note.value.trim(),name=anonymous.checked?'':sender.value.trim();
   if(!anonymous.checked&&!name){sender.focus();q('#wishError').textContent='Add your name or choose Stay anonymous.';return}
   if(!msg){note.focus();q('#wishError').textContent='Write a wish before floating it.';return}
   const draft=JSON.stringify([name,msg]);
   if(lastDraft!==draft){receipt=crypto.randomUUID();lastDraft=draft}
   busy=true;revision++;q('#wishError').textContent='';
   for(const el of form.elements)el.disabled=true;
   submit.textContent='Sending…';
   try{
     const r=await fetch('/api/boats',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sender:name,anonymous:anonymous.checked,note:msg,receipt}),signal:AbortSignal.timeout(15000)});
     if(!r.ok)throw Error();
     const boat=await r.json();
     if(boat?.id==null)throw Error();
     myBoatId=boat.id;
     if(editing)restore();
     boats=[boat,...boats.filter(b=>b.id!==boat.id)].slice(0,12);total++;index=0;render();
     form.reset();lastDraft='';info.textContent='Your wish is on the water.';
     await fold(boat).catch(()=>{});
     fleet.firstElementChild.focus({preventScroll:true});
   }catch{q('#wishError').textContent='We couldn’t confirm your wish. Check your connection and tap Float again.'}
   finally{
     busy=false;paper.disabled=false;submit.textContent='Float';
     for(const el of form.elements)el.disabled=false;sender.hidden=sender.disabled=anonymous.checked;sender.required=!anonymous.checked;
     if(form.hidden)load(0)
   }
 };
})();
