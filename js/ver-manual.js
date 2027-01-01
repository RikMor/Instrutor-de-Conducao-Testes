/* ==========================================================================
   ver-manual.js  —  botões "📖 Manual" e "🎞️ Apresentação" em cada resposta
   --------------------------------------------------------------------------
   Põe, a seguir à explicação de uma resposta, um botão que abre o manual numa janela por cima
   da página, já na nota onde está a resposta e com a frase destacada, e (quando a matéria está
   numa apresentação) um botão que abre a apresentação no diapositivo certo.

   Manual — como encontra a nota:
     1. Se a pergunta tiver ligação em js/manual-refs.js (window.QREF / window.QREF_N), usa-a:
          QREF[id da pergunta] = [chave da nota, frase a destacar, outra frase, ...]
          QREF_N[chave da nota] = id da nota no manual
     2. Senão, o próprio manual procura (manual.js, rota "achar"): compara a pergunta, a resposta
        certa e a explicação com as frases de todas as notas e abre a melhor.

   Apresentação — js/apresentacoes-refs.js (gerado por SO-NO-TEU-PC/ligar-apresentacoes.mjs):
        QAP[chave da pergunta] = [[id da apresentação, nº do diapositivo], ...]
        AP_INFO[id da apresentação] = [disciplina, nº, título, total de diapositivos]
      A chave é calculada aqui (chave(q)) a partir do texto da pergunta e das opções (por ordem
      alfabética, para o milionário poder baralhá-las). Se a pergunta mudar de texto, a ligação
      deixa de aparecer até se voltar a correr o script (nunca aponta para a apresentação errada).

   Uso nas páginas:
     VerManual.btn(q)           HTML dos dois botões (vazio se a pergunta foi anulada)
     VerManual.btnManual(q)     só o botão do manual
     VerManual.btnAp(q, classe) só o(s) botão(ões) da apresentação (classe CSS opcional)
     VerManual.destino(q)       parte do endereço do manual:  <nota>?h=<frase>  ou  achar?p=...
     VerManual.abrirLista()     abre a lista das apresentações por cima da página
     VerManual.apRefs(q)        [[id da apresentação, nº do diapositivo], ...]
     VerManual.chave(q)         chave da pergunta
   O clique é tratado aqui (um só ouvinte para a página toda).
   ========================================================================== */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const semHtml = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

  // Texto da resposta certa. Aceita opções em texto (q.o[q.a]) ou objetos { t, ok } (milionário).
  function certaDe(q) {
    if (!Array.isArray(q.o)) return '';
    const ok = q.o.find((o) => o && typeof o === 'object' && o.ok);
    const o = ok || q.o[q.a];
    return o == null ? '' : typeof o === 'object' ? o.t : o;
  }

  function destino(q) {
    const ref = window.QREF && window.QREF[q.id];
    if (ref && window.QREF_N && window.QREF_N[ref[0]])
      return window.QREF_N[ref[0]] + '?' + ref.slice(1).map((f) => 'h=' + encodeURIComponent(f)).join('&');
    const u = (k, v) => k + '=' + encodeURIComponent(v);
    return 'achar?' + [u('p', semHtml(q.q)), u('r', semHtml(certaDe(q))), u('e', semHtml(q.e).slice(0, 400))].join('&');
  }

  // ---------- Ligação às apresentações ----------
  // Tem de dar o mesmo resultado que a função chave() de SO-NO-TEU-PC/ligar-apresentacoes.mjs.
  const nk = (s) => semHtml(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
  function chave(q) {
    const t = nk(q.qo != null ? q.qo : q.q) + '|' + (q.o || []).map((o) => nk(o && typeof o === 'object' ? o.t : o)).sort().join('|');
    let h = 0x811c9dc5;
    for (let i = 0; i < t.length; i++) {
      h ^= t.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(36);
  }
  const apRefs = (q) => (q && !(q.a < 0) && window.QAP && window.QAP[chave(q)]) || [];
  const CURTO = { mec: 'Mecânica', ped: 'Pedagogia', psi: 'Psicologia' };

  function btnManual(q) {
    if (!q || q.a < 0) return ''; // pergunta anulada: não há resposta para procurar
    return `<button type="button" class="vm-btn" data-vm="${esc(destino(q))}">📖 Manual</button>`;
  }
  function btnAp(q, cls) {
    return apRefs(q)
      .map(([id, n]) => {
        const info = (window.AP_INFO && window.AP_INFO[id]) || [];
        const nome = (CURTO[id.split('-')[0]] || 'Apresentação') + ' ' + (info[1] != null ? info[1] : '');
        return `<button type="button" class="${cls || 'vm-btn'} vm-ap-btn" data-vap="${esc(id + '|' + n)}" title="${esc((info[0] || '') + ' — ' + (info[2] || ''))}">🎞️ ${esc(nome)}${n ? ' · slide ' + n : ''}</button>`;
      })
      .join(' ');
  }
  const btn = (q) => btnManual(q) + (btnAp(q) ? ' ' + btnAp(q) : '');

  // O estilo dos botões e da janela carrega logo com o script (as páginas não precisam de o pedir).
  if (!document.querySelector('link[href*="css/ver-manual.css"]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'css/ver-manual.css?v=2';
    document.head.appendChild(l);
  }

  // ---------- Janelas por cima da página (manual e apresentação) ----------
  const janelas = {};
  function criar(tipo, titulo) {
    const caixa = document.createElement('div');
    caixa.className = 'vm vm-' + tipo;
    caixa.hidden = true;
    caixa.innerHTML = `<div class="vm-dlg" role="dialog" aria-modal="true" aria-label="${titulo}"><div class="vm-h"><b>${titulo}</b><button type="button" class="vm-x">Fechar</button></div><iframe title="${titulo}" allow="fullscreen"></iframe></div>`;
    document.body.appendChild(caixa);
    caixa.addEventListener('click', (e) => {
      if (e.target === caixa || e.target.closest('.vm-x')) fechar(tipo);
    });
    return (janelas[tipo] = caixa);
  }
  function mostrar(tipo, titulo, url, hashDestino) {
    const caixa = janelas[tipo] || criar(tipo, titulo);
    const fr = caixa.querySelector('iframe');
    if (!fr.getAttribute('src')) fr.src = url;
    else if (hashDestino != null) {
      // O manual já está aberto: só muda a nota (ou recarrega se for a mesma).
      try {
        if (fr.contentWindow.location.hash === '#/' + hashDestino) fr.contentWindow.location.reload();
        else fr.contentWindow.location.hash = '#/' + hashDestino;
      } catch (e) {
        fr.src = url;
      }
    } else if (fr.src !== new URL(url, location.href).href) fr.src = url;
    else fr.contentWindow.location.reload();
    caixa.hidden = false;
    document.body.classList.add('vm-aberto');
    caixa.querySelector('.vm-x').focus();
  }
  function fechar(tipo) {
    if (janelas[tipo]) janelas[tipo].hidden = true;
    if (!Object.values(janelas).some((c) => !c.hidden)) document.body.classList.remove('vm-aberto');
  }
  const abrir = (to) => mostrar('manual', '📖 Manual', 'manual.html?embed=1#/' + to, to);
  // n = nº do diapositivo (1, 2, ...); 0 ou vazio = o primeiro.
  const abrirAp = (id, n) => mostrar('apres', '🎞️ Apresentação', 'apresentacoes.html?embed=1&ap=' + encodeURIComponent(id) + '&n=' + Math.max(0, (Number(n) || 1) - 1));

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    // fecha primeiro a que está mais por cima (a apresentação abre-se depois do manual, por isso vem a seguir no DOM)
    const aberta = Object.values(janelas).filter((c) => !c.hidden).pop();
    if (aberta) fechar(aberta.className.includes('vm-apres') ? 'apres' : 'manual');
  });
  const abrirLista = () => mostrar('apres', '🎞️ Apresentações', 'apresentacoes.html?embed=1');

  // Fase de captura: funciona mesmo dentro de janelas dos jogos que travam o clique (stopPropagation).
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-vm],[data-vap]');
    if (!t) return;
    e.preventDefault();
    if (t.dataset.vap) {
      const [id, n] = t.dataset.vap.split('|');
      abrirAp(id, n);
    } else abrir(t.dataset.vm);
  }, true);

  window.VerManual = { btn, btnManual, btnAp, destino, abrir, abrirAp, abrirLista, apRefs, chave };
})();
