/* Vista de condutor (1.ª pessoa). Usa o mesmo cenário da vista aérea; 20 unidades = 1 metro */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var palco = document.querySelector('.palco'), tela = $('tela3d'), ativa = false;
  var abertura = 85, render, cena, camara, grupo, chao, piso, chave = '', modelos = new WeakMap();

  function mat(cor) { return new THREE.MeshLambertMaterial({ color: cor }); }
  function por(g, geo, cor, x, y, z) {
    var m = new THREE.Mesh(geo, mat(cor)); m.position.set(x, y, z); g.add(m); return m;
  }
  function cubo(g, l, h, c, cor, y, z) { return por(g, new THREE.BoxGeometry(l, h, c), cor, 0, y, z || 0); }
  function poste(g, h) { por(g, new THREE.CylinderGeometry(2, 2, h), '#777', 0, h / 2, 0); }

  function modelo(o) {
    var g = new THREE.Group();
    if (o.tipo === 'carro') {
      cubo(g, 46, 16, 90, o.cor, 14); cubo(g, 40, 14, 44, '#243447', 29, 8);
    } else if (o.tipo === 'camiao') {
      cubo(g, 56, 56, 108, o.cor, 40, 26); cubo(g, 54, 40, 40, o.cor, 30, -60); cubo(g, 46, 14, 2, '#243447', 42, -81);
    } else if (o.tipo === 'mota') {
      cubo(g, 12, 16, 50, o.cor, 12); g.piloto = cubo(g, 18, 26, 14, '#222', 34, 4);
    } else if (o.tipo === 'peao') {
      por(g, new THREE.CylinderGeometry(7, 7, 24), o.cor, 0, 12, 0); por(g, new THREE.SphereGeometry(7), '#f1c7a0', 0, 31, 0);
    } else if (o.tipo === 'semaforo') {
      poste(g, 50); cubo(g, 16, 42, 12, '#111', 68);
      ['#ff3b30', '#ffcc00', '#34c759'].forEach(function (cor, n) {
        var luz = new THREE.Mesh(new THREE.SphereGeometry(5), new THREE.MeshBasicMaterial({ color: o.luz === n ? cor : '#444' }));
        luz.position.set(0, 81 - n * 13, 6); g.add(luz);
      });
    } else if (o.tipo === 'sinal') {
      poste(g, 40);
      var placa = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide });
      if (location.protocol !== 'file:') placa.map = new THREE.TextureLoader().load('img/' + encodeURIComponent(o.img));
      var p = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), placa); p.position.y = 56; g.add(p);
    } else if (o.tipo === 'paragem') {
      cubo(g, 4, 46, 100, '#9fd0e8', 23).position.x = 28; cubo(g, 30, 3, 110, '#0b57b7', 48).position.x = 18;
    }
    return g;
  }

  function iniciar() {
    render = new THREE.WebGLRenderer({ canvas: tela, antialias: true });
    cena = new THREE.Scene(); cena.background = new THREE.Color('#a9d4f5');
    cena.fog = new THREE.Fog('#a9d4f5', 700, 1800);
    camara = new THREE.PerspectiveCamera(abertura, 1, 2, 3000);
    cena.add(new THREE.HemisphereLight('#ffffff', '#667755', 1));
    var relva = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshBasicMaterial({ color: '#5d8a4a' }));
    relva.rotation.x = -Math.PI / 2; relva.position.set(450, -1, 450); cena.add(relva);
    chao = new THREE.CanvasTexture(document.createElement('canvas'));
    chao.image.width = chao.image.height = Math.min(4096, render.capabilities.maxTextureSize);
    chao.anisotropy = render.capabilities.getMaxAnisotropy();
    piso = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: chao }));
    piso.rotation.x = -Math.PI / 2; cena.add(piso);
    grupo = new THREE.Group(); cena.add(grupo);
  }

  /* desenha o chão num quadrado que abrange todas as ruas, elementos e trajetos */
  function assentar(v) {
    var p = [];
    v.ruas.forEach(function (r) { if (r.rot) p.push(r.rot); else p = p.concat(r.p); });
    v.itens.forEach(function (o) { p.push([o.x, o.y]); p = p.concat(o.rota || []); });
    if (v.via !== 'livre' || !p.length) p.push([-1500, -1500], [2400, 2400]);
    var x = p.map(function (q) { return q[0]; }), y = p.map(function (q) { return q[1]; });
    var x0 = Math.min.apply(null, x), x1 = Math.max.apply(null, x), y0 = Math.min.apply(null, y), y1 = Math.max.apply(null, y);
    var lado = Math.max(x1 - x0, y1 - y0) + 600, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    v.pintarChao(chao.image, cx - lado / 2, cy - lado / 2, lado);
    piso.scale.set(lado, lado, 1); piso.position.set(cx, 0, cy);
  }

  function sair() { ativa = false; palco.classList.remove('fp', 'embate'); tela.hidden = true; $('fp').setAttribute('aria-pressed', false); }

  /* chamada sempre que a vista aérea é redesenhada */
  window.ver3d = function (v) {
    if (!ativa) return;
    if (!v.alvo) return sair();
    var nova = JSON.stringify([v.via, v.ruas, v.fixos, v.itens.map(function (o) { return o.rota; })]);
    if (nova !== chave) { chave = nova; assentar(v); chao.needsUpdate = true; }
    while (grupo.children.length) grupo.remove(grupo.children[0]);
    v.itens.forEach(function (o) {
      var id = [o.tipo, o.cor, o.img, o.luz].join(), m = modelos.get(o);
      if (!m || m.id3 !== id) { m = modelo(o); m.id3 = id; modelos.set(o, m); }
      m.position.set(o.x, 0, o.y); m.rotation.y = -o.ang;
      if (m.piloto) m.piloto.visible = o !== v.alvo;
      grupo.add(m);
    });
    var a = v.alvo, fx = Math.sin(a.ang), fz = -Math.cos(a.ang);
    var alto = a.tipo === 'camiao' ? 60 : 40, frente = a.tipo === 'camiao' ? 82 : 28, lado = a.tipo === 'mota' ? 0 : 9;
    var x = a.x + fx * frente - Math.cos(a.ang) * lado, z = a.y + fz * frente - Math.sin(a.ang) * lado; /* volante à esquerda */
    camara.position.set(x, alto, z); camara.lookAt(x + fx * 200, alto - 14, z + fz * 200);
    var l = tela.clientWidth, h = tela.clientHeight;
    render.setPixelRatio(window.devicePixelRatio || 1); render.setSize(l, h, false);
    camara.aspect = l / h; camara.fov = abertura; camara.updateProjectionMatrix();
    palco.classList.toggle('embate', v.embate);
    render.render(cena, camara);
  };

  $('fp').onclick = function () {
    if (ativa) { sair(); return window.redesenhar(); }
    if (!window.THREE) return;
    if (!window.escolherCondutor()) { $('fp').textContent = 'Junte primeiro um veículo'; return; }
    try { if (!render) iniciar(); } catch (x) { $('fp').textContent = 'Este aparelho não suporta 3D'; return; }
    ativa = true; tela.hidden = false; palco.classList.add('fp'); $('fp').setAttribute('aria-pressed', true);
    $('fp').textContent = '👁️ 1.ª pessoa';
    window.redesenhar();
  };
  /* + e − (ou a roda do rato) abrem e fecham o campo de visão */
  function abrir(g) { if (!ativa) return; abertura = Math.max(50, Math.min(110, abertura + g)); window.redesenhar(); }
  $('mais').addEventListener('click', function () { abrir(-8); });
  $('menos').addEventListener('click', function () { abrir(8); });
  tela.addEventListener('wheel', function (ev) { ev.preventDefault(); abrir(ev.deltaY < 0 ? -5 : 5); }, { passive: false });
  new ResizeObserver(function () { if (ativa) window.redesenhar(); }).observe(tela);
})();
