/* Cenários de rua: montar, desenhar trajetos e reproduzir */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var tela = $('tela'), c = tela.getContext('2d');
  var CHAVE = 'cenarios-rua', CORES = ['#1d6fe0', '#d93a2b', '#f2b400', '#1f9d55', '#8b46c9', '#eee'];
  var TAM = { carro: [46, 90], camiao: [56, 160], mota: [20, 50], peao: [28, 28], sinal: [56, 56], semaforo: [30, 74], passadeira: [160, 60], estacionamento: [200, 100], paragem: [70, 180] };
  var CHAO = /passadeira|estacionamento|paragem/;
  var e = { via: 'cruzamento', itens: [], ruas: [], nota: '' };
  var cam = { x: 450, y: 450, z: 1 }, seguir = null, hist = [], ultimo = null;
  var base = null, d = 0, fim = 0, houve = null, tocar = 0;
  var ruaSel = null, sel = null, modo = 'mover', acao = null, anim = null, embate = null, imagens = {};

  /* ---------- Estradas (tela de 900 x 900, circula-se pela direita) ---------- */
  function ret(x, y, l, a, cor) { c.fillStyle = cor; c.fillRect(x, y, l, a); }
  function linha(x1, y1, x2, y2, trac) {
    c.setLineDash(trac || []); c.strokeStyle = '#fff'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]);
  }
  function circulo(r, cor, trac) {
    c.beginPath(); c.arc(450, 450, r, 0, 7);
    if (trac) { c.setLineDash(trac); c.strokeStyle = cor; c.lineWidth = 5; c.stroke(); c.setLineDash([]); }
    else { c.fillStyle = cor; c.fill(); }
  }
  function tracar(p, larg, cor, trac) {
    c.lineCap = c.lineJoin = 'round'; c.lineWidth = larg; c.strokeStyle = cor; c.setLineDash(trac || []);
    c.beginPath(); p.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.stroke();
    c.setLineDash([]); c.lineCap = 'butt';
  }
  function disco(p, r, cor) { c.fillStyle = cor; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); }
  function cruza(a, b, p, q) { /* ponto onde dois troços se cruzam ou tocam */
    var x = b[0] - a[0], y = b[1] - a[1], u = q[0] - p[0], v = q[1] - p[1], den = x * v - y * u;
    if (Math.abs(den) < 1e-6) return null;
    var t = ((p[0] - a[0]) * v - (p[1] - a[1]) * u) / den, s = ((p[0] - a[0]) * y - (p[1] - a[1]) * x) / den;
    var mt = 30 / Math.hypot(x, y), ms = 30 / Math.hypot(u, v);
    return t >= -mt && t <= 1 + mt && s >= -ms && s <= 1 + ms ? [a[0] + x * t, a[1] + y * t] : null;
  }
  function largura(r) { var v = r.v || 2; return v === 1 ? 100 : v * 80; }
  function lado(p, d) { /* cópia do traço afastada d para o lado */
    return p.map(function (q, i) {
      var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], t = Math.hypot(x, y) || 1;
      return [q[0] - y * d / t, q[1] + x * d / t];
    });
  }
  function marcas(r) {
    var v = r.v || 2;
    for (var n = 1; n < v; n++) {
      var d = n * 80 - v * 40;
      if (d === 0 && v >= 4) { tracar(lado(r.p, -5), 4, '#fff'); tracar(lado(r.p, 5), 4, '#fff'); } /* separa os sentidos */
      else tracar(lado(r.p, d), 5, '#fff', [28, 22]);
    }
  }
  function ruasLivres() {
    var ruas = e.ruas.filter(function (r) { return r.p; });
    ruas.forEach(function (r) { tracar(r.p, largura(r) + 26, '#b9bec6'); });
    e.ruas.forEach(function (r) { if (r.rot) disco(r.rot, 193, '#b9bec6'); });
    ruas.forEach(function (r) { tracar(r.p, largura(r), '#4a4f57'); });
    ruas.forEach(marcas);
    ruas.forEach(function (r, i) { /* limpa os traços nos cruzamentos */
      ruas.slice(i + 1).forEach(function (o) {
        for (var k = 1; k < r.p.length; k++) for (var n = 1; n < o.p.length; n++) {
          var x = cruza(r.p[k - 1], r.p[k], o.p[n - 1], o.p[n]);
          if (x) disco(x, Math.max(largura(r), largura(o)) / 2 - 2, '#4a4f57');
        }
      });
    });
    e.ruas.forEach(function (r) {
      if (!r.rot) return;
      disco(r.rot, 180, '#4a4f57');
      c.strokeStyle = '#fff'; c.lineWidth = 5; c.setLineDash([20, 20]);
      c.beginPath(); c.arc(r.rot[0], r.rot[1], 118, 0, 7); c.stroke(); c.setLineDash([]);
      disco(r.rot, 62, '#ddd'); disco(r.rot, 52, '#5d8a4a');
    });
  }
  function encaixar(p) { /* junta às pontas das ruas e rotundas já feitas */
    var alvos = [];
    e.ruas.forEach(function (r) { if (r.rot) alvos.push(r.rot); else alvos.push(r.p[0], r.p[r.p.length - 1]); });
    return alvos.find(function (q) { return Math.hypot(q[0] - p[0], q[1] - p[1]) < 45; }) || p;
  }
  function perto(r, p) {
    if (r.rot) return Math.hypot(r.rot[0] - p[0], r.rot[1] - p[1]) < 180;
    var total = comprimento(r.p);
    for (var d = 0; d <= total; d += 20) { var q = emDistancia(r.p, d); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < largura(r) / 2) return true; }
    return false;
  }
  function estrada() {
    var v = e.via, asf = '#4a4f57', t = [28, 22];
    if (v === 'livre') { ruasLivres(); return; }
    var cima = v === 'entroncamento' ? 450 : -4000;
    [[16, '#b9bec6'], [0, asf]].forEach(function (p) {
      var m = p[0];
      ret(-4000, 340 - m, 8900, 220 + 2 * m, p[1]);
      if (v !== 'reta') ret(340 - m, cima, 220 + 2 * m, 4900 - cima, p[1]);
    });
    if (v === 'reta') { linha(-4000, 450, 4900, 450, t); return; }
    if (v === 'entroncamento') { linha(-4000, 450, 4900, 450, t); linha(450, 560, 450, 4900, t); return; }
    var d = v === 'rotunda' ? 260 : 115;
    linha(-4000, 450, 450 - d, 450, t); linha(450 + d, 450, 4900, 450, t);
    linha(450, -4000, 450, 450 - d, t); linha(450, 450 + d, 450, 4900, t);
    if (v === 'rotunda') { circulo(230, asf); circulo(160, '#fff', [20, 20]); circulo(95, '#ddd'); circulo(84, '#5d8a4a'); }
  }

  /* ---------- Elementos ---------- */
  function imagem(f) {
    if (!imagens[f]) { imagens[f] = new Image(); imagens[f].onload = desenhar; imagens[f].src = 'img/' + encodeURIComponent(f); }
    return imagens[f];
  }
  function caixa(x, y, l, a, r, cor) { c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, l, a, r); c.fill(); }
  function elemento(o) {
    var l = TAM[o.tipo][0], a = TAM[o.tipo][1];
    c.save(); c.translate(o.x, o.y); c.rotate(o.ang);
    if (o.tipo !== 'sinal' && !CHAO.test(o.tipo)) { c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 12; }
    if (o === sel) { c.strokeStyle = '#ffe14a'; c.lineWidth = 4; c.strokeRect(-l / 2 - 7, -a / 2 - 7, l + 14, a + 14); }
    if (o.tipo === 'passadeira') {
      var larg = o.larg || 220;
      for (var x = -larg / 2 + 8; x < larg / 2 - 10; x += 28) ret(x, -30, 16, 60, '#fff');
    } else if (o.tipo === 'estacionamento') {
      ret(-100, -50, 200, 100, '#4a4f57');
      for (var n = 0; n <= 4; n++) ret(-100 + n * 49, -50, 4, 100, '#fff');
      ret(-100, -50, 200, 4, '#fff');
      caixa(-18, -18, 36, 36, 6, '#0b57b7'); letra('P');
    } else if (o.tipo === 'paragem') {
      ret(-35, -90, 46, 180, '#4a4f57');
      c.strokeStyle = '#ffcc00'; c.lineWidth = 4; c.strokeRect(-31, -86, 38, 172);
      caixa(13, -55, 24, 110, 4, '#9fd0e8'); caixa(9, -82, 24, 24, 12, '#0b57b7');
      c.save(); c.translate(-12, 0); c.rotate(-Math.PI / 2);
      c.fillStyle = '#ffcc00'; c.font = 'bold 24px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BUS', 0, 0); c.restore();
    } else if (o.tipo === 'sinal') {
      var i = imagem(o.img), k = Math.min(l / i.width, a / i.height);
      if (i.width) c.drawImage(i, -i.width * k / 2, -i.height * k / 2, i.width * k, i.height * k);
    } else if (o.tipo === 'semaforo') {
      caixa(-l / 2, -a / 2, l, a, 8, '#111');
      ['#ff3b30', '#ffcc00', '#34c759'].forEach(function (cor, n) {
        c.fillStyle = o.luz === n ? cor : '#444'; c.beginPath(); c.arc(0, -23 + n * 23, 9, 0, 7); c.fill();
      });
    } else if (o.tipo === 'peao') {
      caixa(-14, -7, 28, 14, 7, o.cor); c.fillStyle = '#f1c7a0'; c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill();
    } else { /* veículos: a frente aponta para cima */
      caixa(-l / 2, -a / 2, l, a, o.tipo === 'mota' ? 10 : 12, o.cor);
      c.fillStyle = '#17222f';
      c.fillRect(-l / 2 + 5, -a / 2 + 18, l - 10, o.tipo === 'mota' ? 8 : 16);
      if (o.tipo === 'carro') c.fillRect(-l / 2 + 6, a / 2 - 22, l - 12, 10);
      c.fillStyle = '#fff6b0';
      c.fillRect(-l / 2 + 4, -a / 2 + 2, 7, 5); c.fillRect(l / 2 - 11, -a / 2 + 2, 7, 5);
    }
    c.restore();
    if (o.nome) {
      c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 6; c.strokeStyle = '#000'; c.strokeText(o.nome, o.x, o.y); c.fillStyle = '#fff'; c.fillText(o.nome, o.x, o.y);
    }
  }
  function letra(t) { c.fillStyle = '#fff'; c.font = 'bold 28px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 1); }
  function toca(o, p) { /* o ponto está em cima do elemento? */
    var x = p[0] - o.x, y = p[1] - o.y;
    if (!CHAO.test(o.tipo)) return Math.hypot(x, y) < Math.max(30, TAM[o.tipo][1] / 2);
    var cs = Math.cos(o.ang), sn = Math.sin(o.ang), l = o.larg || TAM[o.tipo][0];
    return Math.abs(x * cs + y * sn) < l / 2 && Math.abs(y * cs - x * sn) < TAM[o.tipo][1] / 2;
  }
  function chaoPrimeiro() {
    return e.itens.slice().sort(function (a, b) { return CHAO.test(b.tipo) - CHAO.test(a.tipo); });
  }
  function trajeto(o) {
    var p = o.rota; if (!p || p.length < 2) return;
    c.strokeStyle = c.fillStyle = o.cor; c.lineWidth = 7; c.setLineDash([16, 10]);
    c.beginPath(); p.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.stroke(); c.setLineDash([]);
    var f = p[p.length - 1], ant = p[Math.max(0, p.length - 6)];
    c.save(); c.translate(f[0], f[1]); c.rotate(Math.atan2(f[1] - ant[1], f[0] - ant[0]));
    c.beginPath(); c.moveTo(22, 0); c.lineTo(-6, -16); c.lineTo(-6, 16); c.fill(); c.restore();
  }
  function desenhar() {
    var W = tela.width, H = tela.height, alvo = seguir === null ? null : e.itens[seguir];
    c.setTransform(1, 0, 0, 1, 0, 0); ret(0, 0, W, H, '#5d8a4a');
    var k = Math.min(W, H) / 900 * (alvo ? 2 : cam.z);
    c.translate(W / 2, H / 2); c.scale(k, k);
    if (alvo) c.rotate(-alvo.ang);
    c.translate(-(alvo || cam).x, -(alvo || cam).y);
    estrada();
    var itens = chaoPrimeiro();
    itens.forEach(function (o) { if (CHAO.test(o.tipo)) elemento(o); });
    e.itens.forEach(trajeto);
    itens.forEach(function (o) { if (!CHAO.test(o.tipo)) elemento(o); });
    if (embate) { c.font = '90px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('💥', embate[0], embate[1]); }
    if (window.ver3d) window.ver3d({
      alvo: alvo, itens: e.itens, via: e.via, ruas: e.ruas, embate: !!embate, pintarChao: pintarChao,
      fixos: e.itens.filter(function (o) { return CHAO.test(o.tipo); })
    });
  }
  /* ---------- Ligação à vista de 1.ª pessoa (cenarios-3d.js) ---------- */
  function pintarChao(destino, ox, oy, lado) {
    var antes = c; c = destino.getContext('2d');
    var k = destino.width / lado;
    c.setTransform(k, 0, 0, k, -ox * k, -oy * k);
    ret(ox, oy, lado, lado, '#5d8a4a'); estrada();
    chaoPrimeiro().forEach(function (o) { if (CHAO.test(o.tipo)) { var x = sel; sel = null; elemento(o); sel = x; } });
    c = antes;
  }
  window.redesenhar = desenhar;
  window.escolherCondutor = function () {
    if (seguir === null) {
      var i = sel && sel.nome ? e.itens.indexOf(sel) : e.itens.findIndex(function (o) { return o.nome; });
      if (i < 0) return false;
      seguir = i; $('camara').value = i;
    }
    return true;
  };
  function guardar() {
    if (acao) return;
    var t = JSON.stringify(e);
    if (t !== ultimo) { if (ultimo) hist.push(ultimo); if (hist.length > 60) hist.shift(); ultimo = t; }
    try { localStorage.setItem(CHAVE, t); } catch (x) {}
  }
  function camaras() {
    var l = $('camara'); l.length = 1;
    e.itens.forEach(function (o, i) { if (o.nome) l.add(new Option('Seguir veículo ' + o.nome, i)); });
    l.value = seguir === null ? '' : seguir;
  }
  function anular() {
    parar(); if (!hist.length) return;
    ultimo = hist.pop(); e = JSON.parse(ultimo); sel = null; seguir = null;
    $('nota').value = e.nota; marcar(); camaras(); desenhar();
    try { localStorage.setItem(CHAVE, ultimo); } catch (x) {}
  }
  function mudou() { if (!e.itens[seguir]) seguir = null; camaras(); desenhar(); guardar(); painelVel(); }

  function juntar(tipo, extra) {
    parar();
    var veic = /carro|camiao|mota/.test(tipo), n = e.itens.filter(function (o) { return o.nome; }).length;
    sel = Object.assign({ tipo: tipo, x: 200 + (e.itens.length % 6) * 90, y: 200, ang: 0, cor: CORES[n % 6], luz: 0 }, extra);
    if (veic) sel.nome = String.fromCharCode(65 + n % 26);
    if (tipo === 'passadeira') sel.larg = e.via === 'livre' ? 160 : 220;
    if (CHAO.test(tipo)) { /* aparecem separados uns dos outros */
      var q = e.itens.filter(function (o) { return CHAO.test(o.tipo); }).length;
      sel.x = 150 + (q % 3) * 260; sel.y = 720;
    }
    e.itens.push(sel); mudou();
  }

  /* ---------- Rato e toque ---------- */
  function ponto(ev) {
    var r = tela.getBoundingClientRect(), k = tela.width / r.width;
    var p = c.getTransform().inverse().transformPoint(new DOMPoint((ev.clientX - r.left) * k, (ev.clientY - r.top) * k));
    return [p.x, p.y];
  }
  /* Puxa um ponto de um traço e arrasta suavemente os vizinhos */
  function deformar(p, i, dx, dy, presoNoInicio) {
    var dist = [0];
    for (var n = 1; n < p.length; n++) dist[n] = dist[n - 1] + Math.hypot(p[n][0] - p[n - 1][0], p[n][1] - p[n - 1][1]);
    return p.map(function (q, n) {
      var a = Math.abs(dist[n] - dist[i]), w = a < 160 ? (1 + Math.cos(Math.PI * a / 160)) / 2 : 0;
      if (presoNoInicio) w *= Math.min(1, dist[n] / 60);
      return [q[0] + dx * w, q[1] + dy * w];
    });
  }
  function maisPerto(p, q) {
    var m = { i: 0, d: Infinity };
    p.forEach(function (a, i) { var h = Math.hypot(a[0] - q[0], a[1] - q[1]); if (h < m.d) m = { i: i, d: h }; });
    return m;
  }
  function apanharTrajeto(q) {
    for (var n = e.itens.length - 1; n >= 0; n--) {
      var o = e.itens[n];
      if (!o.rota || o.rota.length < 2) continue;
      var m = maisPerto(o.rota, q);
      if (m.d < 28 && comprimento(o.rota.slice(0, m.i + 1)) > 60) return { o: o, i: m.i };
    }
  }
  function apanharRua(q) {
    for (var n = e.ruas.length - 1; n >= 0; n--) if (perto(e.ruas[n], q)) return e.ruas[n];
  }
  /* Puxa para o centro da rotunda as pontas de rua que estejam perto */
  function pontas(centro, raio) {
    var l = [];
    e.ruas.forEach(function (r) {
      if (!r.p) return;
      [0, r.p.length - 1].forEach(function (i) {
        if (Math.hypot(r.p[i][0] - centro[0], r.p[i][1] - centro[1]) <= raio) l.push({ rua: r, i: i, orig: r.p.slice() });
      });
    });
    return l;
  }
  function puxar(l, destino) {
    l.forEach(function (a) {
      var dx = destino[0] - a.orig[a.i][0], dy = destino[1] - a.orig[a.i][1];
      if (a.orig.length > 2) a.rua.p = deformar(a.rua.p, a.i, destino[0] - a.rua.p[a.i][0], destino[1] - a.rua.p[a.i][1]);
      else a.rua.p[a.i] = [a.orig[a.i][0] + dx, a.orig[a.i][1] + dy];
    });
  }
  function ligarRotundas() {
    e.ruas.forEach(function (r) { if (r.rot) puxar(pontas(r.rot, 260), r.rot); });
  }
  /* passadeira, paragem e estacionamento encaixam na rua mais próxima */
  function alinhar(o) {
    if (!CHAO.test(o.tipo)) return;
    var ruas = e.via === 'livre' ? e.ruas.filter(function (r) { return r.p; }) : [{ p: [[-4000, 450], [4900, 450]], meia: 110 }];
    if (e.via === 'cruzamento' || e.via === 'rotunda') ruas.push({ p: [[450, -4000], [450, 4900]], meia: 110 });
    if (e.via === 'entroncamento') ruas.push({ p: [[450, 450], [450, 4900]], meia: 110 });
    var melhor = null;
    ruas.forEach(function (r) {
      var l = suavizar(r.p), m = maisPerto(l, [o.x, o.y]);
      if (m.d < (melhor ? melhor.d : 220)) melhor = { d: m.d, l: l, i: m.i, meia: r.meia || largura(r) / 2 };
    });
    if (!melhor) return;
    var l = melhor.l, i = melhor.i, a = l[Math.max(0, i - 2)], b = l[Math.min(l.length - 1, i + 2)];
    var ang = Math.atan2(b[0] - a[0], a[1] - b[1]), q = l[i];
    if (o.tipo === 'passadeira') { o.x = q[0]; o.y = q[1]; o.ang = ang; o.larg = melhor.meia * 2; return; }
    if ((o.x - q[0]) * Math.cos(ang) + (o.y - q[1]) * Math.sin(ang) < 0) ang += Math.PI; /* fica do lado onde a largou */
    var afasta = melhor.meia + (o.tipo === 'paragem' ? -11 : 50);
    o.x = q[0] + Math.cos(ang) * afasta; o.y = q[1] + Math.sin(ang) * afasta;
    o.ang = o.tipo === 'paragem' ? ang : ang + Math.PI / 2;
  }
  function painelVel() {
    var v = !!(sel && sel.nome || sel && sel.tipo === 'peao');
    $('veiculo').hidden = !v;
    if (!v) return;
    $('vkm').value = velocidade(sel);
    $('vtxt').textContent = (sel.nome ? 'Veículo ' + sel.nome : 'Peão') + ': ' + velocidade(sel) + ' km/h';
  }
  function velocidade(o) { return o.vel || (o.tipo === 'peao' ? 5 : 30); }

  tela.onpointerdown = function (ev) {
    ev.preventDefault();
    var p = ponto(ev);
    if (ev.button === 1) { tela.setPointerCapture(ev.pointerId); acao = { pan: [ev.clientX, ev.clientY] }; return; }
    if (ev.button) return;
    if (modo === 'rota') {
      var t = apanharTrajeto(p);
      if (t) {
        parar(); sel = t.o; tela.setPointerCapture(ev.pointerId);
        acao = t.i > sel.rota.length - 4 ? { mais: true } : { dobra: sel.rota, i: t.i, de: p };
        desenhar(); painelVel(); return;
      }
    }
    if (e.via === 'livre' && modo !== 'mover' && modo !== 'rota') {
      parar(); sel = null;
      if (modo === 'rotunda') { e.ruas.push({ rot: p }); ligarRotundas(); }
      else if (modo === 'tirar') {
        for (var i = e.ruas.length - 1; i >= 0; i--) if (perto(e.ruas[i], p)) { e.ruas.splice(i, 1); break; }
      } else {
        var ini = encaixar(p), rua = { p: [ini, ini], v: +$('vias').value };
        e.ruas.push(rua); acao = { rua: rua, livre: modo === 'curva' };
        tela.setPointerCapture(ev.pointerId);
      }
      mudou(); return;
    }
    sel = chaoPrimeiro().reverse().find(function (o) { return toca(o, p); }) || null;
    tela.setPointerCapture(ev.pointerId);
    var rua = !sel && e.via === 'livre' && modo === 'mover' && apanharRua(p);
    if (rua) {
      parar(); ruaSel = rua;
      if (rua.p) $('vias').value = rua.v || 2;
      if (rua.rot) acao = { mover: rua, orig: [rua.rot], de: p, ligadas: pontas(rua.rot, 5) };
      else {
        var m = maisPerto(rua.p, p), ult = rua.p.length - 1;
        var ponta = [0, ult].find(function (i) { return Math.hypot(rua.p[i][0] - p[0], rua.p[i][1] - p[1]) < 60; });
        acao = { mover: rua, orig: rua.p.slice(), de: p, ponta: ponta, i: m.i };
      }
    }
    else if (!sel) acao = { pan: [ev.clientX, ev.clientY] };
    else {
      var escolhido = sel; parar(); sel = escolhido;
      acao = { dx: sel.x - p[0], dy: sel.y - p[1] };
      if (modo === 'rota') sel.rota = [[sel.x, sel.y]];
    }
    desenhar(); painelVel();
  };
  tela.onpointermove = function (ev) {
    if (!acao) return;
    if (!ev.buttons) return largar(); /* o botão já foi solto */
    if (acao.pan) {
      var k = Math.min(tela.clientWidth, tela.clientHeight) / 900 * cam.z;
      if (seguir !== null) { cam.x = e.itens[seguir].x; cam.y = e.itens[seguir].y; seguir = null; $('camara').value = ''; }
      cam.x -= (ev.clientX - acao.pan[0]) / k; cam.y -= (ev.clientY - acao.pan[1]) / k;
      acao.pan = [ev.clientX, ev.clientY]; desenhar(); return;
    }
    var p = ponto(ev);
    if (acao.mais) { sel.rota.push(p); desenhar(); return; }
    if (acao.dobra) { sel.rota = deformar(acao.dobra, acao.i, p[0] - acao.de[0], p[1] - acao.de[1], true); desenhar(); return; }
    if (acao.mover) {
      var r0 = acao.mover, o = acao.orig, dx = p[0] - acao.de[0], dy = p[1] - acao.de[1];
      var mexe = function (q) { return [q[0] + dx, q[1] + dy]; };
      if (r0.rot) { r0.rot = mexe(o[0]); puxar(acao.ligadas, r0.rot); }
      else if (acao.ponta === undefined) r0.p = o.map(mexe);
      else if (o.length === 2) r0.p = o.map(function (q, i) { return i === acao.ponta ? mexe(q) : q; });
      else r0.p = deformar(o, acao.ponta, dx, dy);
      desenhar(); return;
    }
    if (acao.rua) {
      var r = acao.rua.p;
      if (acao.livre) r.push(p);
      else { /* rua reta: endireita na horizontal ou vertical */
        if (Math.abs(p[0] - r[0][0]) < 30) p[0] = r[0][0];
        if (Math.abs(p[1] - r[0][1]) < 30) p[1] = r[0][1];
        r[1] = p;
      }
    }
    else if (modo === 'rota') sel.rota.push(p);
    else {
      var x = p[0] + acao.dx, y = p[1] + acao.dy, mx = x - sel.x, my = y - sel.y;
      if (sel.rota) sel.rota = sel.rota.map(function (q) { return [q[0] + mx, q[1] + my]; });
      sel.x = x; sel.y = y;
    }
    desenhar();
  };
  tela.onpointerup = tela.onpointercancel = tela.onlostpointercapture = largar;
  window.addEventListener('blur', largar);
  function largar() {
    if (!acao) return;
    if (acao.rua || acao.mover) ligarRotundas();
    if (acao.dx !== undefined && sel) alinhar(sel);
    if (acao.rua) {
      var r = acao.rua;
      if (acao.livre) r.p = suavizar(r.p);
      if (comprimento(r.p) < 30) e.ruas.splice(e.ruas.indexOf(r), 1);
    } else if (acao.mais || (modo === 'rota' && sel && !acao.pan)) sel.rota = suavizar(sel.rota);
    acao = null; mudou();
  }

  /* ---------- Reproduzir ---------- */
  function ui() {
    $('play').textContent = tocar ? '⏸' : '▶';
    $('tempo').value = fim ? d / fim * 1000 : 0;
  }
  function pausar() { cancelAnimationFrame(tocar); tocar = 0; ui(); }
  function parar() {
    pausar(); if (!base) return;
    base.forEach(function (b) { b.o.x = b.x; b.o.y = b.y; b.o.ang = b.ang; });
    base = embate = null; d = fim = 0; ui(); desenhar();
  }
  function aplicar(x) {
    base.forEach(function (b) {
      var o = b.o; o.x = b.x; o.y = b.y; o.ang = b.ang;
      if (!x || !o.rota || o.rota.length < 2) return;
      var total = comprimento(o.rota); if (total < 8) return;
      var v = Math.min(total, x * velocidade(o) / 32), q = emDistancia(o.rota, v);
      var m = Math.min(Math.max(v, 30), Math.max(total - 30, 0));
      var tr = emDistancia(o.rota, Math.max(0, m - 30)), fr = emDistancia(o.rota, Math.min(total, m + 30));
      o.x = q[0]; o.y = q[1]; o.ang = Math.atan2(fr[0] - tr[0], tr[1] - fr[1]);
    });
  }
  function bate() {
    var s = e.itens.filter(function (o) { return !/sinal|semaforo/.test(o.tipo) && !CHAO.test(o.tipo); }), r = null;
    s.forEach(function (a, i) { s.slice(i + 1).forEach(function (b) { if (a.rota || b.rota) r = r || choque(a, b); }); });
    return r;
  }
  function preparar() { /* calcula a duração e o momento do embate */
    if (base) return;
    base = e.itens.map(function (o) { return { o: o, x: o.x, y: o.y, ang: o.ang }; });
    fim = Math.max.apply(null, [0].concat(e.itens.map(function (o) { return o.rota ? comprimento(o.rota) * 32 / velocidade(o) : 0; })));
    houve = null;
    for (var x = 0; x <= fim; x += 4) { aplicar(x); houve = bate(); if (houve) { fim = x; break; } }
    aplicar(0);
  }
  function ir(x) {
    preparar(); d = Math.max(0, Math.min(fim, x)); aplicar(d);
    embate = fim && d >= fim ? houve : null; ui(); desenhar();
  }
  function emDistancia(p, d) {
    for (var i = 1; i < p.length; i++) {
      var x = p[i][0] - p[i - 1][0], y = p[i][1] - p[i - 1][1], t = Math.hypot(x, y);
      if (t && d <= t) return [p[i - 1][0] + x * d / t, p[i - 1][1] + y * d / t];
      d -= t;
    }
    return p[p.length - 1];
  }
  /* Pontos igualmente espaçados e sem tremuras da mão */
  function suavizar(p) {
    var r = [p[0]];
    p.forEach(function (q) {
      var u = r[r.length - 1], x = q[0] - u[0], y = q[1] - u[1], n = Math.floor(Math.hypot(x, y) / 8);
      for (var i = 1; i <= n; i++) r.push([u[0] + x * i / n, u[1] + y * i / n]);
    });
    for (var v = 0; v < 8; v++) r = r.map(function (q, i) {
      return i && i < r.length - 1 ? [(r[i - 1][0] + 2 * q[0] + r[i + 1][0]) / 4, (r[i - 1][1] + 2 * q[1] + r[i + 1][1]) / 4] : q;
    });
    return r;
  }
  function comprimento(p) {
    return p.reduce(function (t, q, i) { return i ? t + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0; }, 0);
  }
  function corpo(o) { /* três círculos ao longo do veículo ou peão */
    var l = TAM[o.tipo][0], m = (TAM[o.tipo][1] - l) / 2;
    return [-m, 0, m].map(function (d) { return [o.x + Math.sin(o.ang) * d, o.y - Math.cos(o.ang) * d, l / 2]; });
  }
  function choque(a, b) {
    var cb = corpo(b), r = null;
    corpo(a).forEach(function (p) {
      cb.forEach(function (q) { if (Math.hypot(p[0] - q[0], p[1] - q[1]) < (p[2] + q[2]) * 0.85) r = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
    });
    return r;
  }
  function reproduzir() {
    if (tocar) return pausar();
    preparar(); sel = null; if (!fim) return;
    if (d >= fim) d = 0;
    var antes = performance.now();
    tocar = requestAnimationFrame(function passo(t) {
      ir(d + Math.max(0, t - antes) * 0.18 * $('vel').value); antes = t;
      if (d < fim) tocar = requestAnimationFrame(passo); else pausar();
    });
    ui();
  }

  /* ---------- Botões ---------- */
  function todos(s, f) { document.querySelectorAll(s).forEach(f); }
  function marcar() {
    $('construir').hidden = e.via !== 'livre';
    if (e.via !== 'livre' && modo !== 'rota') modo = 'mover';
    todos('[data-via]', function (b) { b.setAttribute('aria-pressed', b.dataset.via === e.via); });
    todos('[data-modo]', function (b) { b.setAttribute('aria-pressed', b.dataset.modo === modo); });
  }
  todos('[data-via]', function (b) { b.onclick = function () { parar(); e.via = b.dataset.via; if (e.via === 'livre') modo = 'rua'; marcar(); mudou(); }; });
  todos('[data-modo]', function (b) { b.onclick = function () { modo = b.dataset.modo; marcar(); }; });
  todos('[data-juntar]', function (b) { b.onclick = function () { juntar(b.dataset.juntar); }; });
  function rodar(g) { parar(); if (sel) { sel.ang += g * Math.PI / 180; mudou(); } }
  function apagar() { parar(); e.itens = e.itens.filter(function (o) { return o !== sel; }); sel = null; mudou(); }
  $('esq').onclick = function () { rodar(-15); };
  $('dir').onclick = function () { rodar(15); };
  $('luz').onclick = function () { if (sel && sel.tipo === 'semaforo') { sel.luz = (sel.luz + 1) % 3; mudou(); } };
  $('apagar').onclick = apagar;
  $('limpar').onclick = function () { parar(); e.itens = []; e.ruas = []; e.nota = $('nota').value = ''; sel = null; mudou(); };
  $('play').onclick = reproduzir;
  $('repor').onclick = parar;
  $('recuar').onclick = function () { pausar(); ir(d - 30); };
  $('avancar').onclick = function () { pausar(); ir(d + 30); };
  $('tempo').oninput = function () { var v = this.value; pausar(); preparar(); ir(v / 1000 * fim); };
  $('anular').onclick = anular;
  $('vias').onchange = function () { if (ruaSel && e.ruas.indexOf(ruaSel) >= 0 && ruaSel.p && modo === 'mover') { ruaSel.v = +this.value; mudou(); } };
  $('vkm').oninput = function () { if (!sel) return; parar(); sel.vel = +this.value; painelVel(); };
  $('vkm').onchange = mudou;
  $('semrota').onclick = function () { if (sel) { parar(); delete sel.rota; mudou(); } };
  $('camara').onchange = function () { seguir = this.value === '' ? null : +this.value; desenhar(); };
  function zoom(f) { cam.z = Math.max(0.3, Math.min(3, cam.z * f)); desenhar(); }
  $('mais').onclick = function () { zoom(1.2); };
  $('menos').onclick = function () { zoom(1 / 1.2); };
  $('centrar').onclick = function () { cam = { x: 450, y: 450, z: 1 }; seguir = null; camaras(); desenhar(); };
  tela.addEventListener('wheel', function (ev) { ev.preventDefault(); zoom(ev.deltaY < 0 ? 1.1 : 1 / 1.1); }, { passive: false });
  new ResizeObserver(function () {
    var k = window.devicePixelRatio || 1;
    tela.width = tela.clientWidth * k; tela.height = tela.clientHeight * k; desenhar();
  }).observe(tela);
  $('ecra').onclick = function () { document.fullscreenElement ? document.exitFullscreen() : palco.requestFullscreen(); };
  /* em ecrã inteiro, os botões escondem-se quando o rato está parado */
  var palco = document.querySelector('.palco'), espera;
  function mostrarBotoes() {
    palco.classList.remove('limpo'); clearTimeout(espera);
    if (document.fullscreenElement) espera = setTimeout(function () { palco.classList.add('limpo'); }, 2500);
  }
  ['pointermove', 'pointerdown'].forEach(function (n) { palco.addEventListener(n, mostrarBotoes); });
  document.addEventListener('keydown', mostrarBotoes);
  document.addEventListener('fullscreenchange', mostrarBotoes);
  $('esconder').onclick = function () { $('nota').hidden = !$('nota').hidden; };
  $('nota').oninput = function () { e.nota = this.value; guardar(); };
  document.addEventListener('keydown', function (ev) {
    if (/TEXTAREA|SELECT/.test(ev.target.tagName)) return;
    if (ev.key === 'r' || ev.key === 'R') rodar(ev.shiftKey ? -15 : 15);
    if (ev.key === 'Delete') apagar();
    if (ev.ctrlKey && ev.key === 'z') anular();
    if (ev.key === ' ' && ev.target.tagName !== 'BUTTON') { ev.preventDefault(); reproduzir(); }
  });

  /* Sinais à esquerda, com pesquisa por nome ou código (ignora acentos) */
  function simples(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  var botoes = [];
  window.SINAIS.forEach(function (cat) {
    var titulo = document.createElement('h3'), grupo = { titulo: titulo, lista: [] };
    titulo.textContent = cat[0]; $('sinais').appendChild(titulo); botoes.push(grupo);
    cat[1].forEach(function (s) {
      var b = document.createElement('button'), i = new Image();
      b.type = 'button'; b.title = s[0] + ' ' + s[1];
      b.dataset.texto = simples(b.title);
      i.loading = 'lazy'; i.alt = b.title; i.src = 'img/' + encodeURIComponent(s[3]);
      b.appendChild(i); b.onclick = function () { juntar('sinal', { img: s[3] }); };
      $('sinais').appendChild(b); grupo.lista.push(b);
    });
  });
  $('procurar').oninput = function () {
    var q = simples(this.value.trim());
    botoes.forEach(function (g) {
      var n = 0;
      g.lista.forEach(function (b) { b.hidden = b.dataset.texto.indexOf(q) < 0; if (!b.hidden) n++; });
      g.titulo.hidden = !n;
    });
  };

  try { e = JSON.parse(localStorage.getItem(CHAVE)) || e; } catch (x) {}
  e.ruas = e.ruas || [];
  $('nota').value = e.nota; marcar(); mudou();
})();
