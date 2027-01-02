/* podcasts.js — lista e leitor dos podcasts. Os mp3 estão no Firestore, em pedaços (ver SO-NO-TEU-PC/enviar-audios.mjs);
   dados.js junta os pedaços e esta página toca o resultado. Cada podcast descarregado fica guardado neste dispositivo
   (Cache API), por isso só se descarrega uma vez. Guarda também onde ficaste (podcast, minuto, velocidade, repetição). */
(function () {
  var main = document.querySelector('#main');
  var CHAVE = 'podcasts-estado';
  var lista = [], atual = null, disc = '', repetirTodas = false, fila = [], aCarregar = null;
  var audio = null, ultimoGuardar = 0;

  var $ = function (s) { return main.querySelector(s); };
  var texto = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var mb = function (b) { return (b / 1048576).toFixed(1).replace('.', ',') + ' MB'; };

  // ---------- Onde ficaste (localStorage) ----------
  var estadoGuardado = function () { try { return JSON.parse(localStorage.getItem(CHAVE) || 'null') || {}; } catch (e) { return {}; } };
  function guardar(forcar) {
    if (!audio || !atual || (!forcar && Date.now() - ultimoGuardar < 4000)) return;
    ultimoGuardar = Date.now();
    try { localStorage.setItem(CHAVE, JSON.stringify({ id: atual.id, t: audio.currentTime || 0, vel: audio.playbackRate, faixa: audio.loop, todas: repetirTodas })); } catch (e) {}
  }

  // ---------- Guardar cada mp3 neste dispositivo ----------
  var chaveCache = function (p) { return '/podcast/' + p.id + '/' + p.v; };
  var abrirCache = function () { return window.caches ? caches.open('podcasts') : Promise.reject(new Error('sem cache')); };
  function daCache(p) {
    return abrirCache().then(function (c) { return c.match(chaveCache(p)); }).then(function (r) { return r ? r.blob() : null; }, function () { return null; });
  }
  function paraCache(p, blob) {
    abrirCache().then(function (c) {
      return c.keys().then(function (ks) { // apaga versões antigas do mesmo podcast
        return Promise.all(ks.filter(function (k) { return k.url.indexOf('/podcast/' + p.id + '/') >= 0; }).map(function (k) { return c.delete(k); }));
      }).then(function () { return c.put(chaveCache(p), new Response(blob)); });
    }).then(function () { marcarGuardado(p.id); }, function () {});
  }
  function marcarGuardado(id) { var m = main.querySelector('.pc-item[data-id="' + id + '"] .pc-guardado'); if (m) m.hidden = false; }

  // ---------- Ouvir mais tarde (lista guardada neste dispositivo) ----------
  var TARDE = '*tarde', CHAVE_TARDE = 'podcasts-mais-tarde', tarde = [];
  try { tarde = JSON.parse(localStorage.getItem(CHAVE_TARDE) || '[]'); } catch (e) {}
  if (!Array.isArray(tarde)) tarde = [];
  var marcado = function (p) { return tarde.indexOf(p.id) >= 0; };
  function alternarTarde(p) {
    if (marcado(p)) tarde.splice(tarde.indexOf(p.id), 1); else tarde.push(p.id);
    try { localStorage.setItem(CHAVE_TARDE, JSON.stringify(tarde)); } catch (e) {}
    desenhar(); relacionados(); botaoTarde();
  }
  function botaoTarde() {
    var b = $('#guardarAtual'), sim = !!atual && marcado(atual);
    var rot = sim ? 'Retirar de Ouvir mais tarde' : 'Ouvir mais tarde';
    b.hidden = !atual;
    b.setAttribute('aria-pressed', sim); b.setAttribute('aria-label', rot); b.title = rot;
  }

  // ---------- Ecrã ----------
  var svg = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; };
  var IC = {
    play: 'M8 5v14l11-7z', pausa: 'M6 5h4v14H6zM14 5h4v14h-4z', ant: 'M6 5h2v14H6zM20 5v14L9 12z', seg: 'M16 5h2v14h-2zM4 5l11 7-11 7z',
    marca: 'M6 3h12v18l-6-4-6 4z',
    todas: 'M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z', som: 'M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z'
  };
  var discs = function () { return lista.map(function (p) { return p.disc; }).filter(function (d, i, a) { return a.indexOf(d) === i; }); };
  var cor = function (d) { return [42, 265, 165, 350, 205, 20, 120][discs().indexOf(d) % 7]; };
  var capa = function (p, cls) { return '<span class="pc-capa ' + (cls || '') + '" style="--h:' + cor(p.disc) + '">' + (p.num || '★') + '</span>'; };
  // Os nomes vêm dos ficheiros ("aula-2-Disciplina-Tema"): mostra só o tema.
  function nome(p) {
    var t = String(p.titulo).replace(/^aula[-_ ]*\d+[-_ ]*/i, '').split(p.disc.replace(/ /g, '-') + '-').join('').trim();
    if (/^conte[uú]do[-_ ]geral$/i.test(t)) return 'Conteúdo geral';
    return /\s/.test(t) ? t : t.replace(/[-_]+/g, ' ');
  }
  var porId = function (id) { return lista.find(function (p) { return p.id === id; }); };
  var visiveis = function () { return lista.filter(function (p) { return disc === TARDE ? marcado(p) : !disc || p.disc === disc; }); };
  function ligarFaixas(onde) {
    onde.querySelectorAll('[data-id]').forEach(function (b) {
      b.onclick = function () { var p = porId(b.dataset.id); fila = disc === TARDE && marcado(p) ? visiveis() : disc ? lista.filter(function (x) { return x.disc === p.disc; }) : lista; ouvir(p); };
    });
  }
  function estado(msg, erro, fracao) {
    var e = $('#estado');
    e.className = 'pc-estado' + (erro ? ' erro' : '');
    e.textContent = msg || (atual ? atual.disc : '');
    $('#barra').hidden = fracao == null;
    if (fracao != null) $('#barra i').style.width = Math.round(fracao * 100) + '%';
  }

  function desenhar() {
    $('#discs').innerHTML = '<button type="button" data-d="' + TARDE + '" aria-pressed="' + (disc === TARDE) + '"><span class="pc-capa" style="--h:140">' + svg(IC.marca) + '</span><span><b>Ouvir mais tarde</b><small>' + lista.filter(marcado).length + ' para rever</small></span></button>' + [''].concat(discs()).map(function (d) {
      var n = lista.filter(function (p) { return !d || p.disc === d; }).length;
      return '<button type="button" data-d="' + texto(d) + '" aria-pressed="' + (d === disc) + '"><span class="pc-capa" style="--h:' + (d ? cor(d) : 42) + '">' + (d ? texto(d.charAt(0)) : '★') + '</span>' +
        '<span><b>' + texto(d || 'Todas as aulas') + '</b><small>' + n + (n === 1 ? ' áudio' : ' áudios') + '</small></span></button>';
    }).join('');
    $('#discs').querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { disc = b.dataset.d; desenhar(); }; });
    var v = visiveis(), eTarde = disc === TARDE;
    $('#cabeca').style.setProperty('--h', eTarde ? 140 : disc ? cor(disc) : 42);
    $('#nomeDisc').textContent = eTarde ? 'Ouvir mais tarde' : disc || 'Todas as aulas';
    $('#total').textContent = v.length + (v.length === 1 ? ' áudio' : ' áudios') + ', ' + mb(v.reduce(function (s, p) { return s + p.bytes; }, 0));
    $('#lista').innerHTML = v.map(function (p) {
      return '<li><button type="button" class="pc-item" data-id="' + p.id + '">' + capa(p) + '<span class="pc-t"><b>' + texto(nome(p)) + '</b><small>' + texto(p.disc) + '</small></span>' +
        '<span class="pc-guardado" title="Guardado neste dispositivo" hidden>✓</span><span class="pc-mb">' + mb(p.bytes) + '</span></button>' +
        '<button type="button" class="pc-bt pc-marcar" data-m="' + p.id + '" aria-pressed="' + marcado(p) + '" aria-label="Ouvir mais tarde" title="' + (marcado(p) ? 'Retirar de Ouvir mais tarde' : 'Ouvir mais tarde') + '">' + svg(IC.marca) + '</button></li>';
    }).join('') || '<li class="pc-vazio">Ainda não guardaste nenhum áudio. Carrega no marcador de um áudio para o rever aqui.</li>';
    $('#lista').querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { alternarTarde(porId(b.dataset.m)); }; });
    ligarFaixas($('#lista'));
    marcarAtual();
    v.forEach(function (p) { daCache(p).then(function (blob) { if (blob) marcarGuardado(p.id); }); });
  }

  function marcarAtual() {
    main.querySelectorAll('.pc-item').forEach(function (b) { b.classList.toggle('atual', !!atual && b.dataset.id === atual.id); });
  }

  // ---------- Painel da direita: o que está ligado a este áudio ----------
  function relacionados() {
    var r = $('#rel');
    if (!atual) { r.innerHTML = '<h2>Relacionado</h2><p class="pc-vazio">Escolhe um áudio para veres a apresentação da aula e os áudios seguintes.</p>'; return; }
    var info = window.AP_INFO || {};
    var aps = Object.keys(info).filter(function (id) { return atual.num && info[id][0] === atual.disc && Number(info[id][1]) === Number(atual.num); });
    var da = lista.filter(function (p) { return p.disc === atual.disc; }), i = da.indexOf(atual);
    var prox = da.slice(i + 1).concat(da.slice(0, i)).slice(0, 3);
    r.innerHTML = capa(atual, 'grande') + '<h2>' + texto(nome(atual)) + '</h2><p class="pc-vazio">' + texto(atual.disc) + (atual.num ? ', aula ' + atual.num : '') + '</p>' +
      '<h3>Para estudar</h3>' +
      aps.map(function (id) { return '<a class="pc-lig" href="apresentacoes.html?ap=' + encodeURIComponent(id) + '"><b>Apresentação da aula</b><small>' + texto(info[id][2]) + '</small></a>'; }).join('') +
      '<a class="pc-lig" href="testes.html#/solo"><b>Testes</b><small>Pratica o que ouviste</small></a><a class="pc-lig" href="manual.html"><b>Manual</b><small>Lê a matéria</small></a>' +
      (prox.length ? '<h3>A seguir nesta disciplina</h3>' + prox.map(function (p) {
        return '<button type="button" class="pc-mini" data-id="' + p.id + '">' + capa(p) + '<span>' + texto(nome(p)) + '</span></button>';
      }).join('') : '');
    ligarFaixas(r);
  }

  // ---------- Tocar ----------
  function ouvir(p, comecarEm) {
    if (atual === p && audio.src) { audio.paused ? audio.play() : audio.pause(); return; } // clicar outra vez no que está a tocar
    if (aCarregar === p) return;
    escolher(p);
    aCarregar = p;
    audio.pause();
    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.removeAttribute('src');
    audio.load();
    estado('A preparar…', false, 0);
    var retomar = comecarEm != null ? comecarEm : (estadoGuardado().id === p.id ? estadoGuardado().t : 0);
    var vel = parseFloat($('#vel').value);
    daCache(p).then(function (blob) {
      return blob || window.DADOS.audio(p, function (f) { if (atual === p) estado('A descarregar… ' + Math.round(f * 100) + '%', false, f); }).then(function (b) { paraCache(p, b); return b; });
    }).then(function (blob) {
      if (atual !== p) return; // entretanto escolheste outro
      aCarregar = null;
      audio.src = URL.createObjectURL(blob);
      audio.defaultPlaybackRate = audio.playbackRate = vel;
      audio.onloadedmetadata = function () { if (retomar > 1 && retomar < audio.duration) audio.currentTime = retomar; };
      estado('');
      audio.play().catch(function () {});
      if (navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({ title: nome(p), artist: p.disc, album: 'Instrutor de Condução' });
    }, function (e) {
      console.error(e);
      if (aCarregar === p) aCarregar = null;
      if (atual === p) estado('Não foi possível carregar. Verifica a ligação e tenta outra vez.', true);
    });
  }
  function escolher(p) {
    atual = p;
    $('#titulo').textContent = nome(p);
    $('#mini').innerHTML = capa(p);
    marcarAtual(); relacionados(); botaoTarde();
  }
  function vizinho(passo) {
    var v = fila.length ? fila : visiveis(), n = v.indexOf(atual) + passo;
    if (n < 0 || n >= v.length) { if (!repetirTodas && passo > 0) return; n = (n + v.length) % v.length; }
    ouvir(v[n]);
  }
  var tempo = function (s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function progresso() {
    var d = audio.duration || 0, f = d ? audio.currentTime / d * 100 : 0, b = $('#pos');
    b.value = f * 10; b.style.setProperty('--f', f + '%');
    $('#tempo').textContent = tempo(audio.currentTime) + ' / ' + tempo(d);
  }

  function iniciarPagina(dados) {
    // Os módulos do segundo projeto vêm no fim, pela ordem das aulas.
    lista = dados.slice().sort(function (a, b) { return (a.sec || 0) - (b.sec || 0) || (a.sec ? 0 : a.disc.localeCompare(b.disc)) || a.num - b.num; });
    var bt = function (id, ic, rot, extra) { return '<button type="button" class="pc-bt" id="' + id + '" aria-label="' + rot + '" title="' + rot + '" ' + (extra || '') + '>' + ic + '</button>'; };
    main.innerHTML = '<nav class="pc-lado" aria-label="Disciplinas"><h1>Podcasts</h1><div id="discs"></div></nav>' +
      '<section class="pc-centro"><header class="pc-cabeca" id="cabeca"><h2 id="nomeDisc"></h2><p id="total"></p>' + bt('tocarTudo', svg(IC.play), 'Ouvir desde o início') + '</header><ol class="pc-lista" id="lista"></ol></section>' +
      '<aside class="pc-rel" id="rel"></aside>' +
      '<div class="pc-leitor"><input type="range" id="pos" min="0" max="1000" value="0" aria-label="Posição no áudio"><div class="pc-barra" id="barra" hidden><i></i></div>' +
      '<div class="pc-comandos">' + bt('ant', svg(IC.ant), 'Anterior') + bt('tocar', svg(IC.play), 'Tocar') + bt('seg', svg(IC.seg), 'Seguinte') + '<span id="tempo">0:00 / 0:00</span></div>' +
      '<div class="pc-agora"><span id="mini"></span><div><p id="titulo">Escolhe um áudio</p><p class="pc-estado" id="estado" role="status"></p></div>' + bt('guardarAtual', svg(IC.marca), 'Ouvir mais tarde', 'hidden') + '</div>' +
      '<div class="pc-extra">' + svg(IC.som) + '<input type="range" id="vol" min="0" max="1" step="0.05" value="1" aria-label="Volume">' +
      bt('faixa', svg(IC.todas) + '<i>1</i>', 'Repetir este') + bt('todas', svg(IC.todas), 'Repetir todos') +
      '<select id="vel" aria-label="Velocidade"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="1.75">1.75×</option><option value="2">2×</option></select></div></div>' +
      '<audio id="audio" preload="metadata"></audio>';
    audio = $('#audio');
    var g = estadoGuardado();
    if (g.vel) { audio.defaultPlaybackRate = audio.playbackRate = g.vel; $('#vel').value = String(g.vel); }
    audio.loop = !!g.faixa; repetirTodas = !!g.todas;
    var botoes = function () { $('#faixa').setAttribute('aria-pressed', audio.loop); $('#todas').setAttribute('aria-pressed', repetirTodas); };
    var icone = function () { var t = audio.paused; $('#tocar').innerHTML = svg(t ? IC.play : IC.pausa); $('#tocar').setAttribute('aria-label', t ? 'Tocar' : 'Pausa'); };
    botoes();
    $('#tocar').onclick = function () { if (!atual) fila = visiveis(); var p = atual || fila[0]; if (p) ouvir(p); };
    $('#tocarTudo').onclick = function () { if (!visiveis().length) return; fila = visiveis(); if (atual === fila[0] && audio.src) { audio.currentTime = 0; audio.play(); } else ouvir(fila[0], 0); };
    $('#guardarAtual').onclick = function () { alternarTarde(atual); };
    $('#ant').onclick = function () { if (atual) vizinho(-1); };
    $('#seg').onclick = function () { if (atual) vizinho(1); };
    $('#faixa').onclick = function () { audio.loop = !audio.loop; botoes(); guardar(true); };
    $('#todas').onclick = function () { repetirTodas = !repetirTodas; botoes(); guardar(true); };
    $('#vel').onchange = function () { audio.defaultPlaybackRate = audio.playbackRate = parseFloat(this.value); guardar(true); };
    $('#vol').oninput = function () { audio.volume = parseFloat(this.value); };
    $('#pos').oninput = function () { if (audio.duration) { audio.currentTime = this.value / 1000 * audio.duration; progresso(); } };
    audio.ontimeupdate = function () { progresso(); guardar(false); };
    audio.ondurationchange = audio.onemptied = progresso;
    audio.onplay = icone;
    audio.onpause = function () { icone(); guardar(true); };
    audio.onended = function () { vizinho(1); };
    if (navigator.mediaSession) { // botões do ecrã bloqueado do telemóvel
      navigator.mediaSession.setActionHandler('previoustrack', function () { vizinho(-1); });
      navigator.mediaSession.setActionHandler('nexttrack', function () { vizinho(1); });
    }
    desenhar(); relacionados();
    var antes = porId(g.id); // mostra onde ficaste, sem descarregar até carregares em tocar
    if (antes) { fila = lista; escolher(antes); estado('Estavas aqui, carrega em tocar para continuar'); }
  }

  window.DADOS.podcasts().then(function (d) {
    if (!d.length) throw new Error('vazio');
    iniciarPagina(d);
  }).catch(function () {
    main.innerHTML = '<h1>Podcasts</h1><p class="pc-sub">Ainda não há podcasts. Envia-os com <code>enviar-audios.mjs</code> (pasta SO-NO-TEU-PC).</p>';
  });
})();
