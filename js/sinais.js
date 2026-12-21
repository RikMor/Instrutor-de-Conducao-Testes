(function(){
var $=function(i){return document.getElementById(i)};
function e(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
function n(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
function img(f){return '<img loading="lazy" alt="" src="img/'+encodeURIComponent(f)+'">'}
function desenha(){
 var q=n($('q').value.trim()),h='',c='';
 SINAIS.forEach(function(g,k){
  var l=g[1].filter(function(s){return !q||n(s.slice(0,3).join(' ')).indexOf(q)>=0});
  if(!l.length)return;
  c+='<button type="button" data-k="'+k+'">'+g[0]+' ('+l.length+')</button>';
  h+='<section id="c'+k+'"><h2>'+g[0]+'</h2><ul>'+l.map(function(s){
   return '<li><div class="im">'+img(s[3])+(s[4]?img(s[4]):'')+'</div><div><h3>'+e(s[1])+'</h3><small>'+e(s[0])+'</small><p>'+e(s[2])+'</p></div></li>'}).join('')+'</ul></section>';
 });
 $('cats').innerHTML=c;$('lista').innerHTML=h||'<p>Nenhum sinal encontrado.</p>';
}
$('q').oninput=desenha;
$('cats').onclick=function(ev){var k=ev.target.dataset.k;if(k)$('c'+k).scrollIntoView()};
desenha();
})();
