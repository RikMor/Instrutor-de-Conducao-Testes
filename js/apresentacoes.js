/* apresentacoes.js — Os diapositivos e o guião vêm do Firestore (conteudo/m-ap-<id>-NN; o texto é o que cada slide representa).
   "Abrir ecrã do público" abre uma segunda janela só com o diapositivo, sincronizada com esta. */
(function () {
  // Gerado a partir dos PDFs do vault (id = disciplina-número; os slides estão em conteudo/m-ap-<id>-NN).
  var LISTA = [
    {"id": "mec-00", "disc": "Técnica Automóvel (Mecânica)", "num": 0, "titulo": "Mecânica geral (revisão para o exame)", "total": 20},
    {"id": "mec-01", "disc": "Técnica Automóvel (Mecânica)", "num": 1, "titulo": "Enquadramento Legal e Classificação de Veículos", "total": 12},
    {"id": "mec-02", "disc": "Técnica Automóvel (Mecânica)", "num": 2, "titulo": "Fundamentos de Engenharia Automóvel", "total": 12},
    {"id": "mec-03", "disc": "Técnica Automóvel (Mecânica)", "num": 3, "titulo": "Painel de Instrumentos e Alertas", "total": 13},
    {"id": "mec-04", "disc": "Técnica Automóvel (Mecânica)", "num": 4, "titulo": "Cinemática Automóvel e o Tacógrafo", "total": 11},
    {"id": "mec-05", "disc": "Técnica Automóvel (Mecânica)", "num": 5, "titulo": "Telemática para Veículos Pesados", "total": 11},
    {"id": "mec-06", "disc": "Técnica Automóvel (Mecânica)", "num": 6, "titulo": "Tacógrafos e Tempos de Condução", "total": 14},
    {"id": "mec-07", "disc": "Técnica Automóvel (Mecânica)", "num": 7, "titulo": "Segurança Técnica de Veículos Pesados", "total": 12},
    {"id": "mec-08", "disc": "Técnica Automóvel (Mecânica)", "num": 8, "titulo": "Legislação e Conformidade em Transportes Rodoviários", "total": 12},
    {"id": "mec-09", "disc": "Técnica Automóvel (Mecânica)", "num": 9, "titulo": "Engenharia de Motores", "total": 10},
    {"id": "mec-10", "disc": "Técnica Automóvel (Mecânica)", "num": 10, "titulo": "Sistemas de Apoio a Motores Pesados", "total": 10},
    {"id": "mec-11", "disc": "Técnica Automóvel (Mecânica)", "num": 11, "titulo": "Propulsão e Controlo em Veículos Pesados", "total": 7},
    {"id": "mec-12", "disc": "Técnica Automóvel (Mecânica)", "num": 12, "titulo": "Transmissão em Veículos Pesados", "total": 11},
    {"id": "mec-13", "disc": "Técnica Automóvel (Mecânica)", "num": 13, "titulo": "Dinâmica de Veículos Pesados", "total": 11},
    {"id": "mec-14", "disc": "Técnica Automóvel (Mecânica)", "num": 14, "titulo": "Sistemas de Travagem e Retardadores em Veículos Pesados", "total": 10},
    {"id": "mec-15", "disc": "Técnica Automóvel (Mecânica)", "num": 15, "titulo": "Sistemas Críticos em Veículos Pesados", "total": 11},
    {"id": "mec-16", "disc": "Técnica Automóvel (Mecânica)", "num": 16, "titulo": "Condução de Pesados em Condições Adversas", "total": 12},
    {"id": "mec-17", "disc": "Técnica Automóvel (Mecânica)", "num": 17, "titulo": "Conformidade Ambiental em Veículos Pesados", "total": 9},
    {"id": "ped-01", "disc": "Métodos de Ensino e Pedagogia", "num": 1, "titulo": "Fundamentos da Pedagogia", "total": 6},
    {"id": "ped-02", "disc": "Métodos de Ensino e Pedagogia", "num": 2, "titulo": "Engenharia da Aprendizagem", "total": 9},
    {"id": "ped-03", "disc": "Métodos de Ensino e Pedagogia", "num": 3, "titulo": "O Blueprint do Ensino - Arquitetura Pedagógica e Planificação", "total": 10},
    {"id": "ped-04", "disc": "Métodos de Ensino e Pedagogia", "num": 4, "titulo": "O Blueprint Pedagógico - Métodos de Ensino e Domínios do Saber", "total": 8},
    {"id": "ped-05", "disc": "Métodos de Ensino e Pedagogia", "num": 5, "titulo": "O Circuito Pedagógico - Engenharia da Condução", "total": 12},
    {"id": "ped-06", "disc": "Métodos de Ensino e Pedagogia", "num": 6, "titulo": "A Arquitetura da Avaliação Pedagógica", "total": 10},
    {"id": "psi-00", "disc": "Psicologia na Condução", "num": 0, "titulo": "Psicologia na Condução (resumo geral)", "total": 14},
    {"id": "psi-01", "disc": "Psicologia na Condução", "num": 1, "titulo": "A Psicologia da Função Condução - Do Instinto à Experiência", "total": 12},
    {"id": "psi-02", "disc": "Psicologia na Condução", "num": 2, "titulo": "A Arquitetura Cognitiva do Condutor", "total": 12},
    {"id": "psi-03", "disc": "Psicologia na Condução", "num": 3, "titulo": "A Mecânica Cognitiva da Condução", "total": 8},
    {"id": "psi-04", "disc": "Psicologia na Condução", "num": 4, "titulo": "O Agir na Condução", "total": 10},
    {"id": "psi-05", "disc": "Psicologia na Condução", "num": 5, "titulo": "O Condutor, o Meio e o Cérebro", "total": 10},
    {"id": "psi-06", "disc": "Psicologia na Condução", "num": 6, "titulo": "Álcool e a Degradação Visual na Condução", "total": 10},
    {"id": "psi-07", "disc": "Psicologia na Condução", "num": 7, "titulo": "Dinâmica da Alcoolemia na Condução", "total": 8},
    {"id": "psi-08", "disc": "Psicologia na Condução", "num": 8, "titulo": "Psicologia do Risco na Condução", "total": 10}
  ];
  var main = document.querySelector('#main');
  var publico = /[?&]publico=1/.test(location.search);
  var canal = new BroadcastChannel('apresentacao');
  var ap = null, i = 0, inicio = 0;
  if (publico) document.body.classList.add('publico');

  var dados = function (n) { return window.DADOS.modulo('ap-' + ap.id + '-' + String(n + 1).padStart(2, '0')); };
  var $ = function (s) { return main.querySelector(s); };

  var CLASSE = { mec: 'd-mec', ped: 'd-ped', psi: 'd-psi' };
  var NOME_CURTO = { mec: 'Mecânica', ped: 'Pedagogia', psi: 'Psicologia' }; // ordem dos cartões
  var disc = null, pesquisa = ''; // disc = disciplina aberta (mec, ped, psi) ou null no ecrã das disciplinas
  var prefixo = function (a) { return a.id.split('-')[0]; };
  var texto = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var DESCRICAO = {
    mec: 'Veículos pesados, motores, tacógrafos, travagem, legislação de transportes e conformidade ambiental.',
    ped: 'Fundamentos da pedagogia, aprendizagem, planificação, métodos de ensino e avaliação.',
    psi: 'Perceção, decisão e comportamento do condutor, álcool, fadiga e psicologia do risco.'
  };
  // Texto de um slide: "Título\n\ncorpo" -> título a negrito e corpo por baixo.
  var formatar = function (n) {
    var k = String(n).indexOf('\n\n');
    return k < 0 ? texto(n) : '<b>' + texto(n.slice(0, k)) + '</b>' + texto(n.slice(k + 2));
  };
  // Ligação "Onde fica no manual": usa a procura do manual (rota achar), com o título do slide e a explicação,
  // e abre a nota do manual mais parecida com a frase destacada (botão tratado por js/ver-manual.js).
  // Onde procurar no manual: só os módulos e os resumos de aulas da disciplina da apresentação.
  var ONDE_PROCURAR = { mec: 'mecanica,aulas', ped: 'pedagogia,aulas', psi: 'psicologia,aulas' };
  var ondeNoManual = function (n) {
    var k = String(n).indexOf('\n\n'), tit = k < 0 ? '' : n.slice(0, k), corpo = k < 0 ? String(n) : n.slice(k + 2);
    if (tit === 'Título') tit = ap.titulo;
    var u = function (c, v) { return c + '=' + encodeURIComponent(v); };
    return 'achar?' + [u('p', ap.titulo), u('r', tit), u('e', corpo.slice(0, 400)), u('m', ONDE_PROCURAR[prefixo(ap)]), u('d', ap.disc)].join('&');
  };
  var botaoManual = function (n, id) {
    return '<button type="button" class="btn vm-btn"' + (id ? ' id="' + id + '"' : '') + ' data-vm="' + texto(ondeNoManual(n)) + '">📖 Onde fica no manual</button>';
  };
  var daDisc = function (d) { return LISTA.filter(function (a) { return prefixo(a) === d; }); };

  // Passo 1: cartões das disciplinas. Passo 2: as apresentações da disciplina escolhida.
  function lista() {
    ap = null;
    main.className = '';
    var slides = LISTA.reduce(function (t, a) { return t + a.total; }, 0);
    if (!disc) {
      main.innerHTML = '<div class="ap-topo"><div><h1>Apresentações</h1><p>Escolhe a disciplina e depois a apresentação.</p></div>' +
        '<div class="ap-num"><div><b>' + LISTA.length + '</b><span>apresentações</span></div><div><b>' + slides + '</b><span>diapositivos</span></div></div></div>' +
        '<div class="ap-disciplinas">' + Object.keys(NOME_CURTO).map(function (d) {
          var itens = daDisc(d), total = itens.reduce(function (t, a) { return t + a.total; }, 0);
          return '<button type="button" class="ap-disc ' + CLASSE[d] + '" data-d="' + d + '"><span class="ap-disc-n">' + itens.length + '</span>' +
            '<h2>' + texto(itens[0].disc) + '</h2><p>' + DESCRICAO[d] + '</p>' +
            '<span class="ap-meta"><span>' + itens.length + ' apresentações · ' + total + ' diapositivos</span><span class="ap-ver">Escolher →</span></span></button>';
        }).join('') + '</div>';
      main.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { disc = b.dataset.d; pesquisa = ''; lista(); scrollTo(0, 0); }; });
      return;
    }
    var itens = daDisc(disc);
    main.className = CLASSE[disc];
    main.innerHTML = '<div class="cabeca"><button class="btn voltar" id="voltar">← Disciplinas</button>' +
      '<div class="tit"><small>Disciplina</small><h1>' + texto(itens[0].disc) + '</h1></div>' +
      '<input class="ap-pesq" id="pesq" type="search" placeholder="Procurar apresentação…" aria-label="Procurar apresentação"></div>' +
      '<div class="ap-grelha" id="grupos"></div>';
    $('#voltar').onclick = function () { disc = null; lista(); scrollTo(0, 0); };
    $('#pesq').oninput = function () { pesquisa = this.value; grupos(); };
    grupos();
  }

  function grupos() {
    var q = pesquisa.trim().toLowerCase();
    var itens = daDisc(disc).filter(function (a) { return !q || (a.titulo + ' ' + a.num).toLowerCase().indexOf(q) >= 0; });
    $('#grupos').innerHTML = itens.map(function (a) {
      return '<button type="button" class="ap-card" data-id="' + a.id + '"><span class="ap-n">' + a.num + '</span><h3>' + texto(a.titulo) + '</h3>' +
        '<span class="ap-meta"><span>' + a.total + ' diapositivos</span><span class="ap-ver">Abrir →</span></span></button>';
    }).join('') || '<p class="ap-vazio">Nenhuma apresentação encontrada.</p>';
    $('#grupos').querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { abrir(b.dataset.id, 0); }; });
  }

  function abrir(id, n) {
    ap = LISTA.find(function (a) { return a.id === id; });
    if (!ap) return lista();
    inicio = Date.now();
    main.className = CLASSE[prefixo(ap)];
    main.innerHTML = '<div class="cabeca so-orador"><button class="btn voltar" id="sair">← Apresentações</button>' +
      '<div class="tit"><small>' + texto(ap.disc) + ' · Apresentação ' + ap.num + '</small><h1>' + texto(ap.titulo) + '</h1></div></div>' +
      '<div class="visor"><div><div class="palco"><img alt=""></div><div class="progresso"><i id="prog"></i></div>' +
      '<div class="barra so-orador"><button class="btn" id="ant">← Anterior</button><button class="btn p" id="seg">Seguinte →</button>' +
      '<strong id="num"></strong><span id="tempo">0:00</span><span class="sep"></span>' +
      '<button class="btn" id="cheio">Ecrã inteiro</button><button class="btn" id="janela">Ecrã do público</button>' +
      '<button class="btn" id="paginas">Ver em páginas</button></div></div>' +
      '<aside class="lateral so-orador"><div class="painel"><h2>O que representa</h2><p class="guiao" id="guiao"></p><p class="onde" id="onde" hidden></p></div>' +
      '<div class="painel detalhe"><h2>A seguir</h2><img class="seguinte" id="prox" alt="Diapositivo seguinte"><p class="fim" id="fim" hidden>Último diapositivo.</p></div></aside></div>' +
      '<div class="vista" id="vista" hidden></div>';
    $('.palco').onclick = function () { ir(i + 1); };
    if (!publico) {
      $('#ant').onclick = function () { ir(i - 1); };
      $('#seg').onclick = function () { ir(i + 1); };
      $('#cheio').onclick = function () { $('.palco').requestFullscreen(); };
      $('#janela').onclick = function () { window.open('apresentacoes.html?publico=1&ap=' + ap.id + '&n=' + i, 'publico'); };
      $('#paginas').onclick = function () { paginas(!main.classList.contains('modo-paginas')); };
      $('#sair').onclick = function () { disc = prefixo(ap); lista(); };
    }
    ir(n);
  }

  // Vista em páginas: todos os diapositivos de cima para baixo, como num PDF (carregam à medida que se desce).
  function paginas(ligar) {
    main.classList.toggle('modo-paginas', ligar);
    $('#paginas').textContent = ligar ? 'Ver slides' : 'Ver em páginas';
    var v = $('#vista');
    v.hidden = !ligar;
    if (!ligar) return;
    if (!v.children.length) construirVista(v);
    v.children[i].scrollIntoView();
  }

  function construirVista(v) {
    var id = ap.id, total = ap.total;
    var vigia = new IntersectionObserver(function (itens) {
      itens.forEach(function (it) {
        if (!it.isIntersecting) return;
        vigia.unobserve(it.target);
        carregarPagina(id, it.target);
      });
    }, { rootMargin: '800px' });
    for (var n = 0; n < total; n++) {
      var f = document.createElement('figure');
      f.className = 'pagina';
      f.dataset.n = n;
      f.innerHTML = '<div class="pg-img"><span class="pg-num">' + (n + 1) + ' / ' + total + '</span></div><figcaption></figcaption>';
      f.querySelector('.pg-img').onclick = (function (k) { return function () { paginas(false); ir(k); }; })(n);
      v.appendChild(f);
      vigia.observe(f);
    }
  }

  function carregarPagina(id, f) {
    var n = Number(f.dataset.n);
    window.DADOS.modulo('ap-' + id + '-' + String(n + 1).padStart(2, '0')).then(function (d) {
      var img = new Image();
      img.alt = 'Diapositivo ' + (n + 1);
      img.src = 'data:image/webp;base64,' + d.img;
      f.querySelector('.pg-img').prepend(img);
      f.querySelector('figcaption').innerHTML = formatar(d.n) + '<span class="onde">' + botaoManual(d.n) + '</span>';
    }, function () { f.querySelector('figcaption').textContent = 'Não foi possível carregar este diapositivo.'; });
  }

  function ir(n, deFora) {
    if (!ap) return;
    i = Math.max(0, Math.min(ap.total - 1, n));
    var atual = i;
    if (!deFora) canal.postMessage({ id: ap.id, n: i });
    dados(i).then(function (d) {
      if (atual !== i || !ap) return;
      $('.palco img').src = 'data:image/webp;base64,' + d.img;
      $('.palco img').alt = 'Diapositivo ' + (i + 1);
      $('#guiao').innerHTML = formatar(d.n);
      $('#onde').innerHTML = botaoManual(d.n);
      $('#onde').hidden = false;
      $('#num').textContent = (i + 1) + ' / ' + ap.total;
      $('#prog').style.width = ((i + 1) / ap.total * 100) + '%';
    }, function () { $('#guiao').textContent = 'Não foi possível carregar este diapositivo. Confirma que a apresentação foi enviada para o Firebase.'; });
    if (i + 1 < ap.total) dados(i + 1).then(function (d) { if (atual === i && ap) $('#prox').src = 'data:image/webp;base64,' + d.img; }, function () {});
    else { $('#prox').removeAttribute('src'); }
    $('#fim').hidden = i + 1 < ap.total;
  }

  canal.onmessage = function (e) {
    if (ap && ap.id === e.data.id) ir(e.data.n, true);
  };
  document.addEventListener('keydown', function (e) {
    if (!ap || main.classList.contains('modo-paginas')) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); ir(i + 1); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); ir(i - 1); }
    if (e.key === 'f') $('.palco').requestFullscreen();
  });
  setInterval(function () {
    var t = ap && main.querySelector('#tempo');
    if (!t) return;
    var s = Math.floor((Date.now() - inicio) / 1000);
    t.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }, 1000);

  var q = new URLSearchParams(location.search);
  if (q.get('ap')) abrir(q.get('ap'), Number(q.get('n')) || 0); else lista();
})();
