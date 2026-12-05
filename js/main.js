/* ===== Utilitaires ===== */
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ===== Header : état au scroll + menu mobile ===== */
const header=$('header'), nav=$('#nav'), burger=$('#burger');
addEventListener('scroll',()=>header.classList.toggle('s',scrollY>20),{passive:true});
function toggleMenu(open){
  nav.classList.toggle('open',open);header.classList.toggle('openm',open);
  burger.setAttribute('aria-expanded',open);burger.setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu');
  document.body.style.overflow=open?'hidden':'';
}
burger.addEventListener('click',()=>toggleMenu(!nav.classList.contains('open')));
$$('nav a').forEach(a=>a.addEventListener('click',()=>toggleMenu(false)));
addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});

/* ===== Section active ===== */
const links=$$('nav a');
const spy=new IntersectionObserver(es=>es.forEach(e=>{
  if(e.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id));
}),{rootMargin:'-45% 0px -50% 0px'});
$$('main section[id]').forEach(s=>spy.observe(s));

/* ===== Apparitions + compteurs ===== */
const rv=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;
  e.target.classList.add('in');rv.unobserve(e.target);
  $$('[data-count]',e.target).forEach(count);
}),{threshold:.15});
$$('.rv').forEach((el,i)=>{el.style.transitionDelay=(i%3)*90+'ms';rv.observe(el)});
function count(el){
  const to=+el.dataset.count;
  if(reduce||to===0){el.textContent=to;return}
  const t0=performance.now();
  (function f(t){const p=Math.min((t-t0)/1400,1);el.textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)})(t0);
}

/* ===== Parallaxe du hero ===== */
if(!reduce){
  const fr=$$('.fr');let ticking=false;
  addEventListener('scroll',()=>{
    if(ticking||scrollY>innerHeight)return;ticking=true;
    requestAnimationFrame(()=>{fr.forEach(f=>f.style.transform=`translateY(${scrollY*f.dataset.s/200}px) rotate(${scrollY*f.dataset.s/400}deg)`);ticking=false});
  },{passive:true});
}

/* ===== Quantités ===== */
const MAX=12,PRICE=3.9;
const qs=$$('.q');
function total(){return qs.reduce((n,q)=>n+ +$('output',q).dataset.v,0)}
function refresh(){
  qs.forEach(q=>{const v=+$('output',q).dataset.v,[m,p]=$$('button',q);m.disabled=v<=0;p.disabled=v>=MAX});
  const t=total();$('#tot').textContent=t;$('#amt').textContent=(t*PRICE).toFixed(2).replace('.',',')+' €';
  if(t>0)$('#e-qty').textContent='';
}
qs.forEach(q=>$$('button',q).forEach(b=>b.addEventListener('click',()=>{
  const o=$('output',q),v=Math.max(0,Math.min(MAX,+o.dataset.v+ +b.dataset.d));
  o.dataset.v=v;o.textContent=v;refresh();
})));
$$('[data-pick]').forEach(a=>a.addEventListener('click',()=>{
  const o=$('output',$(`.q[data-k="${a.dataset.pick}"]`));
  if(+o.dataset.v<1){o.dataset.v=1;o.textContent=1;refresh()}
}));
refresh();

/* ===== Validation ===== */
const form=$('#form');
const rules={
  nom:v=>v.trim()?'':'Indique ton nom.',
  prenom:v=>v.trim()?'':'Indique ton prénom.',
  mail:v=>!v.trim()?'Indique ton adresse e-mail.':/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())?'':'Cette adresse e-mail semble incomplète (ex. nom@exemple.fr).',
  tel:v=>!v.trim()?'Indique ton numéro de téléphone.':(/^\+?[\d\s.()-]+$/.test(v.trim())&&v.replace(/\D/g,'').length>=9&&v.replace(/\D/g,'').length<=15)?'':'Numéro invalide : 9 à 15 chiffres (ex. 06 12 34 56 78).'
};
function check(id){
  const i=$('#'+id),m=rules[id](i.value);
  $('#e-'+id).textContent=m;i.setAttribute('aria-invalid',!!m);i.classList.toggle('ok',!m);
  return !m;
}
Object.keys(rules).forEach(id=>{
  $('#'+id).addEventListener('blur',()=>check(id));
  $('#'+id).addEventListener('input',()=>{if($('#'+id).getAttribute('aria-invalid')==='true')check(id)});
});

/* ===== Envoi vers Supabase ===== */
const qty=k=>+$('output',$(`.q[data-k="${k}"]`)).dataset.v;
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const res=Object.keys(rules).map(check);
  const noQty=total()<1;
  $('#e-qty').textContent=noQty?'Choisis au moins une bouteille pour réserver.':'';
  if(res.includes(false)||noQty){
    const bad=Object.keys(rules).find(id=>$('#'+id).getAttribute('aria-invalid')==='true');
    (bad?$('#'+bad):$('.q button[data-d="1"]')).focus();return;
  }
  const btn=$('button[type="submit"]',form);
  btn.disabled=true;btn.textContent='Envoi en cours…';
  const {error}=await db.from('demandes').insert({
    nom:$('#nom').value.trim(),
    prenom:$('#prenom').value.trim(),
    mail:$('#mail').value.trim(),
    tel:$('#tel').value.trim(),
    qty_orange:qty('orange'),
    qty_pomme:qty('pomme'),
    qty_mangue:qty('mangue')
  });
  btn.disabled=false;btn.textContent='Réserver ma commande';
  if(error){
    console.error(error);
    $('#e-qty').textContent='L’envoi n’a pas abouti. Réessaie dans un instant.';
    return;
  }
  $('#okt').textContent=`Merci ${$('#prenom').value.trim()} ! Ta commande est réservée.`;
  form.hidden=true;$('#ok').hidden=false;$('#ok').focus();
});
$('#again').addEventListener('click',()=>{
  form.reset();$$('input',form).forEach(i=>{i.removeAttribute('aria-invalid');i.classList.remove('ok')});
  $$('output',form).forEach(o=>{o.dataset.v=0;o.textContent=0});refresh();
  $$('.err').forEach(e=>e.textContent='');
  $('#ok').hidden=true;form.hidden=false;$('#nom').focus();
});