// Professor Virtual: botão flutuante e conversa. Não altera o código dos testes; lê o que está no ecrã.
const API = 'https://professor-conducao.rmagentsai.workers.dev';

const ler = (k, v) => { try { return JSON.parse(localStorage.getItem('prof:' + k)) ?? v; } catch { return v; } };
const gravar = (k, v) => { try { localStorage.setItem('prof:' + k, JSON.stringify(v)); } catch {} };
let conversas = ler('conversas', []), atual = null, ocupado = false;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- Mascote: robô formador (normal, pensar, explicar, feliz, alerta) ----------
const olhos = { normal: '<circle cx="24" cy="30" r="4"/><circle cx="40" cy="30" r="4"/>', pensar: '<circle cx="26" cy="27" r="4"/><circle cx="42" cy="27" r="4"/>', explicar: '<circle cx="24" cy="30" r="5"/><circle cx="40" cy="30" r="3"/>', feliz: '<path d="M19 32q5-8 10 0M35 32q5-8 10 0" fill="none" stroke="#7df3ff" stroke-width="3"/>', alerta: '<circle cx="24" cy="30" r="6"/><circle cx="40" cy="30" r="6"/>' };
const bocas = { normal: 'M26 41h12', pensar: 'M28 42l9-3', explicar: 'M27 39q5 8 10 0z', feliz: 'M24 38q8 10 16 0', alerta: 'M29 42a3 3 0 1 0 6 0a3 3 0 1 0-6 0' };
const mascote = (e) => `<svg viewBox="0 0 64 70" aria-hidden="true"><path d="M32 12V5" stroke="#12335c" stroke-width="3"/><circle cx="32" cy="5" r="4" fill="${e === 'alerta' ? '#e5484d' : '#ffc21a'}"/><rect x="8" y="12" width="48" height="42" rx="16" fill="#e8eef7" stroke="#12335c" stroke-width="3"/><rect x="14" y="20" width="36" height="28" rx="10" fill="#12335c"/><g fill="#7df3ff">${olhos[e]}</g><path d="${bocas[e]}" fill="none" stroke="#7df3ff" stroke-width="3" stroke-linecap="round"/><path d="M20 55l12 6 12-6v13H20z" fill="#0b57b7"/><path d="M29 59h6l2 11h-10z" fill="#ffc21a"/></svg>`;

document.head.insertAdjacentHTML('beforeend', `<style>
.pf{--c:#fff;--t:#132033;--l:#d6dce6;--s:#eef2f8;font:16px/1.5 system-ui,sans-serif;color:var(--t)}
@media(prefers-color-scheme:dark){.pf{--c:#152031;--t:#e8edf5;--l:#2a3a54;--s:#0d141f}}
.pf button,.pf textarea,.pf select{font:inherit;color:inherit;background:var(--s);border:1px solid var(--l);border-radius:10px;padding:.4rem .7rem;cursor:pointer}
.pf :focus-visible{outline:3px solid #0b57b7}
.pf .pf-bola{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:99990;width:68px;height:68px;border-radius:50%;padding:6px;background:#ffc21a}
.pf-jan{position:fixed;right:16px;bottom:96px;z-index:99991;width:min(400px,calc(100vw - 32px));height:min(620px,calc(100dvh - 120px));display:flex;flex-direction:column;background:var(--c);border:2px solid #12335c;border-radius:18px;overflow:hidden}
.pf-jan[hidden]{display:none}
.pf-topo{display:flex;align-items:center;gap:.5rem;padding:.5rem;border-bottom:4px solid #ffc21a}.pf-topo svg{width:44px}.pf-topo b{flex:1}
.pf-msgs{flex:1;overflow:auto;padding:.8rem}.pf-m{margin:0 0 .7rem;padding:.6rem .8rem;border-radius:14px;background:var(--s);white-space:pre-wrap;overflow-wrap:anywhere}
.pf-m.aluno{margin-left:15%;background:#0b57b7;color:#fff}.pf-m small{display:block;margin-top:.4rem}.pf-m a{color:inherit}
.pf-baixo{display:flex;gap:.5rem;padding:.6rem;border-top:1px solid var(--l)}.pf-baixo textarea{flex:1;resize:none;cursor:text}
.pf-hist{padding:0 .5rem;display:flex;gap:.4rem;margin-top:.4rem}.pf-hist select{flex:1;min-width:0}
.pf-pedir{display:block;margin-top:.6rem;font:inherit;padding:.5rem .8rem;border-radius:10px;border:2px solid #0b57b7;background:#ffc21a;color:#12171e;cursor:pointer}
</style>`);
document.body.insertAdjacentHTML('beforeend', `<div class="pf"><button class="pf-bola" aria-label="Falar com o professor">${mascote('normal')}</button>
<section class="pf-jan" hidden aria-label="Professor virtual"><div class="pf-topo"><span class="pf-cara">${mascote('normal')}</span><b>Professor</b><select class="pf-nivel" aria-label="Nível"><option>iniciante</option><option selected>intermédio</option><option>avançado</option></select><button class="pf-x" aria-label="Fechar">✕</button></div>
<div class="pf-hist"><select aria-label="Histórico"></select><button class="pf-nova">Nova</button><button class="pf-apagar" title="Apaga conversas e resultados deste dispositivo">Apagar tudo</button></div>
<div class="pf-msgs" aria-live="polite"></div><div class="pf-baixo"><textarea rows="2" maxlength="2000" placeholder="Escreve a tua dúvida" aria-label="Pergunta"></textarea><button class="pf-env">Enviar</button></div></section></div>`);
const jan = $('.pf-jan'), msgs = $('.pf-msgs'), caixa = $('.pf-baixo textarea'), hist = $('.pf-hist select'), nivel = $('.pf-nivel');
const cara = (e) => ($('.pf-cara').innerHTML = mascote(e));
nivel.value = ler('nivel', 'intermédio');
nivel.onchange = () => gravar('nivel', nivel.value);

function nova() { atual = { id: Date.now(), m: [] }; desenhar(); }
function desenhar() {
  hist.innerHTML = '<option value="">Conversas anteriores</option>' + conversas.map((c) => `<option value="${c.id}">${esc(c.m[0]?.texto.slice(0, 40) || 'Conversa')}</option>`).join('');
  msgs.innerHTML = (atual.m.length ? atual.m : [{ de: 'prof', texto: 'Olá! Sou o teu professor. Pergunta-me sobre a matéria, pede um exercício ou pede ajuda para encontrar uma página.' }])
    .map((m) => `<div class="pf-m ${m.de}">${esc(m.texto).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}${(m.fontes || []).map((f, i) => !new RegExp('\\[[\\d, ]*\\b' + (i + 1) + '\\b[\\d, ]*\\]').test(m.texto) ? '' : `<small>[${i + 1}] ${f.url ? `<a href="${esc(f.url)}">${esc(f.titulo)}</a>` : esc(f.titulo)}</small>`).join('')}</div>`).join('');
  msgs.scrollTop = msgs.scrollHeight;
}
function guardarConversa() { conversas = [atual, ...conversas.filter((c) => c.id !== atual.id)].slice(0, 20); gravar('conversas', conversas); }

async function token() {
  const [{ getApps }, { getAuth }] = await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'), import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js')]);
  const { firebaseConfig } = await import('../firebase-config.js');
  const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
  const auth = getAuth(getApps()[0] || initializeApp(firebaseConfig));
  await auth.authStateReady();
  return auth.currentUser?.getIdToken();
}
const emTeste = () => !!$('.qbar') && !!$('.opt') && !$('.ex');
function contexto() {
  const seguro = /(manual|sinais|apresentacoes)/.test(location.pathname); // nunca lê formulários, simulador ou salas
  return { titulo: document.title + ' (' + location.pathname.split('/').pop() + location.hash + ')', texto: seguro ? ($('main')?.innerText || '').slice(0, 2500) : '' };
}
const dificuldades = () => Object.entries(ler('resultados', {})).filter(([, r]) => r.erros).sort((a, b) => b[1].erros - a[1].erros).slice(0, 4).map(([t, r]) => `${t} (${r.erros} erros em ${r.total})`).join('; ');

async function perguntar(texto, pergunta, extra) {
  texto = texto.trim();
  if (!texto || ocupado) return;
  jan.hidden = false;
  atual.m.push({ de: 'aluno', texto, extra });
  caixa.value = '';
  if (emTeste()) { atual.m.push({ de: 'prof', texto: 'Estás a meio de um teste. Responde primeiro; depois explico-te tudo.' }); cara('alerta'); return desenhar(); }
  ocupado = true; desenhar(); cara('pensar');
  msgs.insertAdjacentHTML('beforeend', '<div class="pf-m prof">A pensar…</div>');
  const conversa = atual;
  // Pergunta escrita à mão: vai buscar ao ecrã as opções dessa pergunta.
  pergunta ||= [...document.querySelectorAll('.ex')].map(questao).find((q) => q && limpa(texto).includes(q.texto));
  if (pergunta) conversa.q = pergunta;
  else if (/op[çc][ãa]o|op[çc][õo]es|al[íi]nea|resposta|errad|cert/i.test(texto)) pergunta = conversa.q;
  try {
    const t = await token();
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', ...(t && { authorization: 'Bearer ' + t }) }, body: JSON.stringify({ mensagens: conversa.m.slice(-8).map(({ de, texto, extra }) => ({ de, texto: (extra || texto).slice(0, 2000) })), pergunta, pagina: contexto(), dificuldades: dificuldades(), nivel: nivel.value }), signal: AbortSignal.timeout(40000) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.erro);
    const tom = d.texto.match(/^\s*\[(alerta|feliz|explicar)\]/)?.[1] || 'explicar';
    conversa.m.push({ de: 'prof', texto: d.texto.replace(/^\s*\[\w+\]\s*/, ''), fontes: d.fontes });
    cara(tom);
  } catch (e) {
    conversa.m.push({ de: 'prof', texto: e.name === 'Error' ? e.message : 'Não consegui ligar ao professor. Verifica a ligação e tenta outra vez.' });
    cara('alerta');
  }
  ocupado = false; guardarConversa(); desenhar();
}

// ---------- Testes, exame e multijogador: botão nas explicações e registo de dificuldades ----------
const limpa = (s) => String(s).replace(/\s+/g, ' ').trim();
function questao(ex) {
  // sobe até ao primeiro bloco que tem a pergunta (.qt) e as opções
  let bloco = ex.parentElement;
  while (bloco && !(bloco.querySelector('.qt') && bloco.querySelector('.opt'))) bloco = bloco.parentElement;
  if (!bloco || bloco.querySelectorAll('.qt').length !== 1) return null;
  const botoes = [...bloco.querySelectorAll('.opt')];
  const semLetra = (b) => limpa(b.textContent).replace(/^[a-f]\)\s*/, '').replace(/\s*← a tua resposta$/, '');
  const texto = limpa(bloco.querySelector('.qt').textContent).replace(/^\d+\.\s*/, '');
  const q = (window.QS || []).find((x) => limpa(x.q) === texto && x.o.length === botoes.length);
  const escolhida = botoes.findIndex((b) => b.matches('.s,.ko') || b.textContent.includes('← a tua resposta'));
  const certa = q ? botoes.findIndex((b) => semLetra(b) === limpa(q.o[q.a] ?? '')) : botoes.findIndex((b) => b.matches('.ok'));
  return { texto, opcoes: botoes.map(semLetra), escolhida, certa, explicacao: limpa(ex.textContent), tema: q ? window.TESTS?.[q.t[0]]?.n : null };
}
const contadas = new Set(JSON.parse(sessionStorage.getItem('prof:contadas') || '[]'));
function marcar() {
  document.querySelectorAll('.ex:not([data-pf])').forEach((ex) => {
    const q = questao(ex);
    if (!q) return;
    ex.dataset.pf = 1;
    const chave = q.texto + ':' + q.escolhida;
    if (q.tema && q.escolhida >= 0 && q.certa >= 0 && !contadas.has(chave)) {
      contadas.add(chave);
      sessionStorage.setItem('prof:contadas', JSON.stringify([...contadas]));
      const res = ler('resultados', {}), r = (res[q.tema] ||= { total: 0, erros: 0 });
      r.total++; if (q.escolhida !== q.certa) r.erros++;
      gravar('resultados', res);
    }
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pf-pedir'; b.textContent = 'Perguntar ao professor';
    b.onclick = () => { nova(); perguntar('Explica-me esta pergunta e cada uma das opções.', q); };
    ex.append(b);
  });
}
// ---------- Manual e apresentações: o mesmo botão, sobre a nota ou o diapositivo ----------
function botao(aoClicar) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'pf-pedir'; b.textContent = 'Perguntar ao professor';
  b.onclick = (e) => { e.stopPropagation(); if (ocupado) return void (jan.hidden = false); nova(); aoClicar(); };
  return b;
}
// A conversa mostra só o pedido curto; o texto da matéria segue junto para o professor.
const explicar = (pedido, materia) => perguntar(pedido, undefined, `${pedido}\n\n${materia}`);
function marcarMateria() {
  const nota = $('#main #txt');
  if (nota && !nota.parentNode.querySelector('.pf-nota')) {
    const b = botao(() => explicar(`Explica-me esta matéria do manual: ${limpa($('#main h2')?.textContent || '')}.`, nota.innerText));
    b.classList.add('pf-nota');
    nota.before(b);
  }
  const onde = $('#onde');
  if (onde && !onde.parentNode.querySelector('.pf-slide')) {
    const b = botao(() => explicar(`Explica-me o diapositivo ${limpa($('#num')?.textContent || '').split(' ')[0]} da apresentação «${limpa($('.cabeca h1')?.textContent || '')}».`, $('#guiao').innerText));
    b.classList.add('pf-slide');
    onde.after(b);
  }
  // Vista "em páginas": um botão por diapositivo.
  document.querySelectorAll('.pagina figcaption:not(:empty)').forEach((f) => {
    if (f.querySelector('.pf-pedir')) return;
    const materia = f.innerText, n = +f.parentNode.dataset.n + 1;
    f.append(botao(() => explicar(`Explica-me o diapositivo ${n} da apresentação «${limpa($('.cabeca h1')?.textContent || '')}».`, materia)));
  });
  // Perguntas dos testes dentro das apresentações (depois de confirmar a resposta).
  const ex = $('.pr-ex');
  if (ex && !ex.querySelector('.pf-pedir')) {
    const carta = ex.closest('.pr-carta'), opts = [...carta.querySelectorAll('.pr-opt')];
    const semLetra = (b) => limpa(b.textContent).replace(/^[a-f]\)\s*/, '');
    const texto = limpa(carta.querySelector('.fc-q').textContent), certa = opts.findIndex((b) => b.matches('.ok')), errada = opts.findIndex((b) => b.matches('.ko'));
    const q = { texto, opcoes: opts.map(semLetra), certa, escolhida: errada >= 0 ? errada : certa, explicacao: limpa(ex.textContent), tema: null };
    ex.append(botao(() => perguntar('Explica-me esta pergunta e cada uma das opções.', q)));
  }
}
new MutationObserver(() => { marcar(); marcarMateria(); }).observe(document.body, { childList: true, subtree: true });

$('.pf-bola').onclick = () => { jan.hidden = !jan.hidden; if (!jan.hidden) caixa.focus(); };
$('.pf-x').onclick = () => (jan.hidden = true);
$('.pf-env').onclick = () => perguntar(caixa.value);
caixa.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); perguntar(caixa.value); } };
jan.onkeydown = (e) => { if (e.key === 'Escape') jan.hidden = true; e.stopPropagation(); };
$('.pf-nova').onclick = () => !ocupado && nova();
hist.onchange = () => { const c = conversas.find((x) => x.id == hist.value); if (c && !ocupado) { atual = c; desenhar(); } };
$('.pf-apagar').onclick = () => { if (ocupado || !confirm('Apagar conversas e resultados guardados neste dispositivo?')) return; conversas = []; gravar('conversas', []); gravar('resultados', {}); nova(); };
nova(); marcar(); marcarMateria();
