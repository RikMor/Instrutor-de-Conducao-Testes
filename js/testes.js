/* ==========================================================================
   testes.js  —  página "Testes" (modo Sozinho e entrada no modo Multijogador)
   --------------------------------------------------------------------------
   Fluxo:
     route()    decide o que mostrar a partir do endereço (#/solo, #/multi, ...)
     quizCfg()  ecrã de configuração: temas, número de perguntas e tempo
     runView()  mostra a pergunta atual enquanto o teste decorre
     finish()   calcula e mostra o resultado
   O modo multijogador (nome, salas, ranking) está em js/multi.js.

   Dados (vêm de quiz.js):
     TESTS  lista de testes  { s: tema, n: nome do teste }
     QS     lista de perguntas, cada uma com:
              q   texto da pergunta        o   lista de opções
              a   índice da opção certa    e   explicação (HTML)
              u   1 = resposta não confirmada oficialmente
              t   índices dos testes onde a pergunta aparece
              s   tema                     id  número único
   ========================================================================== */

// Atalhos para os dados e para o elemento principal da página.
const T = window.TESTS,
  Q = window.QS,
  $ = (s) => document.querySelector(s),
  main = $('#main');

// Escapa < > & " para o texto das perguntas nunca ser tratado como HTML.
const esc = (s) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Estado do teste:
//   tm    temporizador (setInterval) do relógio
//   S     teste em curso: { live: 1 enquanto decorre, qs: perguntas, ans: respostas dadas,
//                           i: pergunta atual, t0: hora de início, lim: limite em ms (0 = sem),
//                           imm: mostrar a resposta certa logo a seguir a responder }
//   MODE  'solo' | 'multi' | null (ecrã de escolha)
let tm = null,
  S = null,
  MODE = null,
  EX = new Set(); // ids das perguntas tiradas à mão no ecrã de configuração (Sozinho ou Multijogador)
try {
  localStorage.removeItem('qp');
} catch (e) {}

// O teste em curso (modo Sozinho) fica guardado no browser, para não se perder se a página recarregar
// (por exemplo ao minimizar o browser e voltar). Guarda-se a cada resposta e apaga-se quando o teste acaba.
const CHAVE = 'estado_teste';
const guardar = () => {
  try {
    if (S && S.live) {
      localStorage.removeItem(CHAVE_FIM); // começou outro teste: o resultado antigo já não interessa
      localStorage.setItem(
        CHAVE,
        JSON.stringify({ g: Date.now(), ids: S.qs.map((q) => q.id), ans: Array.from(S.ans, (a) => (a == null ? null : a)), i: S.i, t0: S.t0, lim: S.lim, imm: S.imm, sel: S.sel ? [...S.sel] : null }),
      );
    } else localStorage.removeItem(CHAVE);
  } catch (e) {}
};
// Resultado de um teste acabado (modo Sozinho): fica guardado para o veres de novo se a página recarregar.
const CHAVE_FIM = 'estado_teste_fim';
const guardarFim = (auto) => {
  try {
    localStorage.setItem(CHAVE_FIM, JSON.stringify({ g: Date.now(), ids: S.qs.map((q) => q.id), ans: Array.from(S.ans, (a) => (a == null ? null : a)), t0: S.t0, lim: S.lim, imm: S.imm, sel: S.sel ? [...S.sel] : null, usado: S.usado, auto }));
  } catch (e) {}
};
const recuperarFim = () => {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE_FIM) || 'null');
    if (!g || Date.now() - g.g > 12 * 3600 * 1000) return null;
    const qs = g.ids.map((id) => Q.find((q) => q.id === id));
    if (!qs.length || qs.some((q) => !q)) return null;
    return { live: 0, qs, ans: g.ans, i: 0, t0: g.t0, lim: g.lim, imm: g.imm, sel: g.sel ? new Set(g.sel) : null, usado: g.usado, auto: g.auto };
  } catch (e) {
    return null;
  }
};
const recuperar = () => {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (!g || Date.now() - g.g > 12 * 3600 * 1000) return null;
    const qs = g.ids.map((id) => Q.find((q) => q.id === id));
    if (!qs.length || qs.some((q) => !q)) return null;
    return { live: 1, qs, ans: g.ans, i: Math.min(g.i, qs.length - 1), t0: g.t0, lim: g.lim, imm: g.imm, sel: g.sel ? new Set(g.sel) : null };
  } catch (e) {
    return null;
  }
};

// unc(i)  nº de perguntas "em dúvida" (sem correção oficial) no teste i
// ofi(i)  etiqueta HTML que mostra se o teste tem correção oficial
const unc = (i) => Q.filter((q) => q.t.includes(i) && q.u).length,
  ofi = (i) =>
    unc(i)
      ? `<span class="bd">${unc(i)} em dúvida</span>`
      : '<span class="bd ok">Correção oficial</span>';

// HTML da caixa de seleção (checkbox) de um teste, com nº de perguntas e etiqueta.
const tl = (t, i) =>
  `<label class="tt"><input type="checkbox" class="tc" data-s="${esc(t.s)}" value="${i}" checked> <span class="tn">${esc(t.n)}</span> <span class="tq">${Q.filter((q) => q.t.includes(i)).length} perguntas</span> ${ofi(i)}</label>`;

// Decide o que mostrar consoante o #hash do endereço. Corre ao abrir a página e quando o hash muda.
function route() {
  if (window.mpActive) return;
  clearInterval(tm);
  if (S && S.live && location.hash === '#/quiz/run') return runView();
  const h = location.hash;
  const novo = h === '#/solo' ? 'solo' : h === '#/multi' ? 'multi' : null;
  if (novo !== MODE) EX.clear(); // cada modo começa com todas as perguntas
  MODE = novo;
  if (h && !MODE) history.replaceState(null, '', location.pathname + location.search);
  quizCfg();
  scrollTo(0, 0);
}

// Ecrã inicial: escolher entre fazer o teste Sozinho ou em Multijogador.
function landing() {
  window.mpMode = false;
  main.innerHTML = `<h1 class="t">Testes — Instrutor de Condução</h1><p class="bc">Como queres fazer o teste?</p>${S && S.live ? '<p><a class="btn p" href="#/quiz/run">Continuar o teste em curso</a></p>' : ''}
<div class="cards"><a class="card" href="#/solo"><b>Sozinho</b><small>Escolhe um teste, ou junta vários, e faz ao teu ritmo.</small></a><a class="card" href="#/multi"><b>Multijogador</b><small>Cria uma sala ou entra com um código e compete com outras pessoas.</small></a></div>`;
}

// Lista de testes: disciplinas à esquerda, testes à direita. jogar(i) é chamado no botão "Jogar".
function menuTestes(onde, jogar) {
  const discs = [...new Set(T.map((t) => t.s))];
  if (!discs.length) return;
  const el = document.createElement('div');
  el.className = 'tb';
  el.innerHTML = '<div class="tb-menu"></div><div class="tb-lista"></div>';
  onde.appendChild(el);
  const [menu, lista] = el.children;
  const ver = (d) => {
    menu.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.textContent === d));
    lista.innerHTML = T.map((t, i) => (t.s === d ? `<div class="tb-linha"><b>${esc(t.n)}</b><button type="button" class="btn p" data-i="${i}">Jogar</button></div>` : '')).join('');
    lista.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => jogar(+b.dataset.i)));
  };
  discs.forEach((d) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = d;
    b.onclick = () => ver(d);
    menu.appendChild(b);
  });
  ver(discs[0]);
}

// Botão "Escolher o modo": volta ao ecrã inicial sem recarregar a página.
function home(e) {
  e.preventDefault();
  if (location.hash) history.pushState(null, '', location.pathname + location.search);
  route();
}
addEventListener('hashchange', route);
// ---------- Testes

// Lista as perguntas escolhidas, já pela ordem pedida (baralhadas ou pela ordem original).
// Ordem original = por teste e, dentro do teste, pela posição da pergunta (q.p, em paralelo com q.t).
// Uma pergunta que está em vários testes marcados conta no primeiro. Ficam
// de fora as perguntas tiradas à mão (EX).
window.quizPick = () => {
  const sel = new Set([...document.querySelectorAll('.tc:checked')].map((c) => +c.value)),
    p = Q.filter((q) => q.t.some((t) => sel.has(t)) && !EX.has(q.id));
  if (document.querySelector('[name=qo]:checked').value === 'orig') {
    const k = (q) => Math.min(...q.t.map((t, j) => (sel.has(t) ? t * 1000 + q.p[j] : 1e9)));
    return p.sort((a, b) => k(a) - k(b));
  }
  for (let i = p.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
};

// Sozinho e Multijogador: lista das perguntas de cada teste com uma caixa por pergunta (abre-se por teste).
// Desmarcar tira a pergunta do teste da sala; a mesma pergunta em vários testes é uma só.
function pickList(upd) {
  const box = $('#qpl'),
    // Só mostra os testes marcados em Temas; o contador conta só as tiradas desses testes.
    sel = () => new Set([...document.querySelectorAll('.tc:checked')].map((c) => +c.value)),
    cnt = () => {
      const s = sel(),
        n = Q.filter((q) => EX.has(q.id) && q.t.some((t) => s.has(t))).length;
      $('#qpc').textContent = n ? '(' + n + ' tiradas)' : '';
      box.querySelectorAll('details').forEach((d) => (d.hidden = !s.has(+d.dataset.t)));
      $('#qpn').hidden = s.size > 0;
    };
  window.syncPick = cnt;
  box.innerHTML = T.map((t, i) => `<details data-t="${i}"><summary>${esc(t.s)} — ${esc(t.n)} (${Q.filter((q) => q.t.includes(i)).length})</summary><div class="ql"></div></details>`).join('');
  box.querySelectorAll('details').forEach((d) => {
    d.ontoggle = () => {
      const ql = d.querySelector('.ql');
      if (!d.open || ql.dataset.ok) return;
      ql.dataset.ok = 1;
      const i = +d.dataset.t,
        l = [];
      Q.forEach((q) => {
        const j = q.t.indexOf(i);
        if (j >= 0) l.push([q.p[j], q]);
      });
      l.sort((a, b) => a[0] - b[0]);
      ql.innerHTML =
        '<p><button type="button" class="btn qa" data-v="1">Marcar todas</button> <button type="button" class="btn qa" data-v="0">Desmarcar todas</button></p>' +
        l.map(([n, q]) => `<label class="qr"><input type="checkbox" class="qx" value="${q.id}" ${EX.has(q.id) ? '' : 'checked'}> <span>${n}. ${esc(q.q)}</span></label>`).join('');
    };
  });
  box.onchange = (e) => {
    if (!e.target.classList.contains('qx')) return;
    const id = +e.target.value;
    e.target.checked ? EX.delete(id) : EX.add(id);
    box.querySelectorAll(`.qx[value="${id}"]`).forEach((x) => (x.checked = e.target.checked));
    cnt();
    upd();
  };
  box.onclick = (e) => {
    const b = e.target.closest('.qa');
    if (!b) return;
    b.closest('details')
      .querySelectorAll('.qx')
      .forEach((x) => {
        x.checked = b.dataset.v === '1';
        x.checked ? EX.delete(+x.value) : EX.add(+x.value);
      });
    cnt();
    upd();
  };
  cnt();
}

// Ecrã de configuração. Mostra número de perguntas, temas, tempo e (no modo Sozinho)
// o botão "Começar teste", que baralha as perguntas dos temas escolhidos e inicia S.
function quizCfg() {
  if (!MODE) return landing();
  // Multijogador: o fluxo (nome, criar/juntar-se, lista de salas) está em multi.js (mpHub).
  // O formulário de configuração só aparece ao criar uma sala (quizCfgForm).
  if (MODE === 'multi') {
    window.mpMode = true;
    return window.mpHub && window.mpHub();
  }
  cfgForm(false);
}

// Ecrã depois de escolher o modo. Primeiro aparece a lista de testes ("Jogar" começa só esse teste,
// com as definições por defeito); "Fazer vários testes" abre o formulário (#varios), com os temas,
// o nº de perguntas e as opções (roda dentada). O formulário existe sempre na página, mesmo escondido,
// porque o "Jogar" também o usa para começar o teste ou criar a sala.
// mp = true: usado ao criar uma sala; back = função do botão "← Voltar".
function cfgForm(mp, back) {
  const subs = [...new Set(T.map((t) => t.s))];
  const roda = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  main.innerHTML =
    `<p><button class="btn" id="bkc" type="button">← ${mp ? 'Voltar' : 'Escolher o modo'}</button></p><h1 class="t">${mp ? 'Criar sala' : 'Teste sozinho'}</h1>${!mp && S && S.live ? '<p><a class="btn p" href="#/quiz/run">Continuar o teste em curso</a></p>' : ''}
<div id="um"><p><button class="btn" id="bv" type="button">Fazer vários testes</button></p><div id="sala"></div></div>
<div id="varios" hidden>
<div class="box qlinha"><label><b>Número de perguntas</b> <input type="number" id="qn" value="100" min="1"> <small id="qmax"></small></label><button class="btn" id="bop" type="button" aria-expanded="false" aria-controls="opc">${roda} Opções</button><button class="btn" id="bmao" type="button" aria-expanded="false" aria-controls="qpk">Escolher as perguntas à mão <small id="qpc"></small></button>${mp ? '' : '<button class="btn p" type="button" id="go">Começar teste</button>'} <small id="qerr" style="color:var(--ko)"></small></div>
<div class="box" id="opc" hidden><b>Tempo</b><label><input type="radio" name="tm" value="1"> Com limite: <input type="number" id="qm" value="120" min="1"> minutos</label><label><input type="radio" name="tm" value="0" checked> Sem limite de tempo</label>
<b>Ordem das perguntas</b><label><input type="radio" name="qo" value="sh" checked> Baralhadas</label><label><input type="radio" name="qo" value="orig"> Pela ordem original dos testes</label>
${mp ? '' : '<b>Respostas</b><label><input type="checkbox" id="qi"> Mostrar a resposta certa logo depois de responder</label>'}</div>
<div class="box" id="qpk" hidden><b>Escolher as perguntas à mão</b><p><small>Por defeito entram todas as perguntas dos testes marcados em Temas. Abre um teste e tira as que não queres.</small></p><p id="qpn" hidden><small>Marca primeiro um teste em Temas.</small></p><div id="qpl"></div></div>
<div class="tb-acoes"><button class="btn" id="todos" type="button">Marcar todos</button><button class="btn" id="nenhum" type="button">Desmarcar todos</button><button class="btn" id="of" type="button">Só testes com correção oficial</button></div>
<div class="tb tv"><div class="tb-menu">` +
    subs.map((s, n) => `<button type="button" data-d="${n}" aria-pressed="${n === 0}"><span>${esc(s)}</span><small></small></button>`).join('') +
    `</div><div class="tb-lista">` +
    subs
      .map(
        (s, n) =>
          `<div class="sub" data-d="${n}"${n ? ' hidden' : ''}><label class="tb-linha tb-todos"><input type="checkbox" class="sc" data-s="${esc(s)}" checked> <b>Todos os testes desta disciplina</b></label>` +
          T.map((t, i) => (t.s === s ? tl(t, i) : '')).join('') +
          `</div>`,
      )
      .join('') +
    `</div></div>
</div>`;
  const pool = () => {
    const sel = new Set([...document.querySelectorAll('.tc:checked')].map((c) => +c.value));
    return Q.filter((q) => q.t.some((t) => sel.has(t)) && !EX.has(q.id));
  };
  const upd = () => {
    $('#qmax').textContent = '(disponíveis: ' + pool().length + ')';
    $('#qn').value = Math.max(1, pool().length); // por defeito, todas as perguntas disponíveis
    // cada disciplina mostra quantos testes tem marcados
    subs.forEach((s, n) => {
      const l = [...document.querySelectorAll('.tc')].filter((c) => c.dataset.s === s),
        m = l.filter((c) => c.checked).length,
        todos = document.querySelector(`.sub[data-d="${n}"] .sc`);
      todos.checked = m === l.length;
      todos.indeterminate = m > 0 && m < l.length;
      document.querySelector(`.tv [data-d="${n}"] small`).textContent = m + '/' + l.length;
    });
    if (window.syncPick) window.syncPick();
  };
  window.syncPick = null;
  upd();
  pickList(upd);
  document.querySelectorAll('.sc').forEach(
    (c) =>
      (c.onchange = () => {
        document
          .querySelectorAll(`.tc[data-s="${c.dataset.s}"]`)
          .forEach((x) => (x.checked = c.checked));
        upd();
      }),
  );
  document.querySelectorAll('.tc').forEach((c) => (c.onchange = upd));
  const marcar = (quer) => {
    document.querySelectorAll('.tc').forEach((c) => (c.checked = quer(+c.value)));
    upd();
  };
  $('#todos').onclick = () => marcar(() => true);
  $('#nenhum').onclick = () => marcar(() => false);
  $('#of').onclick = () => marcar((i) => !unc(i));
  // menu das disciplinas: mostra os testes da escolhida
  document.querySelectorAll('.tv .tb-menu button').forEach(
    (b) =>
      (b.onclick = () => {
        document.querySelectorAll('.tv .tb-menu button').forEach((x) => x.setAttribute('aria-pressed', x === b));
        document.querySelectorAll('.tv .sub').forEach((x) => (x.hidden = x.dataset.d !== b.dataset.d));
      }),
  );
  window.mpMode = mp;
  mp && window.mpCreateBox && window.mpCreateBox();
  // Caixa "Sala" (pública/privada, participar): aparece nos dois ecrãs; o botão "Criar sala" só no de vários.
  const caixa = mp && $('#mk') ? $('#mk').closest('.box') : null;
  // um = índice do teste quando se carrega em "Jogar": o mesmo formulário, mas só com esse teste.
  let soUm = false; // ficou só um teste marcado pelo "Jogar"
  const mostrar = (varios, um) => {
    const so = um != null;
    main.querySelector('h1.t').textContent = so ? T[um].s + ' — ' + T[um].n : mp ? 'Criar sala' : 'Teste sozinho';
    $('#varios .tb-acoes').hidden = so;
    $('#varios .tv').hidden = so;
    $('#um').hidden = varios;
    $('#varios').hidden = !varios;
    $('.tb:not(.tv)') && ($('.tb:not(.tv)').hidden = varios);
    if (caixa) {
      (varios ? $('#varios') : $('#sala')).appendChild(caixa);
      $('#mk').hidden = !varios;
    }
    scrollTo(0, 0);
  };
  $('#bkc').onclick = (e) => (!$('#varios').hidden ? mostrar(false) : mp ? back() : home(e));
  $('#bv').onclick = () => {
    if (soUm) marcar(() => true); // volta a marcar todos os testes
    soUm = false;
    mostrar(true);
  };
  [['#bop', '#opc'], ['#bmao', '#qpk']].forEach(([bt, painel]) => {
    $(bt).onclick = () => {
      const abre = $(painel).hidden;
      $(painel).hidden = !abre;
      $(bt).setAttribute('aria-expanded', abre);
    };
  });
  // "Jogar": abre as opções só com esse teste; começa em "Começar teste" (ou "Criar sala").
  // O tempo, a ordem e as respostas mantêm-se enquanto se está neste ecrã.
  menuTestes(main, (i) => {
    EX.clear();
    document.querySelectorAll('.qx').forEach((x) => (x.checked = true));
    marcar((k) => k === i);
    soUm = true;
    $('#opc').hidden = false;
    $('#bop').setAttribute('aria-expanded', true);
    mostrar(true, i);
  });
  mostrar(false);
  if ($('#go'))
    $('#go').onclick = () => {
      const p = window.quizPick(),
        n = Math.min(+$('#qn').value || 100, p.length);
      if (!p.length) return ($('#qerr').textContent = 'Escolhe pelo menos um tema.');
      const lim =
        document.querySelector('[name=tm]:checked').value === '1'
          ? Math.max(1, +$('#qm').value || 120) * 60000
          : 0;
      S = {
        live: 1,
        qs: p.slice(0, n),
        ans: [],
        i: 0,
        t0: Date.now(),
        lim,
        imm: $('#qi').checked,
        sel: new Set([...document.querySelectorAll('.tc:checked')].map((c) => +c.value)),
      };
      history.pushState(null, '', '#/quiz/run');
      runView();
      scrollTo(0, 0);
    };
}

window.quizCfgForm = cfgForm;

// Converte milissegundos para texto mm:ss (ou h:mm:ss).
const fmt = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return (
    (s >= 3600 ? Math.floor(s / 3600) + ':' : '') +
    String(Math.floor((s % 3600) / 60)).padStart(2, '0') +
    ':' +
    String(s % 60).padStart(2, '0')
  );
};

// Corre a cada segundo: atualiza o relógio e termina o teste quando o tempo acaba.
function tick() {
  const e = Date.now() - S.t0,
    el = $('#tm');
  if (!el) return;
  if (S.lim) {
    el.textContent = fmt(S.lim - e);
    if (e >= S.lim) finish(true);
  } else el.textContent = fmt(e);
}

// Desenha a pergunta atual, a grelha de navegação (1, 2, 3...) e os botões Anterior / Seguinte.
function runView() {
  guardar();
  const q = S.qs[S.i],
    a = S.ans[S.i],
    lock = S.imm && a != null;
  main.innerHTML =
    `<div class="qbar"><b>Pergunta ${S.i + 1}/${S.qs.length}</b><span class="tm" id="tm"></span><button class="btn" id="fin">Terminar</button></div>
<div class="nav">${S.qs.map((_, i) => `<button data-i="${i}" class="${S.ans[i] != null ? 'd' : ''} ${i === S.i ? 'c' : ''}">${i + 1}</button>`).join('')}</div>
<div class="qt">${esc(q.q)}</div>` +
    q.o
      .map(
        (o, i) =>
          `<button class="opt ${a === i ? 's' : ''} ${lock ? (i === q.a ? 'ok' : a === i ? 'ko' : '') : ''}" data-o="${i}"><b>${String.fromCharCode(97 + i)})</b> ${esc(o)}</button>`,
      )
      .join('') +
    (lock ? exHtml(q, a) : '') +
    `<p><button class="btn" id="pv" ${S.i ? '' : 'disabled'}>← Anterior</button> <button class="btn p" id="nx">${S.i < S.qs.length - 1 ? 'Seguinte →' : 'Terminar'}</button></p>`;
  main.querySelectorAll('.nav button').forEach(
    (b) =>
      (b.onclick = () => {
        S.i = +b.dataset.i;
        runView();
      }),
  );
  main.querySelectorAll('.opt').forEach(
    (b) =>
      (b.onclick = () => {
        if (lock) return;
        S.ans[S.i] = +b.dataset.o;
        runView();
      }),
  );
  $('#pv').onclick = () => {
    S.i--;
    runView();
  };
  $('#nx').onclick = () => (S.i < S.qs.length - 1 ? (S.i++, runView()) : finish());
  $('#fin').onclick = () => finish();
  clearInterval(tm);
  tick();
  tm = setInterval(tick, 1000);
}

// HTML com a resposta certa e a explicação.
const an = (q) => q.a < 0; // pergunta anulada: sem resposta certa, não conta
const man = (q) => (window.VerManual ? window.VerManual.btn(q) : ''); // botão "📖 Manual" (js/ver-manual.js)
// Explicação da opção que a pessoa escolheu (campo "eo", alinhado com as opções).
const porOpcao = (q, a) =>
  a != null && q.eo && q.eo[a] ? `<p><b>A tua opção, ${String.fromCharCode(97 + a)}):</b> ${esc(q.eo[a])}</p>` : '';
const exHtml = (q, a) =>
  an(q)
    ? `<div class="ex"><b>Pergunta anulada</b> <span class="bd">sem resposta certa</span> Nenhuma das opções corresponde ao Código da Estrada em vigor (art. 163.º), por isso esta pergunta não conta para a pontuação.</div>`
    : `<div class="ex"><b>Resposta certa: ${String.fromCharCode(97 + q.a)})</b>${q.u ? ' <span class="bd">resposta não confirmada</span>' : ''}${q.e}${porOpcao(q, a)}${man(q)}</div>`;

// Fecha o teste e mostra: pontuação, tempo, lista de erros e botão "Refazer as erradas".
// auto = true quando o tempo acabou (não pede confirmação).
function finish(auto) {
  const un = S.qs.filter((q, i) => !an(q) && S.ans[i] == null).length;
  if (!auto && un && !confirm(`Tens ${un} pergunta(s) por responder. Terminar mesmo assim?`))
    return;
  clearInterval(tm);
  S.live = 0;
  guardar(); // o teste acabou: apaga o que estava guardado
  if (S.usado == null) S.usado = Date.now() - S.t0;
  if (auto !== 'r' && !window.mpActive) guardarFim(auto === true);
  const wr = S.qs.filter((q, i) => !an(q) && S.ans[i] !== q.a),
    used = S.usado,
    ok = S.qs.filter((q, i) => S.ans[i] === q.a).length,
    nul = S.qs.filter(an).length,
    n = S.qs.length - nul;
  main.innerHTML = `<h1 class="t">Resultado</h1>${auto === true ? '<p><b>O tempo terminou.</b></p>' : ''}<div class="res">${ok}/${n} <small>(${Math.round((ok / Math.max(n, 1)) * 100)}%)</small></div><p>Certas: ${ok} · Erradas: ${n - ok - un} · Por responder: ${un}${nul ? ' · Anuladas: ' + nul : ''} · Tempo: ${fmt(Math.min(used, S.lim || used))}</p>
<p>${wr.length ? `<button class="btn p" id="rt">Refazer as erradas (${wr.length})</button>` : '<a class="btn p" href="#/solo">Novo teste</a>'} <button type="button" class="btn vi">Voltar ao início</button></p><div class="filtros" role="group" aria-label="Filtrar perguntas" style="display:flex;flex-wrap:wrap;gap:.5rem;margin:1rem 0"></div><div id="rv"></div><p><button type="button" class="btn vi">Voltar ao início</button></p>`;
  // No fim o resumo vem sempre pela ordem original dos testes (teste e, dentro dele, nº da pergunta),
  // mesmo que o teste tenha corrido com as perguntas baralhadas.
  const orig = (q) => {
      let best = [1e9, 0];
      q.t.forEach((t, j) => {
        const k = t * 1000 + q.p[j];
        if ((!S.sel || S.sel.has(t)) && k < best[0] * 1000 + best[1]) best = [t, q.p[j]];
      });
      return best[0] === 1e9 ? [q.t[0], q.p[0]] : best;
    },
    okey = (q) => {
      const [t, p] = orig(q);
      return t * 1000 + p;
    };
  // Filtros do resumo: todas, certas, erradas e por responder (as anuladas só aparecem em "Todas").
  const FILTROS = [
    ['Todas', () => true],
    ['Certas', (x) => !an(x.q) && x.a === x.q.a],
    ['Erradas', (x) => !an(x.q) && x.a != null && x.a !== x.q.a],
    ['Por responder', (x) => !an(x.q) && x.a == null],
  ];
  const todas = S.qs.map((q, i) => ({ q, i, a: S.ans[i] }));
  const show = (f) =>
    ($('#rv').innerHTML =
      todas
        .filter(FILTROS[f][1])
        .sort((x, y) => okey(x.q) - okey(y.q))
        .map(
          ({ q, i, a }) =>
            `<div class="ri"><b>${orig(q)[1]}.</b> <small class="ot">${esc(T[orig(q)[0]].s)} — ${esc(T[orig(q)[0]].n)}</small> <span class="qt">${esc(q.q)}</span>` +
            q.o
              .map(
                (o, k) =>
                  `<div class="opt ${k === q.a ? 'ok' : k === a ? 'ko' : ''}"><b>${String.fromCharCode(97 + k)})</b> ${esc(o)}${k === a ? ' ← a tua resposta' : ''}</div>`,
              )
              .join('') +
            (a == null ? '<small>Sem resposta.</small>' : '') +
            exHtml(q, a) +
            '</div>',
        )
        .join('') || '<p>Não há perguntas neste grupo.</p>');
  const barra = main.querySelector('.filtros');
  barra.innerHTML = FILTROS.map(([nome, f], k) => `<button type="button" class="btn" data-f="${k}">${nome} (${todas.filter(f).length})</button>`).join('');
  const escolher = (k) => {
    barra.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('p', +b.dataset.f === k);
      b.setAttribute('aria-pressed', +b.dataset.f === k);
    });
    show(k);
  };
  barra.querySelectorAll('button').forEach((b) => (b.onclick = () => escolher(+b.dataset.f)));
  escolher(0);
  // "Voltar ao início": esquece este resultado e volta ao ecrã Sozinho / Multijogador.
  main.querySelectorAll('.vi').forEach(
    (b) =>
      (b.onclick = (e) => {
        try {
          localStorage.removeItem(CHAVE_FIM);
        } catch (err) {}
        S = null;
        home(e);
      }),
  );
  if ($('#rt'))
    $('#rt').onclick = () => {
      const p = wr.slice();
      for (let i = p.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [p[i], p[j]] = [p[j], p[i]];
      }
      S = { live: 1, qs: p, ans: [], i: 0, t0: Date.now(), lim: S.lim, imm: S.imm, sel: S.sel };
      history.pushState(null, '', '#/quiz/run');
      runView();
      scrollTo(0, 0);
    };
  scrollTo(0, 0);
}
// Teste que estava a meio (a página recarregou): volta ao ecrã do teste.
if (!window.mpActive && !S) {
  const g = recuperar();
  if (g) {
    S = g;
    history.replaceState(null, '', location.pathname + location.search + '#/quiz/run');
  }
}
const verResultado = location.hash === '#/quiz/run' && !S; // a página recarregou no ecrã do resultado
route();
if (verResultado && !window.mpActive) {
  const f = recuperarFim();
  if (f) {
    S = f;
    finish(f.auto ? true : 'r');
    history.replaceState(null, '', location.pathname + location.search + '#/quiz/run');
  }
}
