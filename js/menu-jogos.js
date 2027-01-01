/* menu-jogos.js — lista pendente "Jogos" no cabeçalho (Início, Testes e Manual). */
(function () {
  var bt = document.querySelector('.mj-bt');
  var lista = document.getElementById('mj-lista');
  if (!bt || !lista) return;

  function abrir(v) {
    lista.hidden = !v;
    bt.setAttribute('aria-expanded', v ? 'true' : 'false');
  }
  bt.addEventListener('click', function (e) {
    e.stopPropagation();
    abrir(lista.hidden);
  });
  document.addEventListener('click', function (e) {
    if (!lista.hidden && !lista.contains(e.target) && e.target !== bt) abrir(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !lista.hidden) {
      abrir(false);
      bt.focus();
    }
  });
  lista.addEventListener('focusout', function (e) {
    if (e.relatedTarget && !lista.contains(e.relatedTarget) && e.relatedTarget !== bt) abrir(false);
  });
})();
