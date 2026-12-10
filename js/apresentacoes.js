/* apresentacoes.js — Os diapositivos e o guião vêm do Firestore (conteudo/m-ap-<id>-NN).
   "Abrir ecrã do público" abre uma segunda janela só com o diapositivo, sincronizada com esta. */
(function () {
  var LISTA = [{ id: 'mecanica', titulo: 'Técnica Automóvel (Mecânica)', total: 20 }];
  var main = document.querySelector('#main');
  var publico = /[?&]publico=1/.test(location.search);
  var canal = new BroadcastChannel('apresentacao');
  var ap = null, i = 0, inicio = 0;
  if (publico) document.body.classList.add('publico');

  var dados = function (n) { return window.DADOS.modulo('ap-' + ap.id + '-' + String(n + 1).padStart(2, '0')); };
  var $ = function (s) { return main.querySelector(s); };

  function lista() {
    ap = null;
    main.innerHTML = '<h1>Apresentações</h1>' + LISTA.map(function (a) {
      return '<div class="acoes"><button class="btn p" data-id="' + a.id + '">' + a.titulo + '</button><span>' + a.total + ' diapositivos</span></div>';
    }).join('');
    main.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { abrir(b.dataset.id, 0); }; });
  }

  function abrir(id, n) {
    ap = LISTA.find(function (a) { return a.id === id; });
    if (!ap) return lista();
    inicio = Date.now();
    main.innerHTML = '<div class="palco"><img alt=""></div><div class="so-orador">' +
      '<div class="acoes"><button class="btn" id="ant">Anterior</button><button class="btn p" id="seg">Seguinte</button>' +
      '<strong id="num"></strong><span id="tempo">0:00</span>' +
      '<button class="btn" id="cheio">Ecrã inteiro</button><button class="btn" id="janela">Abrir ecrã do público</button>' +
      '<button class="btn" id="sair">Sair</button></div>' +
      '<h2>O que dizer</h2><p class="guiao" id="guiao"></p><h2>A seguir</h2><img class="seguinte" id="prox" alt="Diapositivo seguinte"></div>';
    $('.palco').onclick = function () { ir(i + 1); };
    if (!publico) {
      $('#ant').onclick = function () { ir(i - 1); };
      $('#seg').onclick = function () { ir(i + 1); };
      $('#cheio').onclick = function () { $('.palco').requestFullscreen(); };
      $('#janela').onclick = function () { window.open('apresentacoes.html?publico=1&ap=' + ap.id + '&n=' + i, 'publico'); };
      $('#sair').onclick = lista;
    }
    ir(n);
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
      $('#guiao').textContent = d.n;
      $('#num').textContent = (i + 1) + ' / ' + ap.total;
    }, function () { $('#guiao').textContent = 'Não foi possível carregar este diapositivo. Confirma que a apresentação foi enviada para o Firebase.'; });
    if (i + 1 < ap.total) dados(i + 1).then(function (d) { if (atual === i && ap) $('#prox').src = 'data:image/webp;base64,' + d.img; }, function () {});
    else $('#prox').removeAttribute('src');
  }

  canal.onmessage = function (e) {
    if (ap && ap.id === e.data.id) ir(e.data.n, true);
  };
  document.addEventListener('keydown', function (e) {
    if (!ap) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); ir(i + 1); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); ir(i - 1); }
    if (e.key === 'f') $('.palco').requestFullscreen();
  });
  setInterval(function () {
    var t = ap && $('#tempo');
    if (!t) return;
    var s = Math.floor((Date.now() - inicio) / 1000);
    t.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }, 1000);

  var q = new URLSearchParams(location.search);
  if (q.get('ap')) abrir(q.get('ap'), Number(q.get('n')) || 0); else lista();
})();
