const get=id=>P.find(x=>x.id==id),img=id=>timg(id);
const feat=document.getElementById('feat');
if(feat){
  feat.innerHTML=['24351','61118','35146','14130'].map(id=>{
    const p=get(id);
    return `<a class="card prod rv" href="catalog.html?q=${id}"><div class="im"><span class="pill">${PILL(p)}</span><img loading="lazy" decoding="async" referrerpolicy="no-referrer" data-id="${id}" src="${img(id)}" alt="${p.n}"></div><div class="bd"><h3>${p.n}</h3><div class="meta">${SHORT[p.c]} · № ${id}</div></div></a>`;
  }).join('');
  reveal(document.querySelectorAll('#feat .rv'));
}
const KIT=['74001','74004','87038','87030'];
const kimg=document.getElementById('kimg');
if(kimg){
  kimg.innerHTML=KIT.map(id=>`<div class="im"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" data-id="${id}" src="${img(id)}" alt="${get(id).n}"></div>`).join('');
}
const kit=document.getElementById('kit');
if(kit)kit.onclick=()=>{
  let c={};
  try{c=JSON.parse(localStorage.getItem('kh')||'{}')}catch(e){}
  KIT.forEach(id=>c[id]=(c[id]||0)+1);
  try{localStorage.setItem('kh',JSON.stringify(c))}catch(e){}
  badge();
  toast('Стартовый набор добавлен в заявку','Открыть',()=>{location.href='catalog.html?cart=1'});
};
const nm=document.getElementById('nmod');
if(nm)nm.textContent=P.length;
