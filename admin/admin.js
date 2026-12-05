const $=s=>document.querySelector(s);
const login=$('#login'), panel=$('#panel');

/* ===== Affichage selon l'état de connexion ===== */
async function show(session){
  login.hidden=!!session;
  panel.hidden=!session;
  if(session) await load();
}
db.auth.onAuthStateChange((_event,session)=>{
  /* setTimeout : évite d'appeler Supabase à l'intérieur du callback d'authentification */
  setTimeout(()=>show(session),0);
});

/* ===== Connexion / déconnexion ===== */
$('#login-form').addEventListener('submit',async e=>{
  e.preventDefault();
  const err=$('#login-err');err.textContent='';
  const email=$('#email').value.trim(), password=$('#pwd').value;
  if(!email||!password){err.textContent='Renseigne ton e-mail et ton mot de passe.';return}
  const {error}=await db.auth.signInWithPassword({email,password});
  if(error)err.textContent='E-mail ou mot de passe incorrect.';
  else $('#pwd').value='';
});
$('#logout').addEventListener('click',()=>db.auth.signOut());
$('#refresh').addEventListener('click',load);

/* ===== Chargement de la liste ===== */
function cell(tr,text,cls){
  const td=document.createElement('td');
  td.textContent=text;           /* textContent : jamais de HTML injecté */
  if(cls)td.className=cls;
  tr.appendChild(td);
}
async function load(){
  const err=$('#list-err'), rows=$('#rows');
  err.textContent='';rows.replaceChildren();
  const {data,error}=await db.from('demandes').select('*').order('created_at',{ascending:false});
  if(error){err.textContent='Impossible de charger les demandes : '+error.message;return}
  $('#count').textContent=`(${data.length})`;
  $('#empty').hidden=data.length>0;
  for(const d of data){
    const tr=document.createElement('tr');
    cell(tr,new Date(d.created_at).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}));
    cell(tr,d.nom);cell(tr,d.prenom);cell(tr,d.mail);cell(tr,d.tel);
    cell(tr,d.qty_orange,'n');cell(tr,d.qty_pomme,'n');cell(tr,d.qty_mangue,'n');
    cell(tr,d.qty_orange+d.qty_pomme+d.qty_mangue,'n');
    rows.appendChild(tr);
  }
}