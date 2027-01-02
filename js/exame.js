/* ==========================================================================
   exame.js  —  página "Exame"
   --------------------------------------------------------------------------
   Junta todos os testes num só: tira ao acaso até 100 perguntas de todo o banco
   (QS, vindo do Firestore) e só se pode errar 20. Não mostra a resposta certa
   durante o exame; no fim mostra o resultado e as perguntas erradas.
   Ficam de fora as perguntas anuladas e as sem correção oficial (q.u).
   ========================================================================== */
const MAX_PERGUNTAS = 100,
  MAX_ERROS = 20,
  LIMITE_MS = 2 * 60 * 60 * 1000, // tempo limite: 2 horas
  Q = window.QS,
  T = window.TESTS,
  $ = (s) => document.querySelector(s),
  main = $('#main');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (ms) => {
  const s = Math.floor(ms / 1000);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
const man = (q) => (window.VerManual ? window.VerManual.btn(q) : '');

let S = null, // exame em curso: { qs, ans, i, t0 }
  tm = null;

// O exame em curso fica guardado no browser (localStorage), para não se perder se a página recarregar
// (por exemplo ao minimizar o browser e voltar). Guarda os ids das perguntas, as respostas, a atual e a hora de início.
const CHAVE = 'estado_exame';
const guardar = () => {
  try {
    if (S) localStorage.setItem(CHAVE, JSON.stringify({ ids: S.qs.map((q) => q.id), ans: S.ans, i: S.i, t0: S.t0 }));
    else localStorage.removeItem(CHAVE);
  } catch (e) {}
};
// Resultado do exame já acabado: fica guardado para o veres de novo se a página recarregar.
const CHAVE_FIM = 'estado_exame_fim';
const recuperarFim = () => {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE_FIM) || 'null');
    if (!g || Date.now() - g.g > 12 * 3600 * 1000) return null;
    const qs = g.ids.map((id) => Q.find((q) => q.id === id));
    if (qs.some((q) => !q)) return null;
    return { qs, ans: Array.from(g.ans, (a) => (a == null ? undefined : a)), i: 0, t0: g.t0, gasto: g.gasto, auto: g.auto };
  } catch (e) {
    return null;
  }
};
const recuperar = () => {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (!g || Date.now() - g.t0 > LIMITE_MS) return null; // já passou o tempo do exame
    const qs = g.ids.map((id) => Q.find((q) => q.id === id));
    if (qs.some((q) => !q)) return null;
    return { qs, ans: Array.from(g.ans, (a) => (a == null ? undefined : a)), i: Math.min(g.i, qs.length - 1), t0: g.t0 };
  } catch (e) {
    return null;
  }
};

// Perguntas que podem sair no exame (cada pergunta conta uma vez, mesmo que esteja em vários testes).
const banco = () => Q.filter((q) => q.a >= 0 && !q.u);

function baralhar(l) {
  const p = l.slice();
  for (let i = p.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}

function inicio() {
  clearInterval(tm);
  const n = Math.min(MAX_PERGUNTAS, banco().length);
  main.innerHTML = `<h1 class="t">Exame — Instrutor de Condução</h1>
<p class="bc">Todos os testes juntos num só exame.</p>
<div class="ex"><p><b>${n} perguntas</b> tiradas ao acaso de todos os testes (${banco().length} perguntas no banco).</p>
<p>Só podes errar <b>${MAX_ERROS}</b>: com ${MAX_ERROS} erros ou menos estás <b>aprovado</b>. As que ficarem por responder contam como erradas.</p>
<p>Tens <b>2 horas</b> para fazer o exame; quando o tempo acabar, o exame termina sozinho e as perguntas por responder contam como erradas.</p>
<p>A resposta certa só aparece no fim.</p></div>
<p><button class="btn p" id="comecar">Começar o exame</button></p>`;
  $('#comecar').onclick = comecar;
}

function comecar() {
  S = { qs: baralhar(banco()).slice(0, MAX_PERGUNTAS), ans: [], i: 0, t0: Date.now() };
  correr();
  scrollTo(0, 0);
}

function correr() {
  guardar();
  const q = S.qs[S.i],
    a = S.ans[S.i],
    ult = S.i === S.qs.length - 1;
  main.innerHTML =
    `<div class="qbar"><b>Pergunta ${S.i + 1}/${S.qs.length}</b><span class="tm" id="tm"></span><button class="btn" id="fin">Terminar</button></div>
<div class="nav">${S.qs.map((_, i) => `<button data-i="${i}" class="${S.ans[i] != null ? 'd' : ''} ${i === S.i ? 'c' : ''}">${i + 1}</button>`).join('')}</div>
<div class="qt">${esc(q.q)}</div>` +
    q.o.map((o, i) => `<button class="opt ${a === i ? 's' : ''}" data-o="${i}"><b>${String.fromCharCode(97 + i)})</b> ${esc(o)}</button>`).join('') +
    `<p><button class="btn" id="pv" ${S.i ? '' : 'disabled'}>← Anterior</button> <button class="btn p" id="nx">${ult ? 'Terminar' : 'Seguinte →'}</button></p>`;
  main.querySelectorAll('.nav button').forEach((b) => (b.onclick = () => ((S.i = +b.dataset.i), correr())));
  main.querySelectorAll('.opt').forEach((b) => (b.onclick = () => ((S.ans[S.i] = +b.dataset.o), correr())));
  $('#pv').onclick = () => (S.i--, correr());
  $('#nx').onclick = () => (ult ? terminar() : (S.i++, correr()));
  $('#fin').onclick = () => terminar();
  clearInterval(tm);
  tick();
  tm = setInterval(tick, 1000);
}

// Relógio: mostra o tempo que falta e termina o exame quando chega a zero.
function tick() {
  if (!S) return;
  const resta = LIMITE_MS - (Date.now() - S.t0),
    t = $('#tm');
  if (resta <= 0) return terminar(true);
  if (t) {
    t.textContent = 'Resta ' + fmt(resta);
    t.style.color = resta < 10 * 60 * 1000 ? 'var(--ko)' : '';
    t.style.fontWeight = resta < 10 * 60 * 1000 ? '700' : '';
  }
}

function terminar(auto) {
  const sem = S.qs.filter((q, i) => S.ans[i] == null).length;
  if (!auto && sem && !confirm(`Tens ${sem} pergunta(s) por responder (contam como erradas). Terminar mesmo assim?`)) return;
  clearInterval(tm);
  const gasto = S.gasto != null ? S.gasto : Math.min(Date.now() - S.t0, LIMITE_MS),
    certas = S.qs.filter((q, i) => S.ans[i] === q.a).length,
    erros = S.qs.length - certas,
    limite = Math.min(MAX_ERROS, Math.floor(S.qs.length * 0.2)),
    passou = erros <= limite,
    todas = S.qs.map((q, i) => ({ q, i, a: S.ans[i] })),
    // Filtros do resumo: todas, certas, erradas e por responder.
    FILTROS = [
      ['Todas', () => true],
      ['Certas', (x) => x.a === x.q.a],
      ['Erradas', (x) => x.a != null && x.a !== x.q.a],
      ['Por responder', (x) => x.a == null],
    ];
  main.innerHTML = `<h1 class="t">Resultado do exame</h1>${auto === true ? '<p><b>O tempo terminou (2 horas).</b></p>' : ''}
<div class="res">${passou ? 'Aprovado' : 'Reprovado'} <small>(${erros} erro${erros === 1 ? '' : 's'} em ${S.qs.length}; máximo ${limite})</small></div>
<p>Certas: ${certas} · Erradas: ${erros - sem}${sem ? ' · Por responder: ' + sem : ''} · Tempo: ${fmt(gasto)}</p>
<p><button class="btn p" id="outro">Fazer outro exame</button></p>
<div class="filtros" role="group" aria-label="Filtrar perguntas" style="display:flex;flex-wrap:wrap;gap:.5rem;margin:1rem 0">${FILTROS.map(([nome, f], k) => `<button type="button" class="btn" data-f="${k}">${nome} (${todas.filter(f).length})</button>`).join('')}</div>
<div id="rv"></div>`;
  const mostrar = (k) => {
    main.querySelectorAll('.filtros button').forEach((b) => {
      b.classList.toggle('p', +b.dataset.f === k);
      b.setAttribute('aria-pressed', +b.dataset.f === k);
    });
    $('#rv').innerHTML =
      todas
        .filter(FILTROS[k][1])
        .map(
          ({ q, i, a }) =>
            `<div class="ri"><b>${i + 1}.</b> <small class="ot">${esc(T[q.t[0]].s)} — ${esc(T[q.t[0]].n)}</small> <span class="qt">${esc(q.q)}</span>` +
            q.o.map((o, n) => `<div class="opt ${n === q.a ? 'ok' : n === a ? 'ko' : ''}"><b>${String.fromCharCode(97 + n)})</b> ${esc(o)}${n === a ? ' ← a tua resposta' : ''}</div>`).join('') +
            (a == null ? '<small>Sem resposta.</small>' : '') +
            `<div class="ex"><b>Resposta certa: ${String.fromCharCode(97 + q.a)})</b>${q.e}${man(q)}</div></div>`,
        )
        .join('') || '<p>Não há perguntas neste grupo.</p>';
  };
  main.querySelectorAll('.filtros button').forEach((b) => (b.onclick = () => mostrar(+b.dataset.f)));
  mostrar(0);
  if (auto !== 'r') {
    try { localStorage.setItem(CHAVE_FIM, JSON.stringify({ g: Date.now(), ids: S.qs.map((q) => q.id), ans: S.ans, t0: S.t0, gasto, auto: auto === true })); } catch (e) {}
  }
  $('#outro').onclick = () => {
    try { localStorage.removeItem(CHAVE_FIM); } catch (e) {}
    S = null; inicio(); scrollTo(0, 0);
  };
  S = null;
  guardar(); // o exame acabou: apaga o que estava guardado
  scrollTo(0, 0);
}

S = recuperar();
if (S) correr(); // exame que estava a meio: continua onde estavas
else {
  // Exame acabado: ao recarregar a página (não ao entrar de novo pelo menu) volta a mostrar o resultado.
  const nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  const fim = nav.type === 'reload' || nav.type === 'back_forward' ? recuperarFim() : null;
  if (fim) {
    S = fim;
    terminar(fim.auto ? true : 'r');
  } else inicio();
}
