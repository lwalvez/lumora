/* Lumora — Supabase: sessão anônima + sincronização do estado e dos arquivos.
   Chave publishable: é pública por design; quem protege os dados é a RLS. */
const SUPA_URL = 'https://fnobvslgrhddeztmikpu.supabase.co';
const SUPA_KEY = 'sb_publishable_jzbsFcq3HtEC38_m6dohCw_c021g0gV';
const DRIVE_BUCKET = 'lumora-drive';
const CLOUD_TIMEOUT = 8000;

// Tudo que viaja entre navegadores. Fora daqui de propósito:
// lumora-theme (preferência do aparelho) e lumora_groq_key (chave de API, fica só local).
const SYNC_KEYS = [
  'lumora-notes', 'lumora-fdecks', 'lumora-ffolders',
  'lumora_sim_history', 'lumora_drive', 'lumora_drive_folders',
  'lumora_nav_order', 'lumora_hidden_nav'
];

const sb = window.supabase.createClient(SUPA_URL, SUPA_KEY);
let CURRENT_USER = null;
window.CLOUD_OFF = false;

const TIMED_OUT = Symbol('timeout');
// a nuvem nunca pode travar o boot: sem isto, um backend mudo deixa o app sem navegação
const withTimeout = p => Promise.race([p, new Promise(r => setTimeout(() => r(TIMED_OUT), CLOUD_TIMEOUT))]);

function syncDot(state){ // '' | 'on' | 'err'
  const d = document.getElementById('sync-dot');
  if (d) d.className = 'sync-dot' + (state ? ' ' + state : '');
}

// Gate de sessão + traz o estado da nuvem para o localStorage (o app continua lendo de lá).
async function cloudInit(){
  const res = await withTimeout(sb.auth.getSession());
  if (res === TIMED_OUT || res.error) { window.CLOUD_OFF = true; syncDot('err'); return true; }
  let session = res.data && res.data.session;
  if (!session) {
    // Sem tela de login: a identidade e uma conta anonima deste navegador.
    // shortcut: anonimo nao atravessa navegadores, upgrade quando houver login de verdade
    const anon = await withTimeout(sb.auth.signInAnonymously());
    if (anon === TIMED_OUT || anon.error) { window.CLOUD_OFF = true; syncDot('err'); return true; }
    session = anon.data.session;
  }
  CURRENT_USER = session.user;

  const { data, error } = await sb.from('user_data').select('data').eq('user_id', CURRENT_USER.id).maybeSingle();
  if (error) { window.CLOUD_OFF = true; syncDot('err'); return true; }

  const cloud = data && data.data;
  if (cloud && Object.keys(cloud).length) {
    for (const k of SYNC_KEYS) {
      if (cloud[k] == null) localStorage.removeItem(k);
      else localStorage.setItem(k, cloud[k]);
    }
  } else {
    // primeira entrada nesta conta: sobe o que já existia neste navegador em vez de apagá-lo
    await pushNow();
  }
  syncDot('on');
  return true;
}

async function pushNow(){
  if (!CURRENT_USER || window.CLOUD_OFF) return;
  const payload = {};
  for (const k of SYNC_KEYS) { const v = localStorage.getItem(k); if (v != null) payload[k] = v; }
  const { error } = await sb.from('user_data')
    .upsert({ user_id: CURRENT_USER.id, data: payload, updated_at: new Date().toISOString() });
  syncDot(error ? 'err' : 'on');
}

let _syncT = null;
function cloudSync(){
  if (!CURRENT_USER || window.CLOUD_OFF) return;
  clearTimeout(_syncT);
  _syncT = setTimeout(pushNow, 800);
}

// Último push antes de fechar a aba (o debounce pode estar pendente).
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && _syncT) { clearTimeout(_syncT); pushNow(); } });

// ---- Arquivos da Mesa de estudos: bytes no Storage, caminho "<user_id>/<file_id>" ----
const filePath = id => CURRENT_USER.id + '/' + id;

async function cloudPutFile(id, blob){
  if (!CURRENT_USER || window.CLOUD_OFF) return;
  const { error } = await sb.storage.from(DRIVE_BUCKET)
    .upload(filePath(id), blob, { upsert: true, contentType: blob.type || 'application/octet-stream' });
  if (error) { syncDot('err'); throw error; } // quem chamou avisa o usuário
}
async function cloudGetFile(id){
  if (!CURRENT_USER || window.CLOUD_OFF) return null;
  const { data, error } = await sb.storage.from(DRIVE_BUCKET).download(filePath(id));
  return error ? null : data;
}
async function cloudDelFile(id){
  if (!CURRENT_USER || window.CLOUD_OFF) return;
  await sb.storage.from(DRIVE_BUCKET).remove([filePath(id)]);
}

function userEmail(){ return CURRENT_USER ? CURRENT_USER.email : ''; }
