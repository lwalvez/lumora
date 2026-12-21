/* Lumora — Supabase client + cloud sync (publishable/anon key, RLS protege os dados) */
const SUPA_URL = 'https://qnhfpivbsvfkmahxrnnu.supabase.co';
const SUPA_KEY = 'sb_publishable_16O_A7uBIiNryBMTclWKVA_kmvhtnKV';
const LOGIN_URL = '../index.html';
const CLOUD_TIMEOUT = 6000;
const LOCAL_MODE_KEY = 'lumora-local-mode'; // ligado pelo login quando a nuvem não responde

const sb = window.supabase.createClient(SUPA_URL, SUPA_KEY);
let CURRENT_USER = null;
window.CLOUD_OFF = false; // backend inacessível → app segue em modo local (dados no localStorage)

const TIMED_OUT = Symbol('timeout');
// a nuvem nunca pode travar o boot: sem isto, um backend mudo deixa o app sem navegação
function withTimeout(p){
  return Promise.race([p, new Promise(r => setTimeout(() => r(TIMED_OUT), CLOUD_TIMEOUT))]);
}

// Gate + carrega dados da nuvem para o localStorage (código existente lê de lá)
async function cloudInit(){
  // modo local já decidido no login: não tenta a nuvem nem exige sessão (senão volta pro login em loop)
  if(localStorage.getItem(LOCAL_MODE_KEY) === '1'){ window.CLOUD_OFF = true; return true; }
  let res;
  try{ res = await withTimeout(sb.auth.getSession()); }catch(e){ res = TIMED_OUT; }
  if(res === TIMED_OUT){ window.CLOUD_OFF = true; localStorage.setItem(LOCAL_MODE_KEY,'1'); return true; }
  const session = res && res.data && res.data.session;
  if(!session){ window.location.href = LOGIN_URL; return false; }
  CURRENT_USER = session.user;
  try{
    const r = await withTimeout(sb.from('user_data').select('data').eq('user_id',CURRENT_USER.id).maybeSingle());
    if(r === TIMED_OUT){ window.CLOUD_OFF = true; localStorage.setItem(LOCAL_MODE_KEY,'1'); return true; }
    const d = r.data && r.data.data;
    if(d){
      if(d.fdecks)  localStorage.setItem('lumora-fdecks',  JSON.stringify(d.fdecks));
      if(d.ffolders)localStorage.setItem('lumora-ffolders',JSON.stringify(d.ffolders));
      if(d.notes)   localStorage.setItem('lumora-notes',   JSON.stringify(d.notes));
    }
  }catch(e){ console.warn('cloud load falhou',e); }
  return true;
}

// Sync (debounced) — manda o estado todo para a nuvem
let _syncT=null;
function cloudSync(){
  if(window.CLOUD_OFF || !CURRENT_USER) return;
  clearTimeout(_syncT);
  _syncT=setTimeout(async()=>{
    const payload={
      fdecks:  JSON.parse(localStorage.getItem('lumora-fdecks')||'[]'),
      ffolders:JSON.parse(localStorage.getItem('lumora-ffolders')||'[]'),
      notes:   JSON.parse(localStorage.getItem('lumora-notes')||'[]'),
    };
    try{
      await sb.from('user_data').upsert({ user_id:CURRENT_USER.id, data:payload, updated_at:new Date().toISOString() });
      const dot=document.getElementById('sync-dot'); if(dot){dot.classList.add('ok');setTimeout(()=>dot.classList.remove('ok'),1200);}
    }catch(e){ console.warn('cloud sync falhou',e); }
  },700);
}

async function cloudLogout(){
  localStorage.removeItem(LOCAL_MODE_KEY); // sair = tentar a nuvem de novo no próximo login
  if(!window.CLOUD_OFF){ try{ await withTimeout(sb.auth.signOut()); }catch(e){} }
  window.location.href = LOGIN_URL;
}
function userEmail(){ return CURRENT_USER ? CURRENT_USER.email : (window.CLOUD_OFF ? 'modo local' : ''); }
