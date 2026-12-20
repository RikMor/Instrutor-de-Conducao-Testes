/* podcasts.js — lista e leitor dos podcasts. Os mp3 estão no Firestore, em pedaços (ver SO-NO-TEU-PC/enviar-audios.mjs);
   dados.js junta os pedaços e esta página toca o resultado. Cada podcast descarregado fica guardado neste dispositivo
   (Cache API), por isso só se descarrega uma vez. Guarda também onde ficaste (podcast, minuto, velocidade, repetição). */
(function () {
  var main = document.querySelector('#main');
  var CHAVE = 'podcasts-estado';
  var lista = [], atual = null, disc = '', repetirTodas = false;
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
  function marcarGuardado(id) { var m = main.querySelector('[data-id="' + id + '"] .pc-guardado'); if (m) m.hidden = false; }

  // ---------- Ecrã ----------
  function estado(msg, erro, fracao) {
    var e = $('#estado');
    e.className = 'pc-estado' + (erro ? ' erro' : '');
    e.textContent = msg;
    $('#barra').hidden = fracao == null;
    if (fracao != null) $('#barra i').style.width = Math.round(fracao * 100) + '%';
  }
  var visiveis = function () { return lista.filter(function (p) { return !disc || p.disc === disc; }); };

  function desenhar() {
    var discs = lista.map(function (p) { return p.disc; }).filter(function (d, i, a) { return a.indexOf(d) === i; });
    $('#filtros').innerHTML = discs.length < 2 ? '' : ['Todas'].concat(discs).map(function (d) {
      return '<button type="button" data-d="' + texto(d === 'Todas' ? '' : d) + '" aria-pressed="' + ((d === 'Todas' ? '' : d) === disc) + '">' + texto(d) + '</button>';
    }).join('');
    $('#filtros').querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { disc = b.dataset.d; desenhar(); }; });
    $('#lista').innerHTML = visiveis().map(function (p) {
      return '<li><button type="button" class="pc-item' + (atual === p ? ' atual' : '') + '" data-id="' + p.id + '"><span class="pc-n">' + (p.num || '★') + '</span>' +
        '<span class="pc-t"><b>' + texto(p.titulo) + '</b><small>' + texto(p.disc) + ' · ' + mb(p.bytes) + '</small></span><span class="pc-guardado" hidden>✓ neste dispositivo</span></button></li>';
    }).join('');
    $('#lista').querySelectorAll('[data-id]').forEach(function (b) {
      b.onclick = function () { ouvir(lista.find(function (p) { return p.id === b.dataset.id; })); };
    });
    lista.forEach(function (p) { daCache(p).then(function (blob) { if (blob) marcarGuardado(p.id); }); });
  }

  // ---------- Tocar ----------
  function ouvir(p, comecarEm) {
    if (atual === p && audio.src) { audio.paused ? audio.play() : audio.pause(); return; } // clicar outra vez no que está a tocar
    atual = p;
    audio.pause();
    audio.removeAttribute('src');
    main.querySelectorAll('.pc-item').forEach(function (b) { b.classList.toggle('atual', b.dataset.id === p.id); });
    $('#titulo').textContent = p.disc + ' · ' + p.titulo;
    estado('A preparar…', false, 0);
    var retomar = comecarEm != null ? comecarEm : (estadoGuardado().id === p.id ? estadoGuardado().t : 0);
    daCache(p).then(function (blob) {
      return blob || window.DADOS.audio(p, function (f) { if (atual === p) estado('A descarregar… ' + Math.round(f * 100) + '%', false, f); }).then(function (b) { paraCache(p, b); return b; });
    }).then(function (blob) {
      if (atual !== p) return; // entretanto escolheste outro
      if (audio.src) URL.revokeObjectURL(audio.src);
      audio.src = URL.createObjectURL(blob);
      audio.onloadedmetadata = function () { if (retomar > 1 && retomar < audio.duration) audio.currentTime = retomar; };
      estado('');
      audio.play().catch(function () {});
      if (navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({ title: p.titulo, artist: p.disc, album: 'Instrutor de Condução' });
    }, function (e) {
      console.error(e);
      if (atual === p) estado('Não foi possível carregar este podcast. Verifica a ligação e tenta outra vez.', true);
      atual = null;
    });
  }
  function vizinho(passo) {
    var v = visiveis(), i = v.indexOf(atual);
    var n = i + passo;
    if (n < 0 || n >= v.length) { if (!repetirTodas && passo > 0) return; n = (n + v.length) % v.length; }
    ouvir(v[n]);
  }

  function iniciarPagina(dados) {
    lista = dados.slice().sort(function (a, b) { return a.disc.localeCompare(b.disc) || a.num - b.num; });
    main.innerHTML = '<h1>Podcasts</h1><p class="pc-sub">As aulas em áudio. Escolhe um podcast e ouve; fica guardado neste dispositivo depois da primeira vez.</p>' +
      '<div class="pc-filtros" id="filtros"></div>' +
      '<div class="pc-player"><p class="pc-titulo" id="titulo">Escolhe um podcast da lista.</p><audio id="audio" controls preload="metadata"></audio>' +
      '<div class="pc-barra" id="barra" hidden><i></i></div><p class="pc-estado" id="estado" role="status"></p>' +
      '<div class="pc-botoes"><button class="btn" id="ant" type="button">⏮ Anterior</button><button class="btn" id="seg" type="button">Seguinte ⏭</button>' +
      '<button class="btn" id="faixa" type="button" aria-pressed="false">🔂 Repetir este</button><button class="btn" id="todas" type="button" aria-pressed="false">🔁 Repetir todos</button>' +
      '<label>Velocidade <select id="vel"><option>0.75</option><option selected>1</option><option>1.25</option><option>1.5</option><option>1.75</option><option>2</option></select></label></div></div>' +
      '<ol class="pc-lista" id="lista"></ol>';
    audio = $('#audio');
    var g = estadoGuardado();
    if (g.vel) { audio.playbackRate = g.vel; $('#vel').value = String(g.vel); }
    audio.loop = !!g.faixa; repetirTodas = !!g.todas;
    var botoes = function () { $('#faixa').setAttribute('aria-pressed', audio.loop); $('#todas').setAttribute('aria-pressed', repetirTodas); };
    botoes();
    $('#ant').onclick = function () { vizinho(-1); };
    $('#seg').onclick = function () { vizinho(1); };
    $('#faixa').onclick = function () { audio.loop = !audio.loop; botoes(); guardar(true); };
    $('#todas').onclick = function () { repetirTodas = !repetirTodas; botoes(); guardar(true); };
    $('#vel').onchange = function () { audio.playbackRate = parseFloat(this.value); guardar(true); };
    audio.onratechange = function () { $('#vel').value = String(audio.playbackRate); };
    audio.ontimeupdate = function () { guardar(false); };
    audio.onpause = function () { guardar(true); };
    audio.onended = function () { vizinho(1); }; // passa ao seguinte (no último, só volta ao primeiro se "repetir todos" estiver ligado)
    if (navigator.mediaSession) { // botões do ecrã bloqueado do telemóvel
      navigator.mediaSession.setActionHandler('previoustrack', function () { vizinho(-1); });
      navigator.mediaSession.setActionHandler('nexttrack', function () { vizinho(1); });
    }
    desenhar();
    // Se estavas a ouvir um podcast, mostra-o escolhido (não descarrega até carregares nele).
    var antes = lista.find(function (p) { return p.id === g.id; });
    if (antes) {
      atual = null;
      $('#titulo').textContent = antes.disc + ' · ' + antes.titulo;
      estado('Estavas aqui — carrega no podcast para continuar (' + mb(antes.bytes) + ').');
      main.querySelector('[data-id="' + antes.id + '"]').classList.add('atual');
    }
  }

  window.DADOS.podcasts().then(function (d) {
    if (!d.length) throw new Error('vazio');
    iniciarPagina(d);
  }).catch(function () {
    main.innerHTML = '<h1>Podcasts</h1><p class="pc-sub">Ainda não há podcasts. Envia-os com <code>enviar-audios.mjs</code> (pasta SO-NO-TEU-PC).</p>';
  });
})();
