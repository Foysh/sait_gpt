const nv=document.querySelector('nav'),bg=document.querySelector('.burger');
const setNav=o=>{nv.classList.toggle('open',o);bg.setAttribute('aria-expanded',o)};
bg.onclick=()=>setNav(!nv.classList.contains('open'));
nv.addEventListener('click',e=>{if(e.target.closest('a'))setNav(false)});
document.addEventListener('keydown',e=>{if(e.key=='Escape')setNav(false)});
document.addEventListener('click',e=>{if(!e.target.closest('header'))setNav(false)});
/* ---------- появление блоков при прокрутке: элементы, вошедшие в экран вместе, идут «волной» ---------- */
function reveal(list){
  list=[...list];if(!list.length)return;
  const show=(el,k)=>{el.style.setProperty('--i',Math.min(k,5));el.classList.add('in');setTimeout(()=>el.classList.add('done'),1500)};
  if(!('IntersectionObserver' in window)){list.forEach(el=>el.classList.add('in','done'));return}
  const io=new IntersectionObserver(es=>{let k=0;es.forEach(x=>{if(x.isIntersecting){show(x.target,k++);io.unobserve(x.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  list.forEach(el=>{if(!el.classList.contains('in'))io.observe(el)});
}
window.reveal=reveal;reveal(document.querySelectorAll('.rv'));
document.querySelectorAll('.steps .step').forEach((s,i)=>s.style.setProperty('--i',i));
let nb=null;function badge(){let n=0;try{const o=JSON.parse(localStorage.getItem('kh')||'{}');for(const v of Object.values(o))n+=Math.min(99,Math.max(0,Math.floor(+v)||0))}catch(e){}document.querySelectorAll('#cc').forEach(e=>e.textContent=n);if(nb!==null&&n>nb){const l=document.querySelector('.cartlnk');if(l){l.classList.remove('bump');void l.offsetWidth;l.classList.add('bump')}}nb=n}badge();
const SRC=[(i,d)=>`https://d7z22c0gz59ng.cloudfront.net/cms/img/usr/item/${d}/${i}/${i}_1.jpg`,(i,d)=>`https://d7z22c0gz59ng.cloudfront.net/japan_contents/img/usr/item/${d}/${i}/${i}_1.jpg`,(i,d)=>`https://www.tamiya.com/japan_contents/img/usr/item/${d}/${i}/${i}_s.jpg`];
const timg=id=>SRC[0](id,id[0]);
document.addEventListener('error',e=>{const i=e.target;if(i.tagName!='IMG'||!i.dataset.id)return;const n=(+i.dataset.f||0)+1,id=i.dataset.id;if(n<SRC.length){i.dataset.f=n;i.src=SRC[n](id,id[0])}else i.replaceWith(Object.assign(document.createElement('div'),{className:'noimg',textContent:'京'}))},true);
document.addEventListener('load',e=>{const i=e.target;if(i.tagName=='IMG'&&i.dataset.id)i.classList.add('ok')},true);
const sh=document.getElementById('share');
if(sh)sh.onclick=async()=>{const d={title:document.title,url:location.href};try{if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(d.url);sh.textContent='Ссылка скопирована ✓'}}catch(e){}};
/* ---------- прокрутка: инерция колеса, полоса прогресса, лёгкий параллакс ---------- */
(()=>{
const root=document.documentElement,hd=document.querySelector('header');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const maxY=()=>Math.max(0,root.scrollHeight-innerHeight),clampY=v=>Math.min(maxY(),Math.max(0,v));
let cur=scrollY,aim=scrollY,run=false;
function loop(){const d=aim-cur;cur=Math.abs(d)<.4?aim:cur+d*.11;scrollTo({top:cur,behavior:'instant'});if(cur!==aim)requestAnimationFrame(loop);else run=false}
function smoothTo(y){if(reduce||!fine){scrollTo({top:y,behavior:reduce?'auto':'smooth'});return}aim=clampY(y);if(!run){cur=scrollY;run=true;requestAnimationFrame(loop)}}
if(fine&&!reduce){
  addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||e.defaultPrevented||root.classList.contains('lock'))return;
    if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||!maxY())return;
    if(e.target.closest&&e.target.closest('.cart,.modal,textarea,select'))return;
    e.preventDefault();
    if(!run){cur=aim=scrollY}
    aim=clampY(aim+e.deltaY*(e.deltaMode===1?34:e.deltaMode===2?innerHeight:1));
    if(!run){run=true;requestAnimationFrame(loop)}
  },{passive:false});
  addEventListener('scroll',()=>{if(!run)cur=aim=scrollY},{passive:true});
}
const UP='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
const tb=document.createElement('button');tb.type='button';tb.className='top';tb.innerHTML='<svg class="ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/></svg>'+UP.replace('<svg','<svg class="ar"');tb.setAttribute('aria-label','Наверх');tb.onclick=()=>smoothTo(0);document.body.appendChild(tb);
const pr=document.createElement('div');pr.className='prog';pr.setAttribute('aria-hidden','true');document.body.appendChild(pr);
let tk=false;
let ly=scrollY;
function frame(){tk=false;const y=scrollY,m=maxY(),dy=y-ly;ly=y;
  if(y>420&&dy>5&&!nv.classList.contains('open'))hd.classList.add('hide');else if(dy<-5||y<320)hd.classList.remove('hide');
  root.style.setProperty('--sy',Math.min(y,1400));const pv=m?(y/m).toFixed(4):0;pr.style.setProperty('--p',pv);tb.style.setProperty('--p',pv);tb.classList.toggle('on',y>600);hd.classList.toggle('sc',y>20)}
addEventListener('scroll',()=>{if(!tk){tk=true;requestAnimationFrame(frame)}},{passive:true});addEventListener('resize',frame);frame();
hd.addEventListener('focusin',()=>hd.classList.remove('hide'));
/* бегущая строка ускоряется, пока вы листаете страницу */
const mq=document.querySelector('.mq div');let vel=0,my=scrollY,mrun=false;
function mtick(){const y=scrollY;vel+=(Math.abs(y-my)-vel)*.08;my=y;const a=mq.getAnimations()[0];if(a)a.playbackRate=1+Math.min(vel/5,6);if(vel>.05)requestAnimationFrame(mtick);else{mrun=false;if(a)a.playbackRate=1}}
if(mq&&!reduce)addEventListener('scroll',()=>{if(!mrun){mrun=true;my=scrollY;requestAnimationFrame(mtick)}},{passive:true});
})();
/* ---------- плавный переход между страницами ---------- */
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
  document.addEventListener('click',e=>{
    const a=e.target.closest&&e.target.closest('a[href]');
    if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;
    let u;try{u=new URL(a.href,location.href)}catch(x){return}
    if(u.origin!==location.origin||!/(\.html?|\/)$/.test(u.pathname))return;
    if(u.pathname===location.pathname&&u.search===location.search)return;
    e.preventDefault();document.documentElement.classList.add('leave');setTimeout(()=>{location.href=a.href},240);
  });
  addEventListener('pageshow',e=>{if(e.persisted)document.documentElement.classList.remove('leave')});
}
/* ---------- подсветка карточки следует за курсором ---------- */
document.addEventListener('pointermove',e=>{const c=e.target.closest&&e.target.closest('.card');if(!c)return;const r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px')},{passive:true});

/* Форма: если сайт открыт через наш Node-сервер — отправляем на /api/contact, иначе открываем письмо (mailto) */
const cf=document.getElementById('cf');
async function sendApi(data){
  if(!location.protocol.startsWith('http'))return 0;
  const ac=new AbortController(),t=setTimeout(()=>ac.abort(),6000);
  try{const r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:ac.signal});return r.status}
  catch(e){return 0}finally{clearTimeout(t)}
}
if(cf)cf.addEventListener('submit',async e=>{
  e.preventDefault();
  const f=new FormData(cf),d={name:(f.get('Имя')||'').trim(),email:(f.get('Email')||'').trim(),message:(f.get('Сообщение')||'').trim(),website:f.get('website')||''},o=document.getElementById('ok');
  const bad=[!d.name&&cf.elements['Имя'],!/^\S+@\S+\.\S+$/.test(d.email)&&cf.elements['Email']].filter(Boolean);
  cf.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));
  if(bad.length){bad.forEach(x=>{x.setAttribute('aria-invalid','true');x.addEventListener('input',()=>x.removeAttribute('aria-invalid'),{once:true})});o.className='note er';o.textContent='Укажите имя и корректный e-mail.';bad[0].focus();return}
  const btn=cf.querySelector('button[type=submit]');btn.disabled=true;btn.classList.add('busy');
  const st=await sendApi(d);btn.disabled=false;btn.classList.remove('busy');
  if(st===200){o.className='note ok';o.textContent='Сообщение отправлено. Мы свяжемся с вами по e-mail.';cf.reset();return}
  if(st===429){o.className='note er';o.textContent='Слишком много запросов. Попробуйте через минуту.';return}
  const body=`Имя: ${d.name}\nE-mail: ${d.email}\n\n${d.message||'(без текста)'}`;
  o.className='note ok';o.innerHTML='Письмо подготовлено. Если почтовая программа не открылась — <a href="#" id="cp" style="color:var(--red);font-weight:700">скопируйте текст</a> и отправьте на info@kyoto-hobby.ru.';
  document.getElementById('cp').onclick=ev=>{ev.preventDefault();navigator.clipboard&&navigator.clipboard.writeText(body).catch(()=>{});ev.target.textContent='скопировано ✓'};
  location.href='mailto:info@kyoto-hobby.ru?subject='+encodeURIComponent('Сообщение с сайта')+'&body='+encodeURIComponent(body);
});
/* цифры в блоке статистики плавно «набираются» при прокрутке (без анимации — если включено «уменьшить движение») */
addEventListener('DOMContentLoaded',()=>{
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!('IntersectionObserver' in window))return;
  document.querySelectorAll('.stats b').forEach(b=>{
    const t=b.textContent.trim();if(!/^\d+\+?$/.test(t))return;
    const n=parseInt(t),suf=t.endsWith('+')?'+':'';b.textContent='0';
    const o=new IntersectionObserver(e=>{if(!e[0].isIntersecting)return;o.disconnect();const t0=performance.now();
      (function f(t1){const k=Math.min(1,(t1-t0)/1200);b.textContent=Math.round(n*(1-Math.pow(1-k,3)))+(k===1?suf:'');if(k<1)requestAnimationFrame(f)})(t0)},{threshold:.6});
    o.observe(b)});
});
/* заявка, открытая в другой вкладке, обновляет счётчик здесь */
addEventListener('storage',e=>{if(e.key==='kh')badge()});

/* ---------- всплывающие уведомления: toast(текст, [подпись кнопки, действие]) ---------- */
(()=>{
  const el=document.createElement('div');el.className='toast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.appendChild(el);
  let t;
  window.toast=(msg,label,fn)=>{
    el.innerHTML='<i></i><span></span>'+(label?'<button type="button"></button>':'');
    el.querySelector('span').textContent=msg;
    const b=el.querySelector('button');if(b){b.textContent=label;b.onclick=()=>{el.classList.remove('on');if(fn)fn()}}
    el.classList.add('on');clearTimeout(t);t=setTimeout(()=>el.classList.remove('on'),label?5200:2600);
  };
  /* кнопки «скопировать» (телефон, e-mail) */
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-copy]');if(!b)return;
    const v=b.dataset.copy;
    (navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(()=>{b.classList.add('done');setTimeout(()=>b.classList.remove('done'),1600);toast('Скопировано: '+v)},()=>toast('Не удалось скопировать — выделите текст вручную'));
  });
})();
/* ---------- меню: подсветка плавно переезжает за курсором ---------- */
(()=>{
  const n=document.querySelector('nav');if(!n||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
  const p=document.createElement('span');p.className='navpill';p.setAttribute('aria-hidden','true');n.prepend(p);
  let shown=false;
  const to=a=>{
    if(innerWidth<=900)return;
    const set=()=>{p.style.width=a.offsetWidth+'px';p.style.height=a.offsetHeight+'px';p.style.transform='translate('+a.offsetLeft+'px,'+a.offsetTop+'px)'};
    if(!shown){p.style.transition='none';set();void p.offsetWidth;p.style.transition='';shown=true}else set();
    p.style.opacity=1;
  };
  const hide=()=>{p.style.opacity=0;shown=false};
  const on=e=>{const a=e.target.closest&&e.target.closest('a');if(!a||a.classList.contains('on')||a.classList.contains('cartlnk'))return hide();to(a)};
  n.addEventListener('pointerover',on);n.addEventListener('focusin',on);n.addEventListener('pointerleave',hide);n.addEventListener('focusout',hide);
})();

/* ---------- первый экран реагирует на курсор ---------- */
(()=>{
  const h=document.querySelector('.hero');
  if(!h||!matchMedia('(hover:hover) and (pointer:fine)').matches||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  let raf=0;
  h.addEventListener('pointermove',e=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const r=h.getBoundingClientRect();h.style.setProperty('--px',((e.clientX-r.left)/r.width-.5).toFixed(3));h.style.setProperty('--py',((e.clientY-r.top)/r.height-.5).toFixed(3))})});
  h.addEventListener('pointerleave',()=>{h.style.setProperty('--px',0);h.style.setProperty('--py',0)});
})();
