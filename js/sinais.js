/* sinais.js — categorias sempre à vista; mostra só a categoria escolhida (guardada no #endereço). */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var e = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var n = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var img = function (f) { return '<img loading="lazy" alt="" src="img/' + encodeURIComponent(f) + '">'; };
  var imagens = function (s) { return img(s[3]) + (s[4] ? img(s[4]) : ''); };
  var TOTAL = SINAIS.reduce(function (t, g) { return t + g[1].length; }, 0);
  var vistos = [], aberto = 0; // sinais no ecrã (para o anterior/seguinte da ficha)

  // -1 = todos
  function categoria() {
    var m = /^#c(\d+)$/.exec(location.hash);
    if (location.hash === '#todos') return -1;
    return m && SINAIS[+m[1]] ? +m[1] : 0;
  }

  function desenha() {
    var q = n($('q').value.trim()), atual = q ? null : categoria();
    var acha = function (s) { return !q || n(s.slice(0, 3).join(' ')).indexOf(q) >= 0; };
    var botao = function (k, nome, num, icone) {
      return '<a href="#' + (k < 0 ? 'todos' : 'c' + k) + '"' + (atual === k ? ' aria-current="true"' : '') + (num ? '' : ' class="vazia"') + '><span class="ic">' + icone + '</span><span class="nm">' + e(nome) + '</span><small>' + num + '</small></a>';
    };
    var menu = '';
    SINAIS.forEach(function (g, k) { menu += botao(k, g[0], g[1].filter(acha).length, img(g[1][0][3])); });
    $('cats').innerHTML = menu + botao(-1, 'Todos os sinais', q ? SINAIS.reduce(function (t, g) { return t + g[1].filter(acha).length; }, 0) : TOTAL, '✱');

    vistos = [];
    var h = '';
    SINAIS.forEach(function (g, k) {
      if (!q && atual >= 0 && atual !== k) return;
      var l = g[1].filter(acha);
      if (!l.length) return;
      h += '<section><h2>' + e(g[0]) + ' <small>' + l.length + (l.length === 1 ? ' sinal' : ' sinais') + '</small></h2><ul>' + l.map(function (s) {
        vistos.push({ s: s, g: g[0] });
        return '<li><button type="button" data-i="' + (vistos.length - 1) + '"><span class="im">' + imagens(s) + '</span><span class="tx"><b>' + e(s[1]) + '</b><small>' + e(s[0]) + '</small><span>' + e(s[2]) + '</span></span></button></li>';
      }).join('') + '</ul></section>';
    });
    if (!q && atual >= 0) {
      var salto = function (k, t) { return SINAIS[k] ? '<a class="btn" href="#c' + k + '">' + t + ': ' + e(SINAIS[k][0]) + '</a>' : '<span></span>'; };
      h += '<div class="saltos">' + salto(atual - 1, 'Anterior') + salto(atual + 1, 'Seguinte') + '</div>';
    }
    $('lista').innerHTML = h || '<p>Nenhum sinal encontrado. Experimenta outro nome ou código.</p>';
  }

  function ficha(i) {
    aberto = (i + vistos.length) % vistos.length;
    var v = vistos[aberto], s = v.s;
    $('fim').innerHTML = imagens(s);
    $('fnome').textContent = s[1];
    $('fcod').textContent = v.g + ', ' + s[0];
    $('fdesc').textContent = s[2];
    $('fpos').textContent = (aberto + 1) + ' de ' + vistos.length;
    if (!$('ficha').open) $('ficha').showModal();
  }

  // Ao mudar de sítio, volta ao início da lista (as categorias continuam à vista)
  function topo() {
    var y = $('lista').getBoundingClientRect().top + scrollY - $('barra').offsetHeight - 70;
    if (scrollY > y) scrollTo(0, Math.max(0, y));
  }
  $('q').oninput = function () { desenha(); topo(); };
  addEventListener('hashchange', function () {
    $('q').value = ''; desenha(); topo();
    var a = $('cats').querySelector('[aria-current]');
    if (a) $('cats').scrollLeft = a.offsetLeft - $('cats').offsetLeft - 12;
  });
  $('cats').onclick = function (ev) { // clicar numa categoria durante uma pesquisa limpa-a
    var a = ev.target.closest('a');
    if (a && $('q').value) { $('q').value = ''; if (a.hash === location.hash) desenha(); }
  };
  $('lista').onclick = function (ev) { var b = ev.target.closest('[data-i]'); if (b) ficha(+b.dataset.i); };
  $('fant').onclick = function () { ficha(aberto - 1); };
  $('fseg').onclick = function () { ficha(aberto + 1); };
  $('ffechar').onclick = function () { $('ficha').close(); };
  $('ficha').onclick = function (ev) { if (ev.target === this) this.close(); };
  $('ficha').onkeydown = function (ev) {
    if (ev.key === 'ArrowLeft') ficha(aberto - 1);
    if (ev.key === 'ArrowRight') ficha(aberto + 1);
  };
  desenha();
})();
