const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const cover=$('#cover'), menu=$('#menu'), contents=$('#contents');
const updateMenu=()=>{menu.hidden=scrollY<cover.offsetHeight*.78};
addEventListener('scroll',updateMenu,{passive:true});updateMenu();
menu.onclick=()=>contents.showModal();
$('.close').onclick=()=>contents.close();
contents.addEventListener('click',e=>{if(e.target.closest('a')||e.target===contents)contents.close()});
const music=$('#music'), score=$('#score');
let timer;
function notice(text){clearTimeout(timer);$('#status').textContent=text;timer=setTimeout(()=>$('#status').textContent='',2800)}
music.onclick=async()=>{
 if(score.paused){try{await score.play()}catch{notice('Music couldn’t start. Tap to try again.')}}else score.pause();
};
function musicState(){
 music.setAttribute('aria-pressed',String(!score.paused));
 music.title=score.paused?'Play music':'Pause music';
 music.setAttribute('aria-label',music.title);
}
score.onplay=score.onpause=musicState;
const events=[
 ['Mehendi',13,14,17,'The garden','Sit with us for henna, chai and an afternoon of songs with both families.','Florals and soft greens','art/mehendi.webp'],
 ['Sangeet',13,19,23,'The ballroom','The cousins have been rehearsing for weeks. Join us for a family dance-off, dinner and a little friendly rivalry.','Jewel tones and dancing shoes','art/sangeet.webp'],
 ['Haldi',14,10,12,'The courtyard','A little haldi on our cheeks, marigolds in our hair and brunch in the winter sun.','Sunshine yellow','art/haldi.webp'],
 ['Wedding',14,17,22,'The lakeside mandap','Join the baraat at 5 pm. We’ll take our seven pheras at sunset, followed by dinner by the lake.','Festive Indian attire','art/wedding.webp']
];
function instant(day,hour){return new Date(Date.UTC(2027,1,day,hour-5,-30))}
const clock=$('.clock');
const start=instant(events[0][1],events[0][2]);
const counters=['Days','Hours','Minutes','Seconds'].map(unit=>{
 const counter=document.createElement('div');
 counter.innerHTML='<b></b><small>'+unit+'</small>';
 clock.append(counter);
 return counter.firstElementChild;
});
function countdown(){
 const n=Math.ceil((start-Date.now())/1000);
 if(n<=0){
  clock.textContent=Date.now()<instant(14,22)?'The celebrations are underway!':'Thank you for celebrating with us.';
  return;
 }
 const digits=[Math.floor(n/86400),Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60];
 counters.forEach((counter,i)=>{
  const v=String(digits[i]).padStart(2,'0');
  if(counter.textContent!==v)counter.textContent=v;
 });
}
countdown();setInterval(()=>{if(!document.hidden)countdown()},1000);
document.addEventListener('visibilitychange',countdown);
const outfits=[['#9cafa0','#efc0b5','#7a8660'],['#175745','#72275a','#383a70'],['#f7d168','#ea9a24','#fada91'],['#892735','#be9651','#24535b']];
const timeLabel=hour=>(hour%12||12)+(hour<12?' AM':' PM');
const range=(a,b)=>timeLabel(a)+' – '+timeLabel(b);
const panel=$('#event');
const artDescriptions=[
 'The bride has mehendi applied under a canopy of pink blossoms.',
 'The couple dance under chandeliers with a dhol by the stage.',
 'The bride smiles as turmeric is dabbed on her cheek among marigolds.',
 'The couple hold hands before the sacred fire under a rose mandap.'
];
const cards=[];
let selected=-1;
events.forEach(([name,day,time,end,where,body,dress,artwork],i)=>{

 $('#attendEvents').insertAdjacentHTML('beforeend','<label><input type="checkbox" name="fest" value="'+name+'" checked>'+name+'</label>');
 const card=document.createElement('article');
 card.id='card-'+i;card.className='royal';card.setAttribute('role','group');card.setAttribute('aria-label',name+', '+(i+1)+' of '+events.length);
 const schedule=(day===13?'Sat':'Sun')+', '+day+' February<br>'+range(time,end)+' IST';
 card.innerHTML='<img class="painting" draggable="false" data-later="'+artwork+'" alt="'+artDescriptions[i]+'" decoding="async">'+
 '<div class="brocade"><h3>'+name+'</h3><p class="timing">'+schedule+'</p><p class="setting">'+where+'</p>'+
 '<p class="story">'+body+'</p>'+
 '<div class="swatches" aria-hidden="true">'+outfits[i].map(c=>'<i style="background-color:'+c+'"></i>').join('')+'</div>'+
 '<p class="attire">'+dress+'</p><a class="textlink" href="calendar/'+name+'.ics" download><svg><use href="#calendar"/></svg>Add to calendar</a></div>';
 panel.append(card);cards.push(card);
});
// Keep an unbounded position so the last card flows into the first.
// Interrupting a snap starts the next gesture at the rendered position.
const total=cards.length,wrapCard=n=>(n%total+total)%total;
let position=0,goal=0,speed=0,raf=0,lastTick=0,drag=null,suppressClickUntil=0;
function drawDeck(){
 const index=wrapCard(Math.round(position));
 if(selected!==index){
   selected=index;
   $('#currentFest').textContent=events[index][0];
   cards.forEach((card,k)=>{
     card.setAttribute('aria-hidden',String(index!==k));
     card.querySelector('a').tabIndex=index===k?0:-1;
   });
 }
 cards.forEach((card,i)=>{
   const x=wrapCard(i-position+total/2)-total/2,d=Math.abs(x);
   const t=Math.min(1,d),ease=t*t*(3-2*t);
   card.style.opacity=String(Math.max(0,1-.17*ease-Math.max(0,d-1)*1.6));
   card.style.pointerEvents=d>1.5?'none':'auto';
   card.style.transform='translate3d('+(x*101)+'%,0,0) scale('+(1-.065*ease)+')';
 });
}
function tickDeck(now){
 raf=0;
 if(!drag?.moving){
   const dt=Math.min(.04,(now-lastTick)/1000)||.016;
   // Analytic critically damped spring, consistent across refresh rates.
   const w=19,dx=position-goal,v=speed+w*dx,decay=Math.exp(-w*dt);
   position=goal+(dx+v*dt)*decay;
   speed=(speed-w*v*dt)*decay;
   if(motion.matches||Math.abs(goal-position)<.00045&&Math.abs(speed)<.015){
     position=goal;speed=0;
   }else raf=requestAnimationFrame(tickDeck);
 }
 lastTick=now;drawDeck();
}
function runDeck(){
 if(!raf){lastTick=performance.now();raf=requestAnimationFrame(tickDeck)}
}
function showEvent(i){
 speed=0;goal=position+wrapCard(i-position+total/2)-total/2;
 goal=Math.round(goal);runDeck();
}
panel.addEventListener('keydown',e=>{
 const n={ArrowLeft:goal-1,ArrowRight:goal+1,Home:0,End:total-1}[e.key];
 if(n!==undefined){e.preventDefault();panel.focus({preventScroll:true});showEvent(n)}
});
panel.addEventListener('pointerdown',e=>{
 if(drag||!e.isPrimary||e.button!==0)return;
 // Keep taps on links and side cards intact until a horizontal drag starts.
 e.target.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,w:panel.clientWidth*1.01,moving:false,v:0};
});
panel.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moving){
   if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
   if(Math.abs(dy)>Math.abs(dx)*1.2){drag=null;return}
   drag.moving=true;drag.start=position;
   panel.setPointerCapture(e.pointerId);panel.classList.add('dragging');
 }
 const dt=Math.max(1,e.timeStamp-drag.time);
 const mix=1-Math.exp(-dt/35);
 drag.v+=mix*((drag.last-e.clientX)*1000/(drag.w*dt)-drag.v);
 drag.last=e.clientX;drag.time=e.timeStamp;
 position=drag.start-dx/drag.w;runDeck();
});
function endSwipe(e){
 // Implicit touch capture on the child is lost when the deck takes over.
 // Its bubbling event must not cancel the live gesture.
 if(e.type==='lostpointercapture'&&e.target!==panel&&drag?.moving)return;
 if(!drag||e.pointerId!==drag.id)return;
 const d=drag;drag=null;
 if(!d.moving)return;
 panel.classList.remove('dragging');suppressClickUntil=performance.now()+220;
 const released=e.type==='pointerup',travel=position-d.start;
 speed=released?Math.max(-4,Math.min(4,d.v*Math.exp(-Math.max(0,e.timeStamp-d.time-24)/55))):0;
 goal=Math.round(position+speed*.16);
 if(Math.abs(travel)<=1)goal=Math.max(Math.round(d.start)-1,Math.min(Math.round(d.start)+1,goal));
 if(released&&goal===Math.round(d.start)&&Math.abs(travel)>Math.min(.14,40/d.w)&&travel*speed>=0)goal+=Math.sign(travel);
 if(speed*(goal-position)<0)speed=0;
 runDeck();
}
['pointerup','pointercancel','lostpointercapture'].forEach(t=>panel.addEventListener(t,endSwipe));
panel.addEventListener('dragstart',e=>e.preventDefault());
panel.addEventListener('click',e=>{
 if(e.detail&&performance.now()<suppressClickUntil){e.preventDefault();return}
 const card=e.target.closest('.royal');
 if(card&&cards.indexOf(card)!==selected){e.preventDefault();showEvent(cards.indexOf(card))}
},true);
let wheelAt=-Infinity;
panel.addEventListener('wheel',e=>{
 if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
 e.preventDefault();
 if(e.timeStamp-wheelAt>170)showEvent(goal+Math.sign(e.deltaX));
 wheelAt=e.timeStamp;
},{passive:false});
drawDeck();
const deferredArt=new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
   const img=entry.target;img.src=img.dataset.later;deferredArt.unobserve(img)
 }
},{rootMargin:'650px'});
document.querySelectorAll('[data-later]').forEach(el=>deferredArt.observe(el));

const form=$('#rsvp form'), review=$('#review'), attending=$('#attending'), boxes=$$('#attendEvents input');
const confirmReply=$('#confirmReply'),edit=$('#edit'),feedback=$('#feedback'),withdraw=$('#withdraw');
let draft,receipt=crypto.randomUUID(),saved=false;
function checkForm(){
 const yes=form.elements.reply.value==='yes';
 attending.hidden=!yes;
 $('#detailsHint').hidden=!!form.elements.reply.value;
 attending.querySelectorAll('input').forEach(input=>input.disabled=!yes);
 boxes[0].setCustomValidity(!yes||boxes.some(e=>e.checked)?'':'Choose at least one celebration.');
 const contact=form.elements.contact,c=contact.value.trim();
 contact.setCustomValidity(!c||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)||/^\+?\d{7,15}$/.test(c.replace(/[ ()-]/g,''))?'':'Enter a phone number or email address.');
}
form.onchange=checkForm;form.oninput=checkForm;checkForm();addEventListener('pageshow',checkForm);
form.onsubmit=e=>{
 e.preventDefault();checkForm();if(!form.reportValidity())return;
 const data=new FormData(form);
 draft={...Object.fromEntries(data),fest:data.getAll('fest'),receipt};
 const lines=[draft.guest.trim(),draft.contact.trim(),''];
 if(draft.reply==='yes'){
 lines.push('Attending · '+draft.count+(draft.count==='1'?' guest':' guests'),draft.fest.join(', '));
 if(draft.food.trim())lines.push('Dietary needs · '+draft.food.trim());
 }else lines.push('Unable to attend');
 if(draft.message.trim())lines.push('',draft.message.trim());
 $('#replyText').textContent=lines.join('\n');
 $('#replyTitle').textContent='Check your RSVP';feedback.textContent=saved?'Confirm to update your previous reply.':'Confirm below to send your reply to the hosts.';
 confirmReply.hidden=false;confirmReply.textContent=saved?'Confirm changes':'Confirm RSVP';
 form.hidden=true;review.hidden=false;withdraw.hidden=true;
 review.focus({preventScroll:true});review.scrollIntoView({block:'center'});
};
edit.onclick=()=>{form.hidden=false;review.hidden=true;form.elements.guest.focus({preventScroll:true});form.scrollIntoView({block:'start'})};
async function send(remove){
 if(confirmReply.disabled)return;
 for(const b of [confirmReply,edit,withdraw])b.disabled=true;
 feedback.textContent=remove?'Withdrawing…':'Saving your reply…';
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),15000);
 try{
  const res=await fetch('/api/rsvp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(remove?{receipt,withdraw:true}:draft),signal:ctrl.signal});
  const result=await res.json();
  if(!res.ok||!(remove?result.withdrawn:result.saved))throw Error();
  saved=!remove;
  $('#replyTitle').textContent=remove?'RSVP withdrawn':'Thank you!';
  feedback.textContent=remove?'Your reply has been removed.':'Your RSVP has been saved for the hosts.';
  confirmReply.hidden=true;withdraw.hidden=remove;
  if(remove){receipt=crypto.randomUUID();$('#replyText').textContent='';edit.textContent='Reply again'}
  else edit.textContent='Edit RSVP';
 }catch{feedback.textContent='We couldn’t confirm that change. Please try again or contact the family.'}
 finally{clearTimeout(timeout);for(const b of [confirmReply,edit,withdraw])b.disabled=false}
}
confirmReply.onclick=()=>send(false);
withdraw.onclick=()=>{
 const resume=edit.onclick;
 feedback.textContent='Remove your RSVP from the guest list?';
 edit.textContent='Cancel';withdraw.textContent='Yes, withdraw';
 const reset=()=>{edit.onclick=resume;edit.textContent='Edit RSVP';withdraw.textContent='Withdraw RSVP';withdraw.onclick=ask};
 const ask=withdraw.onclick;
 edit.onclick=()=>{reset();feedback.textContent='Your RSVP is still on the guest list.'};
 withdraw.onclick=()=>{reset();send(true)};
};


// The rolled programme uses the same dates and times as the individual panels.
const pull=$('#pull'),plan=$('#plan'),paper=$('.weekend'),cord=$('.cord');
events.forEach(([name,day,hour,end],i)=>{
 if(i===0||events[i-1][1]!==day){
  const heading=document.createElement('p');
  heading.textContent=(day===13?'Saturday':'Sunday')+', '+day+' February';
  $('.times').append(heading);
 }
 const item=document.createElement('a');
 item.href='#events';
 item.innerHTML='<span>'+name+'</span><span>'+range(hour,end)+'</span>';
 item.onclick=()=>showEvent(i);
 $('.times').append(item);
});
function unfold(open){
 pull.setAttribute('aria-expanded',String(open));
 $('.weekend').classList.toggle('unrolled',open);
 plan.inert=!open;
 cord.setAttribute('aria-expanded',String(open));
 $('#how').textContent=open?'Pull up to close':'Pull down for timings';
 pull.setAttribute('aria-label',open?'Close schedule':'Show all timings');
 cord.setAttribute('aria-label',open?'Close schedule with the tassel':'Pull the tassel for the wedding schedule');
 if(open&&paper.getBoundingClientRect().top>innerHeight*.35)paper.scrollIntoView({block:'start'});
}

$('#copyVenue').onclick=async()=>{
 const venue=$('#venue h2').textContent+', '+$('#address').textContent+', Rajasthan, India';
 try{await navigator.clipboard.writeText(venue);notice('Venue address copied')}
 catch{
  let backup=$('#fullAddress');
  if(!backup){
   backup=document.createElement('textarea');backup.readOnly=true;backup.id='fullAddress';
   backup.setAttribute('aria-label','Venue address');backup.value=venue;
   $('.venue-actions').after(backup);
  }
  backup.focus();backup.select();notice('Select Copy to save the address');
 }
};

// A short, replayable lantern release, with a still version for reduced motion.
const sky=$('.sky');
for(let n=0;n<45;n++){
 const star=document.createElement('i');
 star.style.left=(n%2?Math.random()*17:83+Math.random()*17)+'%';
 star.style.top=Math.random()*95+'%';
 star.style.opacity=.3+Math.random()*.6;
 sky.append(star);
}
// Always share the canonical cover, even when visitors are in the RSVP section.
const shareDialog=$('#shareInvite'), publicLink=$('#shareURL'), shareStatus=$('#shareStatus');
function showShare(){
 if(contents.open)contents.close();
 publicLink.hidden=true;
 shareStatus.textContent='';
 shareDialog.showModal();
}
$('#coverShare').onclick=showShare;
$('#menuShare').onclick=showShare;
$('#closeShare').onclick=()=>shareDialog.close();
shareDialog.addEventListener('click',e=>{
 if(e.target===shareDialog){
  const r=shareDialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shareDialog.close();
 }
});
$('#copyInvite').onclick=async()=>{
 try{await navigator.clipboard.writeText(publicLink.value);shareStatus.textContent='Invitation link copied.'}
 catch{publicLink.hidden=false;publicLink.focus();publicLink.select();shareStatus.textContent='Select Copy to save the link.'}
};

// Reveal text once, leaving gestures, controls and artwork in place.
if ('IntersectionObserver' in window && !motion.matches && Element.prototype.animate) {
 const running=new Set();
 const textObserver=new IntersectionObserver(entries=>{
   const groups=new Map();
   for(const {target,isIntersecting} of entries){
     if(!isIntersecting)continue;
     textObserver.unobserve(target);
     if(motion.matches)continue;
     const parent=target.parentElement;
     const order=groups.get(parent)||0;
     groups.set(parent,order+1);
     const animation=target.animate([
       {opacity:0,translate:'0 14px'},
       {opacity:getComputedStyle(target).opacity,translate:'0 0'}
     ],{duration:650,delay:Math.min(order,3)*75,easing:'cubic-bezier(.2,.7,.25,1)',fill:'backwards'});
     running.add(animation);
     animation.onfinish=animation.oncancel=()=>running.delete(animation);
   }
 },{rootMargin:'0px 0px -24px 0px'});
 $$('.letter > :is(h2,p,.clock), #events > h2, #currentFest, .brocade > :is(h3,p), #venue > div > :is(h2,p), #rsvp > :is(h2,.label), .farewell > p, #pondTitle, .pondHelp, .pondPrivacy').forEach(el=>textObserver.observe(el));
 motion.addEventListener('change',()=>{
   if(motion.matches){
     textObserver.disconnect();
     running.forEach(animation=>animation.cancel());
   }
 });
}
