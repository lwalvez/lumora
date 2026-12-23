/* ===== Lumora app — vanilla, deterministic mock ===== */

// theme
function setThemeIcon(){
  const b=document.getElementById('themeBtn');if(!b)return;
  const dark=document.documentElement.getAttribute('data-theme')==='dark';
  b.innerHTML=`<svg class="ic"><use href="#ic-${dark?'sun':'moon'}"/></svg>`;
}
function toggleTheme(){
  const r=document.documentElement;
  const next=r.getAttribute('data-theme')==='dark'?'light':'dark';
  r.setAttribute('data-theme',next);localStorage.setItem('lumora-theme',next);setThemeIcon();
}
document.documentElement.setAttribute('data-theme',localStorage.getItem('lumora-theme')||'dark');

// ---- navigation ----
const TITLES={today:'Hoje',flashcards:'Flashcards',notes:'Notas',study:'Estudar',import:'Importar',drive:'Mesa de estudos',sim:'Simulados',settings:'Configurações',tutor:'Tutor IA'};
function go(view){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.getElementById('view-'+view).classList.add('active');
  document.querySelectorAll('.navlink').forEach(l=>l.classList.toggle('active',l.dataset.view===view));
  document.getElementById('title').textContent=TITLES[view];
  document.querySelector('main').scrollTo(0,0);
  if(view==='notes')renderNotes();
  if(view==='flashcards')renderFlash();
}
function studyNow(){startSession();go('study');}

// ---- data ----
const CARDS=[
  {q:'Qual a função da mitocôndria?',a:'Produção de energia (ATP) via respiração celular.',src:'Bio_cap4.pdf · p.12',bloom:'Lembrar'},
  {q:'Defina a 2ª Lei de Newton.',a:'F = m·a — a força resultante é igual à massa vezes a aceleração.',src:'Fisica_aula3.pdf · p.7',bloom:'Entender'},
  {q:'O que estabelece o princípio da legalidade (art. 5º)?',a:'Ninguém será obrigado a fazer ou deixar de fazer algo senão em virtude de lei.',src:'CF88.pdf · p.3',bloom:'Lembrar'},
  {q:'Explique a fase clara da fotossíntese.',a:'Ocorre nos tilacoides; converte luz em ATP e NADPH, liberando O₂.',src:'Bio_cap5.pdf · p.18',bloom:'Aplicar'},
  {q:'O que é uma transação ACID?',a:'Atomicidade, Consistência, Isolamento e Durabilidade — garantias de banco de dados.',src:'SystemDesign.pdf · p.44',bloom:'Entender'},
];
const GRADES=[['Errei','<1min','g0'],['Difícil','~10min','g1'],['Bom','2 dias','g2'],['Fácil','5 dias','g3']];

// ---- study session ----
let sIdx=0,sFlip=false,STUDY_CARDS=CARDS,SESSION_LEN=5,studyBack='today',sResults=[],cardDir='next';
function startSession(cards,back){
  STUDY_CARDS=(cards&&cards.length)?cards:CARDS;
  SESSION_LEN=cards&&cards.length?cards.length:5;
  studyBack=back||'today';
  sResults=[];sIdx=0;cardDir='next';sBusy=false;renderCard();
}
function renderCard(){
  const el=document.getElementById('session');
  if(sIdx>=SESSION_LEN){el.innerHTML=doneScreen();return;}
  sFlip=false;
  const c=STUDY_CARDS[sIdx%STUDY_CARDS.length];
  const pct=Math.round((sIdx/SESSION_LEN)*100);
  el.innerHTML=`
    <div class="sess-top">
      <span class="x" onclick="go(studyBack)"><svg class="ic"><use href="#ic-close"/></svg></span>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <span class="muted" style="font-size:14px">${sIdx+1}/${SESSION_LEN}</span>
      <span class="x" id="fsBtn" onclick="toggleFs()" title="Tela cheia"><svg class="ic"><use href="#ic-expand"/></svg></span>
    </div>
    <div class="flashcard" id="fc" onclick="flip()">
      <div class="fc-inner">
        <div class="fc-face glass">
          <div class="lbl">${esc(c.bloom)} · Active Recall</div>
          <div class="q">${esc(c.q)}</div>
          <div class="fc-src"><svg class="ic"><use href="#ic-file"/></svg> ${esc(c.src)}</div>
        </div>
        <div class="fc-face fc-back glass glass-strong">
          <div class="lbl">Resposta</div>
          <div class="a">${esc(c.a)}</div>
          <div class="fc-src"><svg class="ic"><use href="#ic-file"/></svg> ${esc(c.src)}</div>
        </div>
      </div>
    </div>
    <div class="answers">
      <div class="ans no" onclick="grade(0)"><svg class="ic"><use href="#ic-close"/></svg> Não memorizei</div>
      <div class="ans yes" onclick="grade(1)"><svg class="ic"><use href="#ic-check"/></svg> Aprendi</div>
    </div>
    <div class="sess-keys muted">
      <span onclick="prevCard()">⬅️ voltar</span>
      <span onclick="flip()">space virar</span>
      <span>⬆️ aprendi · ⬇️ não</span>
      <span onclick="nextCard()">próximo ➡️</span>
    </div>`;
  animateCardIn();syncFsIcon();
}
// troca de card SEM delay: renderiza na hora; entrada curta e não-bloqueante
let sBusy=false;
function animateCardIn(){
  const fc=document.getElementById('fc'); if(!fc||!fc.animate)return;
  const x=cardDir==='prev'?-22:22;
  fc.animate(
    [{opacity:.45,transform:`translateX(${x}px)`},{opacity:1,transform:'none'}],
    {duration:120,easing:'cubic-bezier(.16,.84,.44,1)',fill:'both'}
  );
}
function leaveThen(cb){cb();} // sem saída — instantâneo
// tela cheia da sessão de estudo
function toggleFs(){
  const el=document.getElementById('view-study');
  if(!document.fullscreenElement){ if(el.requestFullscreen)el.requestFullscreen(); }
  else if(document.exitFullscreen) document.exitFullscreen();
}
function syncFsIcon(){
  const b=document.getElementById('fsBtn'); if(!b)return;
  b.innerHTML=`<svg class="ic"><use href="#ic-${document.fullscreenElement?'shrink':'expand'}"/></svg>`;
}
document.addEventListener('fullscreenchange',syncFsIcon);
function flip(){
  const fc=document.getElementById('fc'); if(!fc)return;
  const inner=fc.querySelector('.fc-inner'); if(!inner)return;
  sFlip=!sFlip;
  fc.classList.toggle('flip',sFlip);
  if(inner.animate){
    inner.animate(
      [{transform:`rotateY(${sFlip?0:180}deg)`},{transform:`rotateY(${sFlip?180:0}deg)`}],
      {duration:600,easing:'cubic-bezier(.2,.75,.2,1)',fill:'both'}
    );
  }
}
function grade(i){
  if(sBusy)return;
  const ok=(i===1);sResults[sIdx]=ok;
  const fc=document.getElementById('fc');
  const advance=()=>{cardDir='next';sIdx++;renderCard();};
  if(fc&&fc.animate){
    sBusy=true;
    const col=ok?'57,255,20':'255,42,42'; // neon verde acerto / neon vermelho erro
    const ring=a=>`0 0 0 2px rgba(${col},${a}), 0 0 12px 2px rgba(${col},${a*.85}), 0 0 26px 6px rgba(${col},${a*.55}), 0 0 48px 14px rgba(${col},${a*.3})`;
    fc.animate([
      {boxShadow:ring(0)},
      {boxShadow:ring(1),offset:.4},
      {boxShadow:ring(0)}
    ],{duration:360,easing:'ease-out'});
    setTimeout(()=>{sBusy=false;advance();},200);
  }else{advance();}
}
function redoWrong(){const w=STUDY_CARDS.filter((c,i)=>sResults[i]===false);startSession(w,studyBack);}
function redoAll(){startSession(STUDY_CARDS,studyBack);}
function nextCard(){if(sBusy)return;cardDir='next';leaveThen(()=>{sIdx++;renderCard();});}
function prevCard(){if(sBusy||sIdx<=0)return;cardDir='prev';leaveThen(()=>{sIdx--;renderCard();});}
// keyboard controls (only in study view)
document.addEventListener('keydown',e=>{
  const v=document.getElementById('view-study');
  if(!v||!v.classList.contains('active'))return;
  if(e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]'))return; // digitando → ignora atalhos
  if(typeof uiModalOpen==='function'&&uiModalOpen())return; // diálogo aberto → ignora atalhos
  // tela final: → refaz tudo · ← refaz os que errei (só quando a tela de resultado está visível)
  if(sIdx>=SESSION_LEN){
    if(!document.querySelector('.done-wrap'))return; // Test/Match ativo → ignora teclas
    if(e.key==='ArrowRight'){e.preventDefault();redoAll();}
    else if(e.key==='ArrowLeft'){e.preventDefault();if(sResults.some(r=>r===false))redoWrong();}
    return;
  }
  switch(e.key){
    case ' ':e.preventDefault();flip();break;
    case 'ArrowUp':e.preventDefault();grade(1);break;
    case 'ArrowDown':e.preventDefault();grade(0);break;
    case 'ArrowRight':e.preventDefault();nextCard();break;
    case 'ArrowLeft':e.preventDefault();prevCard();break;
  }
});

// ---- done screen + study modes ----
const MODES=[
  {k:'learn',n:'Learn',e:'🧠',d:'IA + repetição espaçada adaptam as perguntas e reforçam o que você erra. Mistura múltipla escolha, digitação e V/F.'},
  {k:'test',n:'Test',e:'📝',d:'Gera provas automáticas: múltipla escolha, V/F, escrita e correspondência. Refaça quantas vezes quiser.'},
  {k:'match',n:'Match',e:'⚡️',d:'Minijogo: combine termos e definições o mais rápido possível. Cronometrado.'},
  {k:'blast',n:'Blast',e:'🚀',d:'Jogo colaborativo em equipes. Alunos respondem certo para avançar.',tag:'Escolas'},
  {k:'qchat',n:'Q-Chat',e:'💬',d:'Tutor conversacional com IA: faz perguntas, explica conceitos e conduz a sessão.',tag:'Pro'},
  {k:'expert',n:'Expert Solutions',e:'🎓',d:'Explicações passo a passo de exercícios de livros didáticos.',tag:'Pro'},
];
function doneScreen(){
  const ok=sResults.filter(r=>r===true).length;
  const err=sResults.filter(r=>r===false).length;
  const total=ok+err,pct=total?Math.round(ok/total*100):0;
  return `<div class="done-wrap">
    <div class="sess-done glass">
      <div class="big emo">${pct>=80?'🎉':pct>=50?'💪':'📚'}</div>
      <h2 style="margin:14px 0 4px">Sessão concluída!</h2>
      <p class="muted" style="margin-bottom:20px">${total} cards · ${pct}% de acerto · +${ok*10} XP</p>
      <div class="score">
        <div class="sc yes"><svg class="ic"><use href="#ic-check"/></svg><div><b>${ok}</b><span>aprendi</span></div></div>
        <div class="sc no"><svg class="ic"><use href="#ic-close"/></svg><div><b>${err}</b><span>errei</span></div></div>
      </div>
      <div style="display:flex;gap:12px;justify-content:center;margin-top:24px;flex-wrap:wrap">
        ${err?`<button class="btn btn-glass" onclick="redoWrong()"><svg class="ic"><use href="#ic-close"/></svg> Refazer os que errei (${err}) <kbd>←</kbd></button>`:''}
        <button class="btn btn-grad" onclick="redoAll()"><svg class="ic"><use href="#ic-brain"/></svg> Refazer todos <kbd>→</kbd></button>
        <button class="btn btn-glass" onclick="exportSessionToDrive('Sessão de estudo')"><span class="nav-emo emo">📁</span> Exportar para o Drive</button>
        <button class="btn btn-ghost" onclick="go(studyBack)">Voltar</button>
      </div>
    </div>
    <div class="modes glass">
      <h3><svg class="ic"><use href="#ic-spark"/></svg> Modos</h3>
      ${MODES.map(m=>`
        <div class="mode" onclick="startMode('${m.k}')">
          <span class="me emo">${m.e}</span>
          <div><div class="mn">${m.n}${m.tag?` <span class="mtag">${m.tag}</span>`:''}</div>
          <div class="md">${m.d}</div></div>
        </div>`).join('')}
    </div>
  </div>`;
}
function showDone(){sIdx=SESSION_LEN;sFlip=false;document.getElementById('session').innerHTML=doneScreen();}
function startMode(k){
  if(k==='learn'){startSession(STUDY_CARDS,studyBack);return;}
  if(k==='test'){openTestSetup();return;}
  if(k==='match'){startMatch();return;}
  toast(k==='blast'?'Blast é para turmas/escolas — disponível no plano Schools.':'Recurso em breve nesta demo.');
}

// helpers
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function sample(arr,n){return shuffle(arr).slice(0,n);}
function norm(s){return(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,'').trim();}
// toast unificado — ver função toast(msg,cls) mais abaixo (pill #dv-toast, suporta erro)

// ---- TEST mode (gerador de simulados a partir do deck) ----
let TEST=[],testCfg={n:10,types:['mc','tf','wr'],timed:false},testT0=0,testTick=null,testGraded=false;
const TYPE_META={mc:{n:'Múltipla escolha',e:'🔘'},tf:{n:'Verdadeiro / Falso',e:'⚖️'},wr:{n:'Escrita',e:'✍️'}};

function openTestSetup(){
  const max=(STUDY_CARDS||[]).length||0;
  if(!max){toast('Sem cards para gerar prova');go(studyBack);return;}
  const counts=[5,10,15,20].filter(n=>n<max);counts.push(max);
  const uniq=[...new Set(counts)].filter(n=>n>0);
  const el=document.getElementById('session');
  el.innerHTML=`
    <div class="sess-top"><span class="x" onclick="showDone()"><svg class="ic"><use href="#ic-close"/></svg></span>
      <b style="flex:1">📝 Montar simulado</b></div>
    <div class="t-setup glass" style="max-width:640px;margin:0 auto;padding:22px;border-radius:var(--r-lg)">
      <h3 style="margin-bottom:6px">Personalize sua prova</h3>
      <p class="muted" style="font-size:13.5px;margin-bottom:18px">${max} cards disponíveis neste conjunto.</p>

      <div class="set-lbl" style="font-weight:600;margin-bottom:8px">Nº de questões</div>
      <div id="ts-count" class="ts-chips" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px">
        ${uniq.map(n=>`<button type="button" class="chip ts-chip${n===Math.min(10,max)?' on':''}" data-n="${n}" onclick="tsPick(this)">${n===max?'Todas ('+n+')':n}</button>`).join('')}
      </div>

      <div class="set-lbl" style="font-weight:600;margin-bottom:8px">Tipos de questão</div>
      <div id="ts-types" class="ts-chips" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px">
        ${Object.entries(TYPE_META).map(([k,m])=>`<button type="button" class="chip ts-chip on" data-t="${k}" onclick="tsToggleType(this)"><span class="nav-emo emo">${m.e}</span> ${m.n}</button>`).join('')}
      </div>

      <label class="ts-row" style="display:flex;align-items:center;gap:10px;margin-bottom:22px;cursor:pointer">
        <input type="checkbox" id="ts-timed"> <span>⏱️ Cronometrar a prova</span>
      </label>

      <button class="btn btn-grad" style="width:100%" onclick="startTestFromSetup()">Gerar simulado</button>
    </div>`;
  if(window.twemoji)twemoji.parse(el);
}
function tsPick(btn){
  btn.parentElement.querySelectorAll('.ts-chip').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');
}
function tsToggleType(btn){
  const on=btn.parentElement.querySelectorAll('.ts-chip.on');
  if(btn.classList.contains('on')&&on.length<=1){toast('Escolha ao menos um tipo');return;}
  btn.classList.toggle('on');
}
function startTestFromSetup(){
  const nBtn=document.querySelector('#ts-count .ts-chip.on');
  const types=[...document.querySelectorAll('#ts-types .ts-chip.on')].map(b=>b.dataset.t);
  testCfg={n:nBtn?+nBtn.dataset.n:10,types:types.length?types:['mc','tf','wr'],timed:document.getElementById('ts-timed').checked};
  startTest();
}
function buildTest(){
  const cards=shuffle(STUDY_CARDS||[]);
  const answers=(STUDY_CARDS||[]).map(c=>c.a);
  const types=testCfg.types.length?testCfg.types:['mc','tf','wr'];
  const n=Math.min(cards.length,testCfg.n||10);
  return cards.slice(0,n).map(c=>{
    let type=types[Math.floor(Math.random()*types.length)];
    if(type==='mc'){
      const seen=new Set([norm(c.a)]);
      const pool=answers.filter(a=>{const k=norm(a);if(seen.has(k))return false;seen.add(k);return true;});
      if(pool.length<1)type='wr';
      else return{type:'mc',q:c.q,correct:c.a,opts:shuffle([c.a,...sample(pool,Math.min(3,pool.length))])};
    }
    if(type==='tf'){const good=Math.random()<0.5;const shown=good?c.a:(sample(answers.filter(a=>a!==c.a),1)[0]||c.a);return{type:'tf',q:c.q,correct:c.a,shown,answer:good};}
    return{type:'wr',q:c.q,correct:c.a};
  });
}
function startTest(){
  TEST=buildTest();testGraded=false;
  renderTest();
  testT0=Date.now();stopTestTimer();
  if(testCfg.timed)testTick=setInterval(updTestTimer,1000);
}
function stopTestTimer(){if(testTick){clearInterval(testTick);testTick=null;}}
function fmtDur(ms){const s=Math.floor(ms/1000);return s<60?s+'s':Math.floor(s/60)+'m'+String(s%60).padStart(2,'0')+'s';}
function updTestTimer(){const el=document.getElementById('test-timer');if(el)el.textContent=fmtDur(Date.now()-testT0);}
function renderTest(){
  const el=document.getElementById('session');
  el.innerHTML=`
    <div class="sess-top"><span class="x" onclick="stopTestTimer();showDone()"><svg class="ic"><use href="#ic-close"/></svg></span>
      <b style="flex:1">📝 Simulado</b>
      ${testCfg.timed?`<span class="chip" style="gap:6px">⏱️ <span id="test-timer" class="tabular">0s</span></span>`:''}
      <span class="chip" style="gap:6px">📊 <span id="test-prog" class="tabular">0/${TEST.length}</span></span></div>
    <div class="t-progbar bar" style="margin:0 0 16px"><i id="test-fill" style="width:0%"></i></div>
    <div id="test-body">${TEST.map((q,i)=>testQuestion(q,i)).join('')}</div>
    <button class="btn btn-grad" id="test-grade" style="width:100%;margin-top:8px" onclick="gradeTest()">Corrigir prova</button>`;
  if(window.twemoji)twemoji.parse(el);
  updTestProgress();
}
function testQuestion(q,i){
  const tag=`<span class="t-tag">${TYPE_META[q.type].e} ${TYPE_META[q.type].n}</span>`;
  let body='';
  if(q.type==='mc'){
    body=q.opts.map(o=>`<label class="t-opt"><input type="radio" name="q${i}" value="${esc(o)}" onchange="updTestProgress()"> ${esc(o)}</label>`).join('');
  }else if(q.type==='tf'){
    body=`<div class="t-claim">Afirmação: <b>${esc(q.shown)}</b></div>
      <label class="t-opt"><input type="radio" name="q${i}" value="true" onchange="updTestProgress()"> Verdadeiro</label>
      <label class="t-opt"><input type="radio" name="q${i}" value="false" onchange="updTestProgress()"> Falso</label>`;
  }else{
    body=`<input class="t-input" id="q${i}" placeholder="Sua resposta…" oninput="updTestProgress()">`;
  }
  return `<div class="t-q glass" id="tq${i}"><div class="t-num">${i+1}. ${tag}</div><div class="t-qtext">${esc(q.q)}</div>${body}</div>`;
}
function isAnswered(q,i){
  if(q.type==='wr'){const el=document.getElementById('q'+i);return !!(el&&el.value.trim());}
  return !!document.querySelector(`input[name=q${i}]:checked`);
}
function updTestProgress(){
  if(testGraded)return;
  const done=TEST.filter((q,i)=>isAnswered(q,i)).length;
  const p=document.getElementById('test-prog'),f=document.getElementById('test-fill');
  if(p)p.textContent=`${done}/${TEST.length}`;
  if(f)f.style.width=(TEST.length?done/TEST.length*100:0)+'%';
}
function gradeTest(){
  testGraded=true;stopTestTimer();
  const time=Date.now()-testT0;
  let ok=0;const byType={},wrong=[];
  TEST.forEach((q,i)=>{
    let correct=false,box=document.getElementById('tq'+i);
    if(q.type==='wr'){const inp=document.getElementById('q'+i);correct=norm((inp||{}).value||'')===norm(q.correct);if(inp)inp.disabled=true;}
    else{const sel=document.querySelector(`input[name=q${i}]:checked`);const v=sel?sel.value:null;
      correct=q.type==='mc'?(v===q.correct):(v===String(q.answer));
      document.querySelectorAll(`input[name=q${i}]`).forEach(x=>x.disabled=true);}
    byType[q.type]=byType[q.type]||{ok:0,total:0};byType[q.type].total++;if(correct)byType[q.type].ok++;
    if(correct)ok++;else wrong.push(q);
    q._wrong=!correct;
    box.classList.add(correct?'t-ok':'t-bad');
    if(!correct){const ans=q.type==='tf'?(q.answer?'Verdadeiro':'Falso'):q.correct;
      box.insertAdjacentHTML('beforeend',`<div class="t-ans"><svg class="ic"><use href="#ic-check"/></svg> Resposta: ${esc(ans)}</div>`);}
  });
  const pct=Math.round(ok/TEST.length*100);
  const emo=pct>=80?'🎉':pct>=50?'💪':'📚';
  const color=pct>=70?'var(--success)':pct>=50?'var(--warning)':'var(--danger,#ff5a5a)';
  const breakdown=Object.entries(byType).map(([k,v])=>`<span class="t-brk">${TYPE_META[k].e} ${v.ok}/${v.total}</span>`).join('');
  document.getElementById('test-body').insertAdjacentHTML('beforebegin',
    `<div class="t-result glass" style="text-align:center">
      <div class="big emo" style="font-size:40px">${emo}</div>
      <div class="stat" style="color:${color};margin-top:4px">${ok}/${TEST.length}</div>
      <div class="stat-lbl">${pct}% de acerto${testCfg.timed?` · ⏱️ ${fmtDur(time)}`:''} · +${ok*10} XP</div>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px">${breakdown}</div>
    </div>`);
  const rc=document.querySelector('#session .t-result');if(rc)rc.scrollIntoView({behavior:'smooth',block:'center'});
  if(window.twemoji)twemoji.parse(document.getElementById('session'));
  document.getElementById('test-grade').outerHTML=
    `<div style="display:flex;gap:10px;margin-top:8px;flex-wrap:wrap">
      ${wrong.length?`<button class="btn btn-glass" onclick="retryWrongTest()"><svg class="ic"><use href="#ic-close"/></svg> Refazer erros (${wrong.length})</button>`:''}
      <button class="btn btn-grad" style="flex:1" onclick="startTest()">Nova prova</button>
      <button class="btn btn-glass" onclick="exportTestToDrive()"><span class="nav-emo emo">📁</span> Exportar</button>
      <button class="btn btn-ghost" onclick="showDone()">Modos</button></div>`;
}
function retryWrongTest(){
  const w=TEST.filter(q=>q._wrong).map(q=>{const c={...q};delete c._wrong;return c;});
  if(!w.length)return;TEST=w;testGraded=false;renderTest();testT0=Date.now();
  stopTestTimer();if(testCfg.timed)testTick=setInterval(updTestTimer,1000);
}
function exportTestToDrive(){
  const cards=TEST.map(q=>({q:q.q,a:q.type==='tf'?`${q.answer?'Verdadeiro':'Falso'} — ${q.shown}`:q.correct}));
  const results=TEST.map(q=>q._wrong===undefined?undefined:!q._wrong);
  exportSessionToDrive('Simulado',cards,results);
}

// ---- MATCH mode ----
let MATCH={};
function startMatch(){
  const cards=sample(STUDY_CARDS,Math.min(6,STUDY_CARDS.length));
  const tiles=shuffle(cards.flatMap((c,i)=>[{id:i,t:'q',x:c.q},{id:i,t:'a',x:c.a}]));
  MATCH={tiles,sel:null,done:0,n:cards.length,start:Date.now(),timer:null};
  renderMatch();
  MATCH.timer=setInterval(()=>{const t=document.getElementById('m-time');if(t)t.textContent=((Date.now()-MATCH.start)/1000).toFixed(1)+'s';},100);
}
function renderMatch(){
  const el=document.getElementById('session');
  el.innerHTML=`
    <div class="sess-top"><span class="x" onclick="stopMatch();showDone()"><svg class="ic"><use href="#ic-close"/></svg></span>
      <b style="flex:1">⚡️ Match</b><span class="muted" id="m-time">0.0s</span></div>
    <div class="match-grid">${MATCH.tiles.map((t,i)=>
      `<div class="mtile glass" data-i="${i}" onclick="pickTile(${i})">${esc(t.x)}</div>`).join('')}</div>`;
}
function pickTile(i){
  const tiles=MATCH.tiles,el=document.querySelector(`.mtile[data-i="${i}"]`);
  if(!el||el.classList.contains('gone')||el.classList.contains('sel'))return;
  if(MATCH.sel===null){MATCH.sel=i;el.classList.add('sel');return;}
  if(MATCH.sel===i)return;
  const a=tiles[MATCH.sel],b=tiles[i],ela=document.querySelector(`.mtile[data-i="${MATCH.sel}"]`);
  if(a.id===b.id&&a.t!==b.t){
    el.classList.add('gone');ela.classList.add('gone');MATCH.sel=null;MATCH.done++;
    if(MATCH.done===MATCH.n)finishMatch();
  }else{
    el.classList.add('bad');ela.classList.add('bad');const s=MATCH.sel;MATCH.sel=null;
    setTimeout(()=>{document.querySelectorAll('.mtile.bad,.mtile.sel').forEach(x=>x.classList.remove('bad','sel'));},500);
  }
}
function stopMatch(){clearInterval(MATCH.timer);}
function finishMatch(){
  stopMatch();const time=((Date.now()-MATCH.start)/1000).toFixed(1);
  document.getElementById('session').innerHTML=`<div class="sess-done glass">
    <div class="big emo">⚡️</div><h2 style="margin:14px 0 4px">Combinou tudo!</h2>
    <p class="muted" style="margin-bottom:20px">Tempo: <b>${time}s</b></p>
    <div style="display:flex;gap:10px;justify-content:center">
      <button class="btn btn-grad" onclick="startMatch()">Jogar de novo</button>
      <button class="btn btn-glass" onclick="exportSessionToDrive('Match')"><span class="nav-emo emo">📁</span> Exportar para o Drive</button>
      <button class="btn btn-ghost" onclick="showDone()">Modos</button></div></div>`;
}

// ---- tutor ----
const CHAT=[
  {r:'ai',t:'Olá! Sou seu tutor. Pergunte sobre qualquer material que você importou — eu explico e cito a fonte. <span class="emo">📚</span>',
   cite:'',acts:['Me teste em Biologia','Explique o Ciclo de Krebs']}
];
const REPLIES={
  default:{t:'Boa pergunta. Com base no seu material: o conceito se conecta diretamente ao que você estudou ontem. Quer que eu gere flashcards sobre isso?',cite:'Bio_cap4.pdf · p.12',acts:['Gerar flashcards','Me teste']},
  krebs:{t:'O Ciclo de Krebs ocorre na matriz mitocondrial. Ele oxida o acetil-CoA, gerando NADH, FADH₂, ATP e CO₂ — alimentando a cadeia respiratória. Pense nele como a "usina" que abastece a fase final da respiração celular.',cite:'Bio_cap4.pdf · p.14',acts:['Gerar flashcards','Explique mais simples (Feynman)']}
};
function renderChat(){
  document.getElementById('msgs').innerHTML=CHAT.map(m=>`
    <div class="msg ${m.r} ${m.r==='ai'?'glass':''}">
      ${m.t}
      ${m.cite?`<div class="cite"><svg class="ic"><use href="#ic-file"/></svg> Fonte: ${m.cite}</div>`:''}
      ${m.acts&&m.acts.length?`<div class="acts">${m.acts.map(a=>`<button onclick="quickAsk('${a}')">${a}</button>`).join('')}</div>`:''}
    </div>`).join('');
  const box=document.getElementById('msgs');box.scrollTop=box.scrollHeight;
}
function quickAsk(t){document.getElementById('chat-in').value=t;sendChat();}
async function sendChat(){
  const inp=document.getElementById('chat-in'),txt=inp.value.trim();if(!txt)return;
  CHAT.push({r:'user',t:esc(txt),raw:txt});inp.value='';renderChat();
  if(aiReady()){ // IA real
    CHAT.push({r:'ai',t:'…'});renderChat();
    try{
      const msgs=[{role:'system',content:'Você é o Tutor IA do Lumora, um app de estudos. Responda em português, de forma didática e concisa.'}];
      CHAT.filter(m=>m.t!=='…').forEach(m=>msgs.push({role:m.r==='user'?'user':'assistant',content:m.raw||htmlToText(m.t)}));
      const ans=await groqChat(msgs);
      CHAT[CHAT.length-1]={r:'ai',t:esc(ans).replace(/\n/g,'<br>'),raw:ans};
    }catch(e){CHAT[CHAT.length-1]={r:'ai',t:'⚠️ Erro Groq: '+esc(e.message)+'. Confira a chave em Configurações.'};}
    renderChat();return;
  }
  setTimeout(()=>{ // fallback mock (sem chave)
    const r=REPLIES[/krebs/i.test(txt)?'krebs':'default'];
    CHAT.push({r:'ai',t:r.t,cite:r.cite,acts:r.acts});renderChat();
  },450);
}

// ---- Tutor · ações da conversa ----
function htmlToText(h){const d=document.createElement('div');d.innerHTML=String(h).replace(/<br\s*\/?>/gi,'\n');return (d.textContent||'').trim();}
function chatPlain(){return CHAT.map(m=>`${m.r==='user'?'Você':'Tutor IA'}: ${htmlToText(m.t)}`).join('\n\n');}
function chatCopy(){
  navigator.clipboard.writeText(chatPlain()).then(()=>toast('Conversa copiada ✓')).catch(()=>toast('Falha ao copiar','err'));
}
function chatTxt(){
  const blob=new Blob([chatPlain()],{type:'text/plain;charset=utf-8'});
  const u=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=u;a.download='lumora-tutor-'+new Date().toISOString().slice(0,10)+'.txt';a.click();
  setTimeout(()=>URL.revokeObjectURL(u),3000);
}
async function chatClear(){
  if(!await uiConfirm('Limpar conversa','Toda a conversa com o Tutor IA será apagada.','Limpar'))return;
  CHAT.length=0;
  CHAT.push({r:'ai',t:'Olá! Sou seu tutor. Pergunte sobre qualquer material que você importou — eu explico e cito a fonte. <span class="emo">📚</span>',cite:'',acts:['Me teste em Biologia','Explique o Ciclo de Krebs']});
  renderChat();
}
function chatPDF(){
  const rows=CHAT.map(m=>`<div class="m ${m.r}"><b>${m.r==='user'?'Você':'Tutor IA'}</b><p>${esc(htmlToText(m.t)).replace(/\n/g,'<br>')}</p></div>`).join('');
  const old=document.getElementById('print-frame');if(old)old.remove();
  const fr=document.createElement('iframe');fr.id='print-frame';
  fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(fr);
  const doc=fr.contentDocument||fr.contentWindow.document;
  doc.open();
  doc.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Tutor IA — Conversa</title>
    <style>body{font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:720px;margin:32px auto;padding:0 20px;color:#1a1a2e}
    h1{font-size:20px;border-bottom:2px solid #7c5cff;padding-bottom:10px}
    .meta{color:#888;font-size:12px;margin-bottom:22px}
    .m{margin:0 0 16px;padding:12px 16px;border-radius:12px;page-break-inside:avoid}
    .m.user{background:#efeaff;border-left:3px solid #7c5cff}
    .m.ai{background:#f4f5f8;border-left:3px solid #34e0a1}
    .m b{display:block;font-size:12px;color:#7c5cff;margin-bottom:4px}
    .m.ai b{color:#1aa47a}.m p{margin:0;font-size:14px;line-height:1.55;white-space:pre-wrap}</style></head>
    <body><h1>Lumora · Tutor IA</h1><div class="meta">Conversa exportada em ${new Date().toLocaleString('pt-BR')}</div>${rows}</body></html>`);
  doc.close();
  toast('Abrindo impressão — escolha "Salvar como PDF"');
  setTimeout(()=>{try{fr.contentWindow.focus();fr.contentWindow.print();}catch(e){toast('Não consegui abrir a impressão','err');}},400);
}
function toast(msg,cls){
  let t=document.getElementById('dv-toast');
  if(!t){t=document.createElement('div');t.id='dv-toast';document.body.appendChild(t);}
  t.textContent=msg;t.className=cls==='err'?'err':'';t.classList.add('show');
  clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2200);
}

// ===== Diálogos in-app (substituem prompt/confirm/alert nativos) =====
let _uiRes=null;
function uiDialog({title,msg,input,value,placeholder,okLabel,cancelLabel,danger}){
  return new Promise(res=>{
    if(_uiRes)_uiRes(null); // fecha diálogo pendente, se houver
    _uiRes=res;
    let m=document.getElementById('ui-modal');
    if(!m){
      m=document.createElement('div');m.id='ui-modal';m.className='ui-modal';
      m.innerHTML='<div class="ui-bg" onclick="uiClose(null)"></div><div class="ui-box glass glass-strong" role="dialog" aria-modal="true"></div>';
      document.body.appendChild(m);
    }
    const box=m.querySelector('.ui-box');
    box.innerHTML=`
      <h3>${title||''}</h3>
      ${msg?`<p class="ui-msg">${msg}</p>`:''}
      ${input?`<input id="ui-in" class="t-input" placeholder="${esc(placeholder||'')}" value="${esc(value||'')}" autocomplete="off" spellcheck="false">`:''}
      <div class="ui-acts">
        <button class="btn btn-ghost" onclick="uiClose(null)">${cancelLabel||'Cancelar'}</button>
        <button class="btn ${danger?'ui-danger':'btn-grad'}" onclick="uiOk()">${okLabel||'OK'}</button>
      </div>`;
    m.classList.add('show');
    const inp=document.getElementById('ui-in');
    if(inp){setTimeout(()=>{inp.focus();inp.select();},60);inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();uiOk();}};}
    if(window.twemoji)twemoji.parse(box);
  });
}
function uiOk(){
  const inp=document.getElementById('ui-in');
  const val=inp?inp.value:true;
  const m=document.getElementById('ui-modal');if(m)m.classList.remove('show');
  const r=_uiRes;_uiRes=null;if(r)r(val);
}
function uiClose(v){
  const m=document.getElementById('ui-modal');if(m)m.classList.remove('show');
  const r=_uiRes;_uiRes=null;if(r)r(v===undefined?null:v);
}
function uiPrompt(title,value,placeholder,msg){return uiDialog({title,msg,input:true,value,placeholder,okLabel:'Salvar'});}
async function uiConfirm(title,msg,okLabel,danger){
  const r=await uiDialog({title,msg,okLabel:okLabel||'Confirmar',danger:danger!==false});
  return r!==null;
}
function uiModalOpen(){const m=document.getElementById('ui-modal');return !!(m&&m.classList.contains('show'));}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&uiModalOpen()){e.preventDefault();e.stopImmediatePropagation();uiClose(null);}
});

// ---- import ----
const SOURCES=[['file','PDF'],['cam','Foto / Scanner'],['play','YouTube'],['link','Link'],['mic','Áudio'],['text','Texto'],['grad','Notion'],['library','Google Drive'],['crystal','OneDrive']];
function renderImport(){
  document.getElementById('imp-grid').innerHTML=SOURCES.map(s=>`
    <div class="imp glass" onclick="fakeImport('${s[1]}')">
      <div class="e"><svg class="ic"><use href="#ic-${s[0]}"/></svg></div><h4>${s[1]}</h4></div>`).join('');
}
function fakeImport(name){
  const box=document.getElementById('imp-result');
  box.style.display='block';
  box.innerHTML=`<h3><svg><use href="#ic-spark"/></svg> Processando ${name}…</h3><div class="bar"><i id="imp-bar" style="width:0"></i></div>`;
  let p=0;const iv=setInterval(()=>{p+=20;document.getElementById('imp-bar').style.width=p+'%';
    if(p>=100){clearInterval(iv);impDone(name);}},220);
}
function impDone(name){
  document.getElementById('imp-result').innerHTML=`
    <h3><svg><use href="#ic-check"/></svg> ${name} processado pela IA</h3>
    <div class="row"><span><span class="emo">🃏</span> <b>&nbsp;34 flashcards</b>&nbsp;gerados</span><span class="pill ok">pronto</span></div>
    <div class="row"><span><span class="emo">📋</span> <b>&nbsp;Resumo</b>&nbsp;com 8 conceitos-chave</span><span class="pill ok">pronto</span></div>
    <div class="row"><span><span class="emo">❓</span> <b>&nbsp;Quiz</b>&nbsp;de 12 questões (Bloom)</span><span class="pill ok">pronto</span></div>
    <div class="row"><span><span class="emo">🗺️</span> <b>&nbsp;Mapa mental</b>&nbsp;gerado</span><span class="pill ok">pronto</span></div>
    <button class="btn btn-grad" style="margin-top:16px" onclick="studyNow()">Estudar agora <svg class="ic"><use href="#ic-arrow"/></svg></button>`;
}

// ---- notes (repositório estilo Notion, persiste em localStorage) ----
const NOTE_TAGS={Biologia:'#34E0A1',Física:'#46D6FF',Direito:'#FFC34D',Geral:'#8B7CFF',Idiomas:'#FF6FD8'};
const SEED_NOTES=[
  {id:'n1',title:'Respiração celular — resumo',tag:'Biologia',
   body:'Glicólise → Ciclo de Krebs → Cadeia transportadora de elétrons.\n\n• Glicólise ocorre no citoplasma, gera 2 ATP.\n• Krebs na matriz mitocondrial, libera CO₂ e NADH.\n• Fosforilação oxidativa produz ~34 ATP.\n\nDúvida: revisar diferença entre fermentação láctica e alcoólica.',
   updated:Date.now()-3600e3},
  {id:'n2',title:'Leis de Newton',tag:'Física',
   body:'1ª (Inércia): corpo mantém estado sem força resultante.\n2ª: F = m·a.\n3ª (Ação-reação): forças em pares, mesma intensidade, sentidos opostos.\n\nExemplo de prova: bloco em plano inclinado — decompor peso.',
   updated:Date.now()-86400e3},
  {id:'n3',title:'Direitos fundamentais (art. 5º)',tag:'Direito',
   body:'Princípio da legalidade, isonomia, devido processo legal.\n\nCláusulas pétreas não podem ser abolidas por emenda.\nDecorar incisos mais cobrados: I (igualdade), XXXV (inafastabilidade da jurisdição), LXIX (mandado de segurança).',
   updated:Date.now()-2*86400e3},
];
let NOTES=[],activeNote=null,noteFilter='Todas',saveTimer=null;
function loadNotes(){
  try{NOTES=JSON.parse(localStorage.getItem('lumora-notes'))||SEED_NOTES;}
  catch(e){NOTES=SEED_NOTES;}
  if(!NOTES.length)NOTES=SEED_NOTES;
}
function persistNotes(){localStorage.setItem('lumora-notes',JSON.stringify(NOTES));if(window.cloudSync)cloudSync();}
function timeAgo(t){
  const d=(Date.now()-t)/1000;
  if(d<60)return'agora';if(d<3600)return Math.floor(d/60)+'min';
  if(d<86400)return Math.floor(d/3600)+'h';return Math.floor(d/86400)+'d';
}
function renderNotes(){
  if(!NOTES.length)loadNotes();
  // tag filter chips
  const tags=['Todas',...Object.keys(NOTE_TAGS)];
  document.getElementById('notes-tags').innerHTML=tags.map(t=>
    `<span class="ntag ${noteFilter===t?'on':''}" onclick="setNoteFilter('${t}')">${t}</span>`).join('');
  // list
  const q=(document.getElementById('note-search').value||'').toLowerCase();
  let list=[...NOTES].sort((a,b)=>b.updated-a.updated);
  if(noteFilter!=='Todas')list=list.filter(n=>n.tag===noteFilter);
  if(q)list=list.filter(n=>(n.title+n.body).toLowerCase().includes(q));
  document.getElementById('notes-items').innerHTML=list.length?list.map(n=>`
    <div class="nitem ${activeNote===n.id?'on':''}" onclick="openNote('${n.id}')">
      <h4>${esc(n.title)||'Sem título'}<span class="dot-tag" style="background:${NOTE_TAGS[n.tag]||'#888'}"></span></h4>
      <p>${esc(n.body)||'Vazio…'}</p>
      <div class="when">${n.tag} · ${timeAgo(n.updated)}</div>
    </div>`).join(''):`<div class="muted" style="text-align:center;padding:30px;font-size:14px">Nenhuma nota encontrada.</div>`;
  // editor
  if(activeNote&&!NOTES.find(n=>n.id===activeNote))activeNote=null;
  renderEditor();
}
function setNoteFilter(t){noteFilter=t;renderNotes();}
function openNote(id){activeNote=id;renderNotes();}
function newNote(){
  const n={id:'n'+Date.now(),title:'',tag:'Geral',body:'',updated:Date.now()};
  NOTES.unshift(n);persistNotes();activeNote=n.id;renderNotes();
  setTimeout(()=>{const t=document.querySelector('.ed-title');if(t)t.focus();},50);
}
async function deleteNote(id){
  if(!await uiConfirm('Excluir nota','Esta ação não pode ser desfeita.','Excluir'))return;
  NOTES=NOTES.filter(n=>n.id!==id);persistNotes();
  if(activeNote===id)activeNote=null;renderNotes();
}
function editNote(field,val){
  const n=NOTES.find(x=>x.id===activeNote);if(!n)return;
  n[field]=val;n.updated=Date.now();
  clearTimeout(saveTimer);
  const meta=document.getElementById('ed-status');
  if(meta)meta.textContent='salvando…';
  saveTimer=setTimeout(()=>{
    persistNotes();
    // refresh only list (keep editor focus)
    const items=document.getElementById('notes-items');
    if(items){
      const q=(document.getElementById('note-search').value||'').toLowerCase();
      let list=[...NOTES].sort((a,b)=>b.updated-a.updated);
      if(noteFilter!=='Todas')list=list.filter(x=>x.tag===noteFilter);
      if(q)list=list.filter(x=>(x.title+x.body).toLowerCase().includes(q));
      items.innerHTML=list.map(x=>`
        <div class="nitem ${activeNote===x.id?'on':''}" onclick="openNote('${x.id}')">
          <h4>${esc(x.title)||'Sem título'}<span class="dot-tag" style="background:${NOTE_TAGS[x.tag]||'#888'}"></span></h4>
          <p>${esc(x.body)||'Vazio…'}</p><div class="when">${x.tag} · ${timeAgo(x.updated)}</div></div>`).join('');
    }
    if(meta)meta.innerHTML='<svg class="ic"><use href="#ic-check"/></svg> salvo';
  },500);
}
function setNoteTag(t){const n=NOTES.find(x=>x.id===activeNote);if(!n)return;n.tag=t;n.updated=Date.now();persistNotes();renderNotes();}
function renderEditor(){
  const el=document.getElementById('note-editor');
  const n=NOTES.find(x=>x.id===activeNote);
  if(!n){
    el.innerHTML=`<div class="note-empty">
      <svg class="ic"><use href="#ic-note"/></svg>
      <h3 style="color:var(--text);margin-bottom:6px">Suas notas</h3>
      <p>Selecione uma nota ou crie uma nova.<br>Tudo salvo automaticamente no navegador.</p>
      <button class="btn btn-grad" style="margin-top:18px" onclick="newNote()"><svg class="ic"><use href="#ic-plus"/></svg> Nova nota</button>
    </div>`;return;
  }
  el.innerHTML=`
    <div class="ed-top">
      <div class="ed-meta" id="ed-status"><svg class="ic"><use href="#ic-check"/></svg> salvo · ${timeAgo(n.updated)}</div>
      <div class="ed-actions">
        <button onclick="genFlashcards()" title="Gerar flashcards com IA"><svg class="ic"><use href="#ic-spark"/></svg></button>
        <button class="danger" onclick="deleteNote('${n.id}')" title="Excluir"><svg class="ic"><use href="#ic-trash"/></svg></button>
      </div>
    </div>
    <input class="ed-title" placeholder="Título da nota" value="${esc(n.title)}" oninput="editNote('title',this.value)">
    <div class="ed-tagsel">${Object.keys(NOTE_TAGS).map(t=>
      `<span class="ntag ${n.tag===t?'on':''}" onclick="setNoteTag('${t}')">${t}</span>`).join('')}</div>
    <textarea class="ed-body" placeholder="Escreva aqui… (Markdown simples, salvo automaticamente)" oninput="editNote('body',this.value)">${esc(n.body)}</textarea>
    <div class="ed-foot">
      <button class="btn btn-grad btn-sm" onclick="genFlashcards()"><svg class="ic"><use href="#ic-spark"/></svg> Gerar flashcards</button>
      <button class="btn btn-ghost btn-sm" onclick="studyNow()"><svg class="ic"><use href="#ic-brain"/></svg> Estudar</button>
    </div>`;
}
function genFlashcards(){
  const n=NOTES.find(x=>x.id===activeNote);if(!n)return;
  const foot=document.querySelector('.ed-foot');
  if(foot)foot.innerHTML=`<span class="muted" style="font-size:14px;display:flex;gap:8px;align-items:center"><svg class="ic"><use href="#ic-spark"/></svg> IA gerando flashcards de "${esc(n.title)||'nota'}"…</span>`;
  setTimeout(()=>{if(foot)foot.innerHTML=`
    <span class="pill ok" style="display:inline-flex;gap:6px;align-items:center;font-size:13px"><svg class="ic" style="width:14px;height:14px"><use href="#ic-check"/></svg> 8 flashcards gerados</span>
    <button class="btn btn-grad btn-sm" onclick="studyNow()">Estudar agora <svg class="ic"><use href="#ic-arrow"/></svg></button>`;},1100);
}

// ---- flashcards (decks + cards, persiste em localStorage) ----
const SEED_FDECKS=[
  {id:'fd1',e:'🧬',title:'Biologia Celular',cards:[
    {front:'Função da mitocôndria?',back:'Produzir energia (ATP) via respiração celular.'},
    {front:'O que são ribossomos?',back:'Organelas que sintetizam proteínas.'},
    {front:'Função do núcleo?',back:'Armazenar o DNA e controlar a célula.'},
    {front:'Fase clara da fotossíntese ocorre onde?',back:'Nos tilacoides do cloroplasto.'},
  ]},
  {id:'fd2',e:'⚛️',title:'Física — Mecânica',cards:[
    {front:'2ª Lei de Newton',back:'F = m·a'},
    {front:'Unidade de força no SI',back:'Newton (N) = kg·m/s²'},
    {front:'O que é energia cinética?',back:'Ec = ½·m·v²'},
  ]},
  {id:'fd3',e:'🇬🇧',title:'Inglês — Phrasal Verbs',cards:[
    {front:'give up',back:'desistir'},
    {front:'look after',back:'cuidar de'},
    {front:'run into',back:'encontrar por acaso'},
    {front:'put off',back:'adiar'},
  ]},
];
const SEED_FOLDERS=[{id:'fo1',name:'Vestibular'},{id:'fo2',name:'Idiomas'}];
let FDECKS=[],FFOLDERS=[],activeFDeck=null,activeFolder='all';
function loadFDecks(){
  try{FDECKS=JSON.parse(localStorage.getItem('lumora-fdecks'))||SEED_FDECKS;}
  catch(e){FDECKS=SEED_FDECKS;}
  if(!FDECKS.length)FDECKS=SEED_FDECKS;
  try{FFOLDERS=JSON.parse(localStorage.getItem('lumora-ffolders'))||SEED_FOLDERS;}
  catch(e){FFOLDERS=SEED_FOLDERS;}
}
function persistFDecks(){localStorage.setItem('lumora-fdecks',JSON.stringify(FDECKS));if(window.cloudSync)cloudSync();}
function persistFolders(){localStorage.setItem('lumora-ffolders',JSON.stringify(FFOLDERS));if(window.cloudSync)cloudSync();}
function setFolder(id){activeFolder=id;renderFlash();}
async function newFolder(){
  const n=await uiPrompt('Nova pasta','','Ex.: Vestibular, Idiomas…');if(n===null)return;
  const f={id:'fo'+Date.now(),name:(n.trim()||'Pasta')};
  FFOLDERS.push(f);persistFolders();activeFolder=f.id;renderFlash();
}
async function delFFolder(id){
  if(!await uiConfirm('Excluir pasta','Os decks dentro ficam sem pasta (não são apagados).','Excluir'))return;
  FFOLDERS=FFOLDERS.filter(f=>f.id!==id);
  FDECKS.forEach(d=>{if(d.folderId===id)d.folderId=null;});
  persistFolders();persistFDecks();activeFolder='all';renderFlash();
}
async function renameFFolder(id){
  const f=FFOLDERS.find(x=>x.id===id);if(!f)return;
  const n=await uiPrompt('Renomear pasta',f.name);if(n===null)return;
  f.name=n.trim()||f.name;persistFolders();renderFlash();
}
function setDeckFolder(deckId,folderId){
  const d=FDECKS.find(x=>x.id===deckId);if(!d)return;
  d.folderId=folderId||null;persistFDecks();renderFlash();
}
let _dragDeck=null;
function fcDrag(ev,id){_dragDeck=id;ev.dataTransfer.effectAllowed='move';try{ev.dataTransfer.setData('text/plain',id);}catch(e){}ev.currentTarget.classList.add('dragging');}
function fcDragEnd(ev){_dragDeck=null;ev.currentTarget.classList.remove('dragging');document.querySelectorAll('.ntag.drop-on').forEach(n=>n.classList.remove('drop-on'));}
function fcOver(ev,el){if(!_dragDeck)return;ev.preventDefault();ev.dataTransfer.dropEffect='move';el.classList.add('drop-on');}
function fcLeave(el){el.classList.remove('drop-on');}
function fcDrop(ev,folderId){ev.preventDefault();const id=_dragDeck||(ev.dataTransfer&&ev.dataTransfer.getData('text/plain'));document.querySelectorAll('.ntag.drop-on').forEach(n=>n.classList.remove('drop-on'));if(!id)return;_dragDeck=null;setDeckFolder(id,folderId);}
function curFolderId(){return(activeFolder!=='all'&&activeFolder!=='none')?activeFolder:null;}
function folderName(id){const f=FFOLDERS.find(x=>x.id===id);return f?f.name:'';}
function renderFlash(){
  if(!FDECKS.length)loadFDecks();
  const root=document.getElementById('fc-root');
  if(activeFDeck&&!FDECKS.find(d=>d.id===activeFDeck))activeFDeck=null;
  activeFDeck?renderFDeckDetail(root):renderFDeckGrid(root);
}
function renderFDeckGrid(root){
  const total=FDECKS.reduce((s,d)=>s+d.cards.length,0);
  // filtro por pasta
  let decks=FDECKS;
  if(activeFolder==='none')decks=FDECKS.filter(d=>!d.folderId);
  else if(activeFolder!=='all')decks=FDECKS.filter(d=>d.folderId===activeFolder);
  const cnt=id=>FDECKS.filter(d=>d.folderId===id).length;
  const chips=`
    <div class="fc-folders">
      <span class="ntag ${activeFolder==='all'?'on':''}" onclick="setFolder('all')">Todos · ${FDECKS.length}</span>
      ${FFOLDERS.map(f=>`<span class="ntag ${activeFolder===f.id?'on':''}" onclick="setFolder('${f.id}')" ondragover="fcOver(event,this)" ondragleave="fcLeave(this)" ondrop="fcDrop(event,'${f.id}')"><span class="emo">📁</span> ${esc(f.name)} · ${cnt(f.id)}</span>`).join('')}
      <span class="ntag ${activeFolder==='none'?'on':''}" onclick="setFolder('none')" ondragover="fcOver(event,this)" ondragleave="fcLeave(this)" ondrop="fcDrop(event,'')">Sem pasta · ${FDECKS.filter(d=>!d.folderId).length}</span>
      <span class="ntag add-folder" onclick="newFolder()">+ Nova pasta</span>
      ${(activeFolder!=='all'&&activeFolder!=='none')?`
        <span class="ntag mini-act" onclick="renameFFolder('${activeFolder}')"><svg class="ic"><use href="#ic-note"/></svg></span>
        <span class="ntag mini-act danger" onclick="delFFolder('${activeFolder}')"><svg class="ic"><use href="#ic-trash"/></svg></span>`:''}
    </div>`;
  root.innerHTML=`
    <div class="fc-bar">
      <div class="ttl"><span class="em emo">🃏</span> ${FDECKS.length} decks · ${total} flashcards</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" onclick="triggerSheetImport()"><svg class="ic"><use href="#ic-file"/></svg> Excel / CSV</button>
        <button class="btn btn-ghost btn-sm" onclick="importSheetUrl()"><svg class="ic"><use href="#ic-link"/></svg> Google Sheets</button>
        <button class="btn btn-grad btn-sm" onclick="newFDeck()"><svg class="ic"><use href="#ic-plus"/></svg> Novo deck</button>
      </div>
    </div>
    ${chips}
    <div class="fc-decks">
      ${decks.map(d=>`
        <div class="fcd glass" draggable="true" ondragstart="fcDrag(event,'${d.id}')" ondragend="fcDragEnd(event)" onclick="openFDeck('${d.id}')">
          <span class="em emo">${d.e}</span>
          <h4>${esc(d.title)}</h4>
          <div class="meta">${d.cards.length} cards${d.folderId?` · <span class="emo">📁</span> ${esc(folderName(d.folderId))}`:''}</div>
          <div class="go">
            <button class="btn btn-grad btn-sm" onclick="event.stopPropagation();studyFDeck('${d.id}')"><svg class="ic"><use href="#ic-brain"/></svg> Estudar</button>
          </div>
        </div>`).join('')}
      <div class="fcd add" onclick="newFDeck()"><svg class="ic"><use href="#ic-plus"/></svg>Criar novo deck${activeFolder!=='all'&&activeFolder!=='none'?' em '+esc(folderName(activeFolder)):''}</div>
    </div>`;
}
function renderFDeckDetail(root){
  const d=FDECKS.find(x=>x.id===activeFDeck);if(!d){activeFDeck=null;return renderFlash();}
  root.innerHTML=`
    <div class="fc-bar">
      <div class="ttl"><button class="btn btn-ghost btn-sm" onclick="activeFDeck=null;renderFlash()"><svg class="ic"><use href="#ic-arrow"/></svg></button>
        <span class="em emo">${d.e}</span> ${esc(d.title)}</div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-grad btn-sm" onclick="studyFDeck('${d.id}')" ${d.cards.length?'':'disabled style=opacity:.5'}><svg class="ic"><use href="#ic-brain"/></svg> Estudar (${d.cards.length})</button>
        <button class="btn btn-ghost btn-sm" onclick="exportFDeck('${d.id}')" ${d.cards.length?'':'disabled style=opacity:.5'}><span class="nav-emo emo">📁</span> Exportar</button>
        <button class="btn btn-ghost btn-sm" onclick="delFDeck('${d.id}')"><svg class="ic"><use href="#ic-trash"/></svg></button>
      </div>
    </div>
    <div class="panel glass" style="margin-bottom:16px">
      <div class="folder-pick">
        <span class="muted" style="font-size:13px;align-self:center">Pasta:</span>
        <span class="ntag ${!d.folderId?'on':''}" onclick="setDeckFolder('${d.id}','')">Sem pasta</span>
        ${FFOLDERS.map(f=>`<span class="ntag ${d.folderId===f.id?'on':''}" onclick="setDeckFolder('${d.id}','${f.id}')"><span class="emo">📁</span> ${esc(f.name)}</span>`).join('')}
        <span class="ntag add-folder" onclick="newFolderForDeck('${d.id}')">+ nova</span>
      </div>
    </div>
    <div class="panel glass">
      <div class="deck-lang">
        <span class="muted" style="font-size:13px">Traduzir verso para:</span>
        <select onchange="setDeckLang(this)">
          ${DECK_LANGS.map(l=>`<option value="${l.c}" ${(d.lang||'')===l.c?'selected':''}>${l.n}</option>`).join('')}
        </select>
        ${d.lang?`<span class="muted" style="font-size:12px">deixe o verso vazio → traduz a frente</span>`:''}
      </div>
      <div class="card-add">
        <input id="cf" placeholder="Frente (pergunta)" onkeydown="if(event.key==='Enter')addCard()">
        <input id="cb" placeholder="${d.lang?'Verso (auto — vazio p/ traduzir)':'Verso (resposta)'}" onkeydown="if(event.key==='Enter')addCard()">
        <button class="btn btn-grad" onclick="addCard()" aria-label="Adicionar"><svg class="ic"><use href="#ic-plus"/></svg></button>
      </div>
      <div class="clist">
        ${d.cards.length?d.cards.map((c,i)=>`
          <div class="crow">
            <div class="cf">${esc(c.front)}</div>
            <div class="cb">${esc(c.back)}</div>
            <span class="cdel" onclick="delCard(${i})"><svg class="ic"><use href="#ic-trash"/></svg></span>
          </div>`).join(''):`<div class="muted" style="text-align:center;padding:24px;font-size:14px">Nenhum card. Adicione acima.</div>`}
      </div>
    </div>`;
}
function openFDeck(id){activeFDeck=id;renderFlash();}
function exportFDeck(id){
  const d=FDECKS.find(x=>x.id===id);if(!d)return;
  if(!d.cards.length){toast('Deck vazio — nada para exportar');return;}
  const cards=d.cards.map(c=>({q:c.front,a:c.back}));
  exportSessionToDrive('Flashcards · '+d.title,cards);
}
async function newFDeck(){
  const title=await uiPrompt('Novo deck','Novo deck','Nome do deck');if(title===null)return;
  const d={id:'fd'+Date.now(),e:'🃏',title:title.trim()||'Novo deck',cards:[],folderId:curFolderId()};
  FDECKS.unshift(d);persistFDecks();activeFDeck=d.id;renderFlash();
}
async function newFolderForDeck(deckId){
  const n=await uiPrompt('Nova pasta','','Nome da pasta');if(n===null)return;
  const f={id:'fo'+Date.now(),name:(n.trim()||'Pasta')};
  FFOLDERS.push(f);persistFolders();setDeckFolder(deckId,f.id);
}
async function delFDeck(id){
  const d=FDECKS.find(x=>x.id===id);if(!d)return;
  if(!await uiConfirm(`Excluir "${esc(d.title)}"`,'O deck e todos os cards dele serão apagados.','Excluir'))return;
  FDECKS=FDECKS.filter(x=>x.id!==id);persistFDecks();activeFDeck=null;renderFlash();
}
// ---- tradução automática do verso ----
const DECK_LANGS=[
  {c:'',n:'— sem tradução —'},
  {c:'en',n:'Inglês'},{c:'es',n:'Espanhol'},{c:'fr',n:'Francês'},
  {c:'de',n:'Alemão'},{c:'it',n:'Italiano'},{c:'pt',n:'Português'},
  {c:'ja',n:'Japonês'},{c:'zh-CN',n:'Chinês'},{c:'ru',n:'Russo'},
  {c:'ko',n:'Coreano'},{c:'ar',n:'Árabe'}
];
function setDeckLang(sel){
  const d=FDECKS.find(x=>x.id===activeFDeck);if(!d)return;
  d.lang=sel.value;persistFDecks();renderFlash();
}
async function translateText(text,lang){
  if(!lang||!text)return '';
  try{ // Google translate (gtx) — grátis, sem chave, detecta idioma de origem
    const url='https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl='+encodeURIComponent(lang)+'&dt=t&q='+encodeURIComponent(text);
    const r=await fetch(url);if(!r.ok)throw new Error(r.status);
    const j=await r.json();
    const out=(j[0]||[]).map(s=>s&&s[0]).filter(Boolean).join('').trim();
    if(out)return out;
    throw new Error('vazio');
  }catch(e){ // fallback: Groq, se tiver chave
    if(aiReady()){
      try{return (await groqChat([
        {role:'system',content:'Translate the user text to the language with ISO code "'+lang+'". Reply with ONLY the translation, no quotes, no notes.'},
        {role:'user',content:text}
      ])).trim();}catch(_){}
    }
    return '';
  }
}
async function addCard(){
  const d=FDECKS.find(x=>x.id===activeFDeck);if(!d)return;
  const cf=document.getElementById('cf'),cb=document.getElementById('cb');
  const front=cf.value.trim();let back=cb.value.trim();
  if(!front){cf.focus();return;}
  if(!back){
    if(!d.lang){cb.focus();return;}
    const btn=document.querySelector('.card-add .btn-grad');
    if(btn)btn.disabled=true;cb.placeholder='traduzindo…';
    back=await translateText(front,d.lang);
    if(btn)btn.disabled=false;
    if(!back){toast('Falha ao traduzir — preencha o verso à mão','err');cb.focus();return;}
  }
  d.cards.push({front,back});persistFDecks();renderFlash();
  setTimeout(()=>{const n=document.getElementById('cf');if(n)n.focus();},30);
}
function delCard(i){
  const d=FDECKS.find(x=>x.id===activeFDeck);if(!d)return;
  d.cards.splice(i,1);persistFDecks();renderFlash();
}
function studyFDeck(id){
  const d=FDECKS.find(x=>x.id===id);if(!d||!d.cards.length)return;
  const cards=d.cards.map(c=>({q:c.front,a:c.back,bloom:'Flashcard',src:d.title}));
  startSession(cards,'flashcards');go('study');
}

// ---- import Excel / CSV / Google Sheets ----
function triggerSheetImport(){document.getElementById('sheet-file').click();}
function handleSheetFile(input){
  const f=input.files&&input.files[0];if(!f)return;
  const name=f.name.replace(/\.[^.]+$/,'');
  const ext=(f.name.split('.').pop()||'').toLowerCase();
  const r=new FileReader();
  if(ext==='xlsx'||ext==='xls'){
    if(typeof XLSX==='undefined'){toast('Leitor de Excel não carregou (precisa de internet). Salve como CSV e tente.','err');input.value='';return;}
    r.onload=e=>{
      try{
        const wb=XLSX.read(new Uint8Array(e.target.result),{type:'array'});
        const ws=wb.Sheets[wb.SheetNames[0]];
        buildDeckFromRows(XLSX.utils.sheet_to_json(ws,{header:1,defval:''}),name);
      }catch(err){toast('Erro ao ler o Excel.','err');}
    };
    r.readAsArrayBuffer(f);
  }else{
    r.onload=e=>buildDeckFromRows(parseCSV(e.target.result),name);
    r.readAsText(f);
  }
  input.value='';
}
function parseCSV(text){
  text=text.replace(/^﻿/,'');
  const head=(text.split(/\r?\n/)[0]||'');
  const delim=head.indexOf('\t')>=0?'\t':(head.split(';').length>head.split(',').length?';':',');
  const rows=[];let row=[],cur='',q=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(q){
      if(ch==='"'){if(text[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;
    }else if(ch==='"')q=true;
    else if(ch===delim){row.push(cur);cur='';}
    else if(ch==='\n'){row.push(cur);rows.push(row);row=[];cur='';}
    else if(ch!=='\r')cur+=ch;
  }
  if(cur!==''||row.length){row.push(cur);rows.push(row);}
  return rows;
}
function buildDeckFromRows(rows,name){
  const HEAD=/^(front|frente|pergunta|termo|term|q|question|word|palavra)$/i;
  const HEAD2=/^(back|verso|resposta|defini[cç][aã]o|def|a|answer|tradu[cç][aã]o|meaning)$/i;
  const cards=[];
  rows.forEach((r,idx)=>{
    const front=(r[0]==null?'':r[0]).toString().trim();
    const back=(r[1]==null?'':r[1]).toString().trim();
    if(idx===0&&HEAD.test(front)&&HEAD2.test(back))return;
    if(!front||!back)return;
    cards.push({front,back});
  });
  if(!cards.length){toast('Nenhum card válido. Use 2 colunas: frente | verso.','err');return;}
  const d={id:'fd'+Date.now(),e:'📊',title:(name||'Planilha').slice(0,40),cards,folderId:curFolderId()};
  FDECKS.unshift(d);persistFDecks();activeFDeck=d.id;go('flashcards');
}
async function importSheetUrl(){
  const url=await uiDialog({title:'📊 Importar do Google Sheets',
    msg:'A planilha precisa estar pública ou compartilhada por link, com 2 colunas: frente | verso.',
    input:true,placeholder:'https://docs.google.com/spreadsheets/…',okLabel:'Importar'});
  if(!url)return;
  const m=url.match(/\/d\/([a-zA-Z0-9-_]+)/);
  if(!m){toast('Link inválido — cole o endereço completo da planilha.','err');return;}
  const gid=(url.match(/[#&?]gid=(\d+)/)||[])[1]||'0';
  const csvUrl=`https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv&gid=${gid}`;
  toast('Importando planilha…');
  fetch(csvUrl).then(res=>{if(!res.ok)throw 0;return res.text();})
    .then(t=>buildDeckFromRows(parseCSV(t),'Google Sheets'))
    .catch(()=>toast('Não consegui acessar. Deixe a planilha pública (Compartilhar → qualquer um com o link) ou importe como CSV/Excel.','err'));
}

// Twemoji: converte todo emoji em SVG colorido (visível em qualquer SO/navegador)
let _emojiMO=null,_emojiT=null;
function parseEmoji(){
  if(!window.twemoji)return;
  twemoji.parse(document.body,{base:'https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/',folder:'svg',ext:'.svg'});
}
function startEmoji(){
  if(!window.twemoji)return;
  parseEmoji();
  _emojiMO=new MutationObserver(()=>{clearTimeout(_emojiT);_emojiT=setTimeout(()=>{
    _emojiMO.disconnect();parseEmoji();_emojiMO.observe(document.body,{childList:true,subtree:true});
  },50);});
  _emojiMO.observe(document.body,{childList:true,subtree:true});
}

// ===== Groq (IA) =====
const GROQ_KEY='lumora_groq_key',GROQ_MODEL='lumora_groq_model',AI_BASE='lumora_ai_base';
function groqKey(){return localStorage.getItem(GROQ_KEY)||'';}
function groqModel(){return localStorage.getItem(GROQ_MODEL)||'llama-3.3-70b-versatile';}
// Cada <option> carrega seu data-base, entao provedor e modelo nunca dessincronizam.
// Sem escolha salva: usa o proxy, mas nao tira de quem ja tem chave propria funcionando.
function aiBase(){return localStorage.getItem(AI_BASE)||(groqKey()?'https://api.groq.com/openai/v1':'/api');}
// Proxy do proprio site: a credencial fica no servidor, o navegador nao manda chave.
function aiProxy(){return aiBase()==='/api';}
function aiReady(){return aiProxy()||!!groqKey();}
function pickedBase(){const o=document.getElementById('groq-model')?.selectedOptions?.[0];return o?.dataset.base||aiBase();}
async function groqChat(messages,maxTokens){
  const key=groqKey();if(!aiProxy()&&!key)throw new Error('sem chave');
  const body={model:groqModel(),messages,temperature:0.6};
  if(maxTokens)body.max_tokens=maxTokens;
  const res=await fetch(aiBase()+'/chat/completions',{
    method:'POST',
    headers:key?{'Content-Type':'application/json','Authorization':'Bearer '+key}:{'Content-Type':'application/json'},
    body:JSON.stringify(body)
  });
  if(!res.ok){let d='';try{d=(await res.json()).error?.message||''}catch(e){}throw new Error((res.status)+(d?' · '+d:''));}
  const j=await res.json();return j.choices?.[0]?.message?.content?.trim()||'(resposta vazia)';
}
function loadGroqSettings(){
  const k=document.getElementById('groq-key'),m=document.getElementById('groq-model');
  if(k)k.value=groqKey();
  if(m)m.value=aiProxy()?'proxy':groqModel();
}
function setGroqStatus(msg,cls){const el=document.getElementById('groq-status');if(!el)return;el.textContent=msg;el.className='set-status '+(cls||'muted');}
function saveGroq(){
  const k=document.getElementById('groq-key').value.trim(),m=document.getElementById('groq-model').value;
  if(k)localStorage.setItem(GROQ_KEY,k);else localStorage.removeItem(GROQ_KEY);
  if(m!=='proxy')localStorage.setItem(GROQ_MODEL,m);
  localStorage.setItem(AI_BASE,pickedBase());
  setGroqStatus(pickedBase()==='/api'?'✓ Pronto. IA do Lumora, sem chave.':(k?'✓ Chave salva. Tutor IA ativado.':'Chave removida — Tutor IA em modo demo.'),'ok');
}
function clearGroq(){
  localStorage.removeItem(GROQ_KEY);
  const k=document.getElementById('groq-key');if(k)k.value='';
  setGroqStatus('Chave removida — Tutor IA em modo demo.','ok');
}
async function testGroq(){
  const k=document.getElementById('groq-key').value.trim();
  if(!k&&pickedBase()!=='/api'){setGroqStatus('Cole uma chave primeiro.','err');return;}
  if(k)localStorage.setItem(GROQ_KEY,k);const _m=document.getElementById('groq-model').value;if(_m!=='proxy')localStorage.setItem(GROQ_MODEL,_m);localStorage.setItem(AI_BASE,pickedBase());
  setGroqStatus('Testando…','muted');
  try{const r=await groqChat([{role:'user',content:'responda apenas: ok'}]);setGroqStatus('✓ Conectado. Resposta: '+r.slice(0,40),'ok');}
  catch(e){setGroqStatus('✗ Falhou: '+e.message,'err');}
}
function toggleGroqKey(){const k=document.getElementById('groq-key');if(k)k.type=k.type==='password'?'text':'password';}

// ===== Simulados (gerador via IA) =====
let simQuiz=[];
function simSetStatus(m,c){const el=document.getElementById('sim-status');if(el){el.textContent=m;el.className='set-status '+(c||'muted');}}
function parseQuiz(txt){
  let s=txt.trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim();
  const a=s.indexOf('['),b=s.lastIndexOf(']');if(a>=0&&b>a)s=s.slice(a,b+1);
  const arr=JSON.parse(s);
  return arr.map(q=>({q:String(q.q||q.question||''),options:(q.options||q.alternativas||[]).map(String),
    answer:Number(q.answer??q.correct??q.resposta??0),explanation:String(q.explanation||q.explicacao||'')}))
    .filter(q=>q.q&&q.options.length>=2);
}
async function genSim(){
  const topic=document.getElementById('sim-topic').value.trim();
  if(!topic){simSetStatus('Digite um tema.','err');return;}
  if(!aiReady()){simSetStatus('IA indisponível — escolha um modelo em Configurações.','err');return;}
  const n=Math.min(70,Math.max(1,parseInt(document.getElementById('sim-count').value,10)||10));
  const diff=document.getElementById('sim-diff').value;
  const btn=document.getElementById('sim-gen');btn.disabled=true;
  simSetStatus('Gerando simulado…','muted');document.getElementById('sim-body').innerHTML='';
  try{
    const ultra=/ultra/i.test(diff);
    const sys='Você gera simulados de múltipla escolha. Responda APENAS com um array JSON válido, sem texto extra, sem markdown. '+
      'Cada item: {"q":"pergunta","options":["a","b","c","d"],"answer":<índice 0-3 da correta>,"explanation":"por que"}. Em português.'+
      (ultra?' MODO ULTRA DIFÍCIL: questões de nível especialista/olimpíada, exigindo raciocínio profundo e várias etapas. '+
        'Use pegadinhas sutis, distratores muito plausíveis e próximos da resposta certa, casos-limite e exceções pouco conhecidas. '+
        'Nada de perguntas triviais ou de definição direta. A explicação deve justificar a correta E por que cada distrator falha.':'');
    const user=`Crie ${n} questões de nível ${diff} sobre: ${topic}. Retorne só o JSON.`;
    const raw=await groqChat([{role:'system',content:sys},{role:'user',content:user}],Math.min(32000,Math.max(2000,n*230)));
    simQuiz=parseQuiz(raw);
    if(!simQuiz.length)throw new Error('não consegui interpretar as questões');
    simSetStatus('✓ '+simQuiz.length+' questões geradas.','ok');
    simCurId=uid('sim');
    simHist.unshift({id:simCurId,topic,diff,n:simQuiz.length,date:Date.now(),quiz:simQuiz,score:null});
    simHist=simHist.slice(0,50);saveSimHist();renderSimHist();
    renderSimQuiz();
  }catch(e){simSetStatus('✗ Erro: '+e.message,'err');}
  finally{btn.disabled=false;}
}
let simState=[],simT0=0,simTick=null;
function simStop(){if(simTick){clearInterval(simTick);simTick=null;}}
function renderSimQuiz(){
  const box=document.getElementById('sim-body');
  simState=simQuiz.map(()=>null);
  box.innerHTML=`
    <div class="sim-head glass" style="display:flex;align-items:center;gap:10px;position:sticky;top:0;z-index:5;padding:12px 16px;border-radius:var(--r-md);margin-bottom:14px">
      <b style="flex:1">🧪 Simulado · ${simQuiz.length} questões</b>
      <span class="chip" style="gap:6px">⏱️ <span id="sim-timer" class="tabular">0s</span></span>
      <span class="chip" style="gap:6px">✅ <span id="sim-score" class="tabular">0</span></span>
    </div>
    <div class="bar" style="margin-bottom:16px"><i id="sim-fill" style="width:0%"></i></div>
    `+simQuiz.map((q,i)=>`
    <div class="panel glass sim-q" id="simq-${i}">
      <div class="qh"><span class="n">${i+1}.</span><span>${esc(q.q)}</span></div>
      ${q.options.map((o,j)=>`<label class="sim-opt" data-opt="${j}" onclick="simPick(${i},${j})">
        <input type="radio" name="simq-${i}" value="${j}"> <span>${esc(o)}</span></label>`).join('')}
      <div class="sim-exp" style="display:none">${esc(q.explanation)}</div>
    </div>`).join('')+
    `<div id="sim-actions" class="set-actions"><button class="btn btn-ghost" onclick="simFinish()">Ver resultado</button>
       <button class="btn" onclick="simStop();go('sim');document.getElementById('sim-body').innerHTML='';document.getElementById('sim-topic').focus()">Novo tema</button></div>`;
  simT0=Date.now();simStop();
  simTick=setInterval(()=>{const t=document.getElementById('sim-timer');if(t)t.textContent=fmtDur(Date.now()-simT0);},1000);
  if(window.twemoji)twemoji.parse(box);
  box.scrollIntoView({behavior:'smooth',block:'start'});
}
function simPick(i,j){
  if(simState[i]!==null)return; // questão já respondida
  simState[i]=j;
  const q=simQuiz[i];
  document.querySelectorAll(`#simq-${i} .sim-opt`).forEach(el=>{
    const o=Number(el.dataset.opt);
    if(o===q.answer)el.classList.add('correct');
    else if(o===j)el.classList.add('wrong');
    const inp=el.querySelector('input');inp.disabled=true;if(o===j)inp.checked=true;
  });
  const exp=document.querySelector(`#simq-${i} .sim-exp`);if(exp&&q.explanation)exp.style.display='block';
  const done=simState.filter(x=>x!==null).length;
  const score=simState.reduce((s,x,k)=>s+(x===simQuiz[k].answer?1:0),0);
  const sc=document.getElementById('sim-score');if(sc)sc.textContent=score;
  const f=document.getElementById('sim-fill');if(f)f.style.width=done/simQuiz.length*100+'%';
  if(done===simQuiz.length)simFinish();
}
function simFinish(){
  simStop();
  if(document.getElementById('sim-result'))return;
  const time=Date.now()-simT0;
  const score=simState.reduce((s,x,k)=>s+(x===simQuiz[k].answer?1:0),0);
  const answered=simState.filter(x=>x!==null).length;
  const wrong=simState.reduce((n,x,k)=>n+((x!==null&&x!==simQuiz[k].answer)?1:0),0);
  const pct=Math.round(score/simQuiz.length*100);
  const emo=pct>=80?'🎉':pct>=50?'💪':'📚';
  const color=pct>=70?'var(--success)':pct>=50?'var(--warning)':'var(--danger,#ff5a5a)';
  simQuiz.forEach((q,i)=>{if(simState[i]===null){document.querySelectorAll(`#simq-${i} .sim-opt`).forEach(el=>{if(Number(el.dataset.opt)===q.answer)el.classList.add('correct');el.querySelector('input').disabled=true;});const exp=document.querySelector(`#simq-${i} .sim-exp`);if(exp&&q.explanation)exp.style.display='block';}});
  const card=document.createElement('div');card.className='panel glass sim-score';card.id='sim-result';card.style.cssText='margin-bottom:16px;text-align:center';
  card.innerHTML=`<div class="big emo" style="font-size:40px">${emo}</div>
    <div class="big" style="color:${color}">${score}/${simQuiz.length}</div>
    <div class="stat-lbl">${pct}% de acerto · ⏱️ ${fmtDur(time)}${answered<simQuiz.length?` · ${simQuiz.length-answered} em branco`:''}</div>
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px">
      ${wrong?`<button class="btn btn-glass" onclick="simRetryWrong()">Refazer erros (${wrong})</button>`:''}
      <button class="btn btn-glass" onclick="exportSimToDrive()"><span class="nav-emo emo">📁</span> Exportar</button>
    </div>`;
  const box=document.getElementById('sim-body');box.prepend(card);
  const act=document.getElementById('sim-actions');if(act)act.remove();
  if(simCurId){const h=simHist.find(x=>x.id===simCurId);if(h){h.score=score;saveSimHist();renderSimHist();}}
  if(window.twemoji)twemoji.parse(card);
  card.scrollIntoView({behavior:'smooth',block:'center'});
}
function simRetryWrong(){
  const w=simQuiz.filter((q,i)=>simState[i]!==null&&simState[i]!==q.answer);
  if(!w.length)return;simCurId=null;simQuiz=w;renderSimQuiz();
}
function exportSimToDrive(){
  const cards=simQuiz.map(q=>({q:q.q,a:q.options[q.answer]+(q.explanation?` — ${q.explanation}`:'')}));
  const results=simQuiz.map((q,i)=>simState[i]===null?undefined:simState[i]===q.answer);
  exportSessionToDrive('Simulado IA',cards,results);
}

// ----- Histórico de simulados -----
const SIM_HIST_KEY='lumora_sim_history';
let simHist=[],simCurId=null;
function loadSimHist(){try{simHist=JSON.parse(localStorage.getItem(SIM_HIST_KEY))||[]}catch(e){simHist=[]}}
function saveSimHist(){localStorage.setItem(SIM_HIST_KEY,JSON.stringify(simHist));if(window.cloudSync)cloudSync();}
function renderSimHist(){
  const el=document.getElementById('sim-hist');if(!el)return;
  if(!simHist.length){el.style.display='none';el.innerHTML='';return;}
  el.style.display='block';
  el.innerHTML=`<h3>🕘 Histórico de simulados</h3>`+simHist.map(h=>{
    const done=h.score!=null;
    const pill=done?`<span class="pill ${h.score/h.n>=0.7?'ok':(h.score/h.n>=0.5?'warn':'due')}">${h.score}/${h.n}</span>`:`<span class="pill due">não feito</span>`;
    return `<div class="row">
      <span style="flex:1;min-width:0;cursor:pointer" onclick="openSimHist('${h.id}')">
        <b>${esc(h.topic)}</b> · ${h.n}q · ${esc(h.diff)}<br>
        <span class="muted" style="font-size:12px">${new Date(h.date).toLocaleString('pt-BR')}</span>
      </span>
      ${pill}
      <span style="display:flex;gap:6px">
        <button class="btn btn-glass" onclick="openSimHist('${h.id}')">Refazer</button>
        <button class="btn btn-ghost" title="Excluir" onclick="delSimHist('${h.id}')">🗑️</button>
      </span>
    </div>`;}).join('');
  if(window.twemoji)twemoji.parse(el);
}
function openSimHist(id){
  const h=simHist.find(x=>x.id===id);if(!h)return;
  simCurId=id;simQuiz=h.quiz.map(q=>({...q}));renderSimQuiz();
}
async function delSimHist(id){
  if(!await uiConfirm('Excluir simulado','Ele sai do histórico — não pode ser desfeito.','Excluir'))return;
  simHist=simHist.filter(x=>x.id!==id);if(simCurId===id)simCurId=null;
  saveSimHist();renderSimHist();
}

// ===== Sidebar · seções visíveis =====
const NAV_HIDDEN_KEY='lumora_hidden_nav',NAV_ORDER_KEY='lumora_nav_order';
const NAV_LOCKED=['settings']; // sempre visível (não some) — garante ao menos 1 view acessível
function navHidden(){try{return JSON.parse(localStorage.getItem(NAV_HIDDEN_KEY))||[]}catch(e){return[]}}
// --- ordem ---
function navAllViews(){return [...document.querySelectorAll('aside .navlink[data-view]')].map(l=>l.dataset.view);}
function orderedViews(){
  const present=navAllViews();
  let saved=null;try{saved=JSON.parse(localStorage.getItem(NAV_ORDER_KEY))}catch(e){}
  if(!Array.isArray(saved))return present;
  const out=saved.filter(v=>present.includes(v));
  present.forEach(v=>{if(!out.includes(v))out.push(v);}); // itens novos vão pro fim
  return out;
}
function applyNavOrder(){
  const aside=document.querySelector('aside'),foot=aside&&aside.querySelector('.side-foot');if(!aside)return;
  const map={};aside.querySelectorAll('.navlink[data-view]').forEach(l=>map[l.dataset.view]=l);
  orderedViews().forEach(v=>{if(map[v])aside.insertBefore(map[v],foot);});
}
function moveNav(view,dir){
  const ord=orderedViews(),i=ord.indexOf(view),j=i+dir;
  if(i<0||j<0||j>=ord.length)return;
  [ord[i],ord[j]]=[ord[j],ord[i]];
  localStorage.setItem(NAV_ORDER_KEY,JSON.stringify(ord));
  applyNavOrder();renderNavToggles();
}
function applyNavVisibility(){
  const hid=navHidden();
  document.querySelectorAll('.navlink[data-view]').forEach(l=>{
    l.style.display=(!NAV_LOCKED.includes(l.dataset.view)&&hid.includes(l.dataset.view))?'none':'';
  });
  // se a view ativa foi escondida, volta pra primeira view visível
  const active=document.querySelector('.view.active');
  if(active){const v=active.id.replace('view-','');
    if(hid.includes(v)&&!NAV_LOCKED.includes(v)){
      const first=orderedViews().find(x=>!hid.includes(x)||NAV_LOCKED.includes(x));
      go(first||'settings');
    }}
}
function toggleNavView(view,on){
  let hid=navHidden();
  if(on)hid=hid.filter(v=>v!==view); else if(!hid.includes(view))hid.push(view);
  localStorage.setItem(NAV_HIDDEN_KEY,JSON.stringify(hid));
  applyNavVisibility();
}
function renderNavToggles(){
  const box=document.getElementById('nav-toggles');if(!box)return;
  const hid=navHidden();
  const map={};document.querySelectorAll('aside .navlink[data-view]').forEach(l=>map[l.dataset.view]=l);
  const ord=orderedViews();
  box.innerHTML=ord.map((v,idx)=>{
    const l=map[v];if(!l)return'';
    const on=!hid.includes(v),locked=NAV_LOCKED.includes(v);
    return `<div class="nt">
      <div class="nt-move">
        <button title="Subir" onclick="moveNav('${v}',-1)" ${idx===0?'disabled':''}>▲</button>
        <button title="Descer" onclick="moveNav('${v}',1)" ${idx===ord.length-1?'disabled':''}>▼</button>
      </div>
      <span class="lbl">${l.innerHTML}</span>
      <label class="sw" ${locked?'title="Sempre visível"':''}>
        <input type="checkbox" ${on?'checked':''} ${locked?'disabled':''} onchange="toggleNavView('${v}',this.checked)">
        <span class="track"></span></label>
    </div>`;
  }).join('');
  if(window.twemoji)twemoji.parse(box);
}

// ===== Drive =====
let driveFiles=[],driveFolders=[],driveCwd=null; // cwd null = raiz
let driveUrls=[]; // objectURLs de miniaturas (revogados a cada render)
const DRIVE_KEY='lumora_drive',DRIVE_FOLDERS_KEY='lumora_drive_folders';
function fIcon(t){t=t||'';if(t.includes('pdf'))return'📕';if(t.startsWith('image'))return'🖼️';
  if(t.startsWith('audio'))return'🎵';if(t.startsWith('video'))return'🎬';
  if(t.includes('word')||t.includes('document'))return'📘';
  if(t.includes('sheet')||t.includes('excel')||t.includes('csv'))return'📗';return'📄';}
function fSize(b){if(b<1024)return b+' B';if(b<1048576)return(b/1024).toFixed(0)+' KB';return(b/1048576).toFixed(1)+' MB';}
function uid(p){return p+Date.now()+Math.random().toString(36).slice(2,6);}

// --- IndexedDB (guarda os bytes reais dos arquivos) ---
function dvDB(){return new Promise((res,rej)=>{const r=indexedDB.open('lumora_drive_db',1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('blobs'))r.result.createObjectStore('blobs');};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function dvPutLocal(id,blob){const db=await dvDB();return new Promise((res,rej)=>{const t=db.transaction('blobs','readwrite');t.objectStore('blobs').put(blob,id);t.oncomplete=()=>res();t.onerror=()=>rej(t.error);});}
async function dvGetLocal(id){const db=await dvDB();return new Promise((res,rej)=>{const t=db.transaction('blobs','readonly');const q=t.objectStore('blobs').get(id);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});}
async function dvDelLocal(id){const db=await dvDB();return new Promise(res=>{const t=db.transaction('blobs','readwrite');t.objectStore('blobs').delete(id);t.oncomplete=()=>res();t.onerror=()=>res();});}
// IndexedDB e nuvem sempre juntos: sem isso o arquivo some ao trocar de navegador
async function dvPut(id,blob){await dvPutLocal(id,blob);if(window.cloudPutFile)await cloudPutFile(id,blob);}
async function dvDel(id){await dvDelLocal(id);if(window.cloudDelFile)await cloudDelFile(id);}
async function dvGet(id){
  const local=await dvGetLocal(id);if(local)return local;
  if(!window.cloudGetFile)return local;
  const remote=await cloudGetFile(id);          // primeiro acesso neste navegador: baixa sob demanda
  if(remote)await dvPutLocal(id,remote);        // e guarda pra nao baixar de novo
  return remote;
}

function loadDrive(){
  try{driveFiles=JSON.parse(localStorage.getItem(DRIVE_KEY))||[]}catch(e){driveFiles=[]}
  try{driveFolders=JSON.parse(localStorage.getItem(DRIVE_FOLDERS_KEY))||[]}catch(e){driveFolders=[]}
}
function saveDrive(){
  localStorage.setItem(DRIVE_KEY,JSON.stringify(driveFiles));
  localStorage.setItem(DRIVE_FOLDERS_KEY,JSON.stringify(driveFolders));
  if(window.cloudSync)cloudSync();
}
function folderPath(id){const p=[];let c=id;while(c){const f=driveFolders.find(x=>x.id===c);if(!f)break;p.unshift(f);c=f.parent;}return p;}
function descendants(id){const out=[id];driveFolders.filter(f=>f.parent===id).forEach(f=>out.push(...descendants(f.id)));return out;}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function renderDrive(){
  const g=document.getElementById('drive-grid'),cr=document.getElementById('drive-crumbs');if(!g)return;
  driveUrls.forEach(u=>URL.revokeObjectURL(u));driveUrls=[];
  if(cr){
    let h=`<span class="cr ${driveCwd?'':'cur'}" onclick="goDrive(null)"><span class="nav-emo emo">🏠</span> Mesa de estudos</span>`;
    folderPath(driveCwd).forEach((f,i,a)=>{h+=`<span class="sep">/</span><span class="cr ${i===a.length-1?'cur':''}" onclick="goDrive('${f.id}')">${esc(f.name)}</span>`;});
    cr.innerHTML=h;
  }
  const nfBtn=document.getElementById('drive-newfolder');if(nfBtn)nfBtn.style.display=driveCwd?'none':'';
  const folders=driveFolders.filter(f=>(f.parent||null)===driveCwd);
  const files=driveFiles.filter(f=>(f.folder||null)===driveCwd);
  if(!folders.length&&!files.length){g.innerHTML='<p class="muted" style="grid-column:1/-1;text-align:center;padding:20px">Pasta vazia.</p>';if(window.twemoji)twemoji.parse(document.getElementById('view-drive'));return;}
  g.innerHTML=folders.map(f=>`<div class="panel glass drive-card folder" data-folder="${f.id}"
      onclick="goDrive('${f.id}')"
      ondragover="dvFolderOver(event,this)" ondragleave="this.classList.remove('dragover')" ondrop="dvDropOnFolder(event,'${f.id}',this)">
    <div class="fico fopen">📁</div>
    <div class="fname">${esc(f.name)}</div>
    <div class="fmeta">pasta</div>
    <div class="dv-actions" onclick="event.stopPropagation()">
      <button title="Renomear" onclick="renameFolder('${f.id}')">✏️</button>
      <button title="Excluir" onclick="delFolder('${f.id}')">🗑️</button>
    </div>
  </div>`).join('')+files.map(f=>{
    const img=(f.type||'').startsWith('image');
    return `<div class="panel glass drive-card" draggable="true" data-file="${f.id}" ondragstart="dvDragFile(event,'${f.id}')">
    <div class="fopen" onclick="openDriveFile('${f.id}')">
      ${img?`<img class="fthumb" data-thumb="${f.id}" alt="">`:`<div class="fico">${fIcon(f.type)}</div>`}
      <div class="fname">${esc(f.name)}</div>
      <div class="fmeta">${fSize(f.size)} · ${f.date}</div>
    </div>
    <div class="dv-actions">
      <button title="Baixar" onclick="downloadDriveFile('${f.id}')">⬇️</button>
      <button title="Renomear" onclick="renameDriveFile('${f.id}')">✏️</button>
      <button title="Mover" onclick="moveDriveFile('${f.id}')">📂</button>
      <button title="Excluir" onclick="delDriveFile('${f.id}')">🗑️</button>
    </div>
  </div>`;}).join('');
  if(window.twemoji)twemoji.parse(document.getElementById('view-drive'));
  // miniaturas de imagem (assíncrono)
  files.filter(f=>(f.type||'').startsWith('image')).forEach(async f=>{
    const el=g.querySelector(`img[data-thumb="${f.id}"]`);if(!el)return;
    const b=await dvGet(f.id);if(!b)return;const u=URL.createObjectURL(b);driveUrls.push(u);el.src=u;
  });
}
function goDrive(id){driveCwd=id;renderDrive();}
const DRIVE_SUBFOLDERS=['Flashcards','Notas','Simulados'];
async function mkFolder(){
  if(driveCwd){toast('Só dá pra criar pastas na raiz','err');return;}
  const name=((await uiPrompt('Nova pasta','','Ex.: Biologia — 3º bimestre'))||'').trim();if(!name)return;
  const id=uid('d');
  driveFolders.push({id,name,parent:driveCwd});
  DRIVE_SUBFOLDERS.forEach(sn=>driveFolders.push({id:uid('d'),name:sn,parent:id}));
  saveDrive();renderDrive();
}
async function renameFolder(id){
  const f=driveFolders.find(x=>x.id===id);if(!f)return;
  const n=((await uiPrompt('Renomear pasta',f.name))||'').trim();if(!n)return;
  f.name=n;saveDrive();renderDrive();
}
async function delFolder(id){
  const f=driveFolders.find(x=>x.id===id);if(!f)return;
  if(!await uiConfirm(`Excluir "${esc(f.name)}"`,'A pasta e todo o conteúdo dela serão apagados.','Excluir'))return;
  const kill=descendants(id);
  const killedFiles=driveFiles.filter(x=>kill.includes(x.folder||null));
  await Promise.all(killedFiles.map(x=>dvDel(x.id)));
  driveFolders=driveFolders.filter(x=>!kill.includes(x.id));
  driveFiles=driveFiles.filter(x=>!kill.includes(x.folder||null));
  saveDrive();renderDrive();
}
async function addDriveFiles(list){
  for(const f of [...list]){
    const id=uid('f');
    try{await dvPut(id,f);}catch(e){toast('Falha ao salvar '+f.name+' (arquivo muito grande?)','err');continue;}
    driveFiles.unshift({id,folder:driveCwd,name:f.name,size:f.size,type:f.type,date:new Date().toLocaleDateString('pt-BR')});
  }
  saveDrive();renderDrive();
}
async function delDriveFile(id){
  const f=driveFiles.find(x=>x.id===id);if(!f)return;
  if(!await uiConfirm(`Excluir "${esc(f.name)}"`,'O arquivo será removido da Mesa de estudos.','Excluir'))return;
  await dvDel(id);driveFiles=driveFiles.filter(x=>x.id!==id);saveDrive();renderDrive();
}
async function renameDriveFile(id){
  const f=driveFiles.find(x=>x.id===id);if(!f)return;
  const n=((await uiPrompt('Renomear arquivo',f.name))||'').trim();if(!n)return;
  f.name=n;saveDrive();renderDrive();
}
async function downloadDriveFile(id){
  const f=driveFiles.find(x=>x.id===id);if(!f)return;
  const b=await dvGet(id);if(!b){toast('Arquivo não encontrado','err');return;}
  const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=f.name;a.click();
  setTimeout(()=>URL.revokeObjectURL(u),4000);
}
async function openDriveFile(id){
  const f=driveFiles.find(x=>x.id===id);if(!f)return;
  const t=f.type||'';
  if(!t.startsWith('image')&&!t.includes('pdf')){return downloadDriveFile(id);} // sem preview → baixa
  const b=await dvGet(id);if(!b){toast('Arquivo não encontrado','err');return;}
  const u=URL.createObjectURL(b);
  const body=t.startsWith('image')?`<img src="${u}" alt="${esc(f.name)}">`:`<iframe src="${u}"></iframe>`;
  openDvModal(`<h3>${esc(f.name)}</h3>${body}
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">
      <button class="btn" onclick="downloadDriveFile('${id}')">Baixar</button>
      <button class="btn btn-grad" onclick="closeDvModal()">Fechar</button></div>`,u);
}
function moveDriveFile(id){
  const f=driveFiles.find(x=>x.id===id);if(!f)return;
  const cur=f.folder||null;
  let rows=`<div class="mv ${cur===null?'':''}" ${cur===null?'data-disabled':''} onclick="doMove('${id}',null)"><span class="nav-emo emo">🏠</span> Mesa de estudos (raiz)</div>`;
  driveFolders.forEach(fd=>{
    const path=folderPath(fd.id).map(x=>x.name).join(' / ');
    rows+=`<div class="mv" ${fd.id===cur?'data-disabled':''} onclick="doMove('${id}','${fd.id}')"><span class="nav-emo emo">📁</span> ${esc(path)}</div>`;
  });
  openDvModal(`<h3>Mover "${esc(f.name)}" para…</h3><div class="dv-mv-list">${rows}</div>
    <div style="text-align:right"><button class="btn" onclick="closeDvModal()">Cancelar</button></div>`);
}
function doMove(id,dest){
  const f=driveFiles.find(x=>x.id===id);if(f){f.folder=dest;saveDrive();}
  closeDvModal();renderDrive();
}
// drag & drop de arquivo para dentro de pasta
function dvDragFile(e,id){e.dataTransfer.setData('text/dv-file',id);e.dataTransfer.effectAllowed='move';}
function dvFolderOver(e,el){if([...e.dataTransfer.types].includes('text/dv-file')){e.preventDefault();el.classList.add('dragover');}}
function dvDropOnFolder(e,folderId,el){
  e.preventDefault();e.stopPropagation();el.classList.remove('dragover');
  const id=e.dataTransfer.getData('text/dv-file');if(id)doMove(id,folderId);
}
// modal
function openDvModal(html,revokeUrl){
  const m=document.getElementById('dv-modal'),box=document.getElementById('dv-modal-box');
  box.innerHTML=html;box._url=revokeUrl||null;m.hidden=false;
  if(window.twemoji)twemoji.parse(box);
}
function closeDvModal(){
  const m=document.getElementById('dv-modal'),box=document.getElementById('dv-modal-box');
  if(box._url){URL.revokeObjectURL(box._url);box._url=null;}
  m.hidden=true;box.innerHTML='';
}
function initDrive(){
  loadDrive();driveCwd=null;renderDrive();
  const drop=document.getElementById('drive-drop'),inp=document.getElementById('drive-file');
  if(!drop||!inp)return;
  drop.onclick=()=>inp.click();
  inp.onchange=e=>{if(e.target.files.length)addDriveFiles(e.target.files);inp.value='';};
  ['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('drag');}));
  ['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('drag');}));
  drop.addEventListener('drop',e=>{if(e.dataTransfer.files&&e.dataTransfer.files.length)addDriveFiles(e.dataTransfer.files);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){const m=document.getElementById('dv-modal');if(m&&!m.hidden)closeDvModal();}});
}

// ===== Exportar sessão para o Drive (monta área de estudos) =====
let _expMd=null;
function sessionMarkdown(label,cards,results){
  cards=cards||(STUDY_CARDS||[]);
  const res=results||sResults;
  const date=new Date().toLocaleString('pt-BR');
  let head=`# ${label}\n\n_Exportado do Lumora · ${date}_\n\n`;
  if(res&&res.some(r=>r!==undefined)){
    const ok=res.filter(r=>r===true).length;
    const total=res.filter(r=>r!==undefined).length||cards.length;
    head+=`**Resultado:** ${ok}/${total} · ${total?Math.round(ok/total*100):0}% de acerto\n\n`;
  }
  const body=cards.map((c,i)=>{
    const mk=(res&&res[i]===true)?'✅':(res&&res[i]===false)?'❌':'•';
    return `### ${i+1}. ${c.q}\n${mk} ${c.a}\n`;
  }).join('\n');
  return head+'---\n\n'+(body||'_Sem cards nesta sessão._');
}
function safeName(s){return String(s||'sessao').replace(/[\\/:*?"<>|\n]+/g,' ').trim().slice(0,70);}
function exportSessionToDrive(label,cards,results){
  cards=cards||(STUDY_CARDS||[]);
  if(!cards.length){toast('Nenhum item para exportar');return;}
  loadDrive();
  _expMd=sessionMarkdown(label,cards,results);
  const defName=safeName(label+' — '+new Date().toLocaleDateString('pt-BR'))+'.md';
  const opts=`<option value="">🏠 Mesa de estudos (raiz)</option>`+
    driveFolders.map(fd=>{const path=folderPath(fd.id).map(x=>x.name).join(' / ');
      return `<option value="${esc(fd.id)}">📁 ${esc(path)}</option>`;}).join('');
  openDvModal(`<h3 style="margin-bottom:14px"><span class="nav-emo emo">📁</span> Exportar para a Mesa de estudos</h3>
    <div style="display:flex;flex-direction:column;gap:12px">
      <label style="font-size:13px;color:var(--muted)">Nome do arquivo
        <input id="exp-name" class="t-input" style="width:100%;margin-top:5px" value="${esc(defName)}"></label>
      <label style="font-size:13px;color:var(--muted)">Pasta de destino
        <select id="exp-folder" class="t-input" style="width:100%;margin-top:5px">${opts}</select></label>
      <label style="font-size:13px;color:var(--muted)">Ou crie uma nova pasta
        <input id="exp-newfolder" class="t-input" style="width:100%;margin-top:5px" placeholder="ex.: Biologia · Prova final"></label>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px">
        <button class="btn btn-glass" onclick="closeDvModal()">Cancelar</button>
        <button class="btn btn-grad" onclick="confirmExport()">Salvar no Drive</button></div>
    </div>`);
}
async function confirmExport(){
  const name=safeName((document.getElementById('exp-name').value||'').replace(/\.md$/i,''))+'.md';
  let folder=document.getElementById('exp-folder').value||null;
  const nf=(document.getElementById('exp-newfolder').value||'').trim();
  if(nf){const id=uid('d');driveFolders.push({id,name:nf,parent:folder});folder=id;}
  const blob=new File([_expMd||''],name,{type:'text/markdown'});
  const id=uid('f');
  try{await dvPut(id,blob);}catch(e){toast('Falha ao salvar na Mesa de estudos (arquivo muito grande?)','err');return;}
  driveFiles.unshift({id,folder:folder||null,name,size:blob.size,type:'text/markdown',date:new Date().toLocaleDateString('pt-BR')});
  saveDrive();closeDvModal();
  if(window.cloudSync)cloudSync();
  toast('Salvo na Mesa de estudos 📁 — abrindo a pasta');
  driveCwd=folder||null;go('drive');renderDrive();
}

// init
addEventListener('DOMContentLoaded',async()=>{
  setThemeIcon();
  // nav ligada antes de qualquer await: falha de rede não pode deixar o app sem navegação
  document.querySelectorAll(".navlink").forEach(l=>l.onclick=()=>go(l.dataset.view));
  // autentica + carrega dados da nuvem (redireciona pro login se não houver sessão)
  if(window.cloudInit){ const ok=await cloudInit(); if(!ok)return; }
  if(window.CLOUD_OFF) toast("Nuvem indisponível — modo local, sem sincronizar.");
  const em=document.getElementById('acct-email'); if(em&&window.userEmail)em.textContent=userEmail()||'conta';
  loadNotes();loadFDecks();renderImport();renderChat();initDrive();loadGroqSettings();
  loadSimHist();renderSimHist();
  startEmoji();
  applyNavOrder();renderNavToggles();applyNavVisibility();
  go('tutor'); // página inicial = Tutor IA
});
// PWA — registra service worker (offline + instalável)
if('serviceWorker' in navigator){
  addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
