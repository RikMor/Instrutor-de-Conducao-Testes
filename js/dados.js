/* ==========================================================================
   dados.js  —  acesso e carregamento do conteúdo protegido (Firebase)
   --------------------------------------------------------------------------
   As perguntas e o texto do manual já não estão no repositório: estão no Firestore, em
   documentos comprimidos (gzip) na coleção "conteudo":
       conteudo/quiz           { TESTS, QS }        perguntas e lista de testes
       conteudo/manual-index   MANUAL_INDEX         módulos, secções e títulos do manual
       conteudo/m-<módulo>     [{ id, h }, ...]     texto das notas de cada módulo
   conteudo/fc-<id>        [[pergunta, resposta, dificuldade], ...]   flashcards de uma apresentação (ex.: fc-psi-05)
   conteudo/audios-index   { lista }            os podcasts (título, disciplina, tamanho, nº de pedaços)
   conteudo/audio-<id>-NNN { b }                pedaços (~900 KB) de cada mp3, sem compressão

   Quem pode ler: só quem tem um documento em "acessos/<o seu uid>" cujo código ainda existe em
   "convites/<código>". Cada pessoa tem o seu código (criado à mão no Firestore, com o nome dela),
   por isso apagar convites/<código> corta o acesso a quem o usou. Ninguém consegue ler a
   coleção "convites". Quem já entrou neste browser não precisa de escrever o código outra vez.
   As regras estão em SO-NO-TEU-PC/regras-firestore.txt.

   Cada página chama iniciar({ quiz, manualIndex, scripts }): pede o acesso, carrega os
   dados que a página precisa (window.TESTS, window.QS, window.MANUAL_INDEX) e só depois
   carrega os scripts da página, pela ordem indicada.
   ========================================================================== */

import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
import { firebaseAudiosConfig } from './firebase-audios.js';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ---------- Ecrã por cima da página (a carregar / pedir código / erro) ----------
let veu = null;
function ecra(html) {
  if (!veu) {
    estiloEcra();
    veu = document.createElement('div');
    veu.className = 'dd-veu';
    document.body.appendChild(veu);
  }
  veu.innerHTML = '<div class="dd-caixa">' + html + '</div>';
}
function tirarEcra() {
  if (veu) veu.remove();
  veu = null;
}
// Estilo do ecrã por cima da página (claro ou escuro, conforme o sistema).
function estiloEcra() {
  if (document.getElementById('dd-estilo')) return;
  const st = document.createElement('style');
  st.id = 'dd-estilo';
  st.textContent = `
    .dd-veu{--f:#f3f5f8;--c:#fff;--t:#132033;--m:#4d5a6e;--l:#d6dce6;--a:#0b57b7;--af:#fff;--e:#c0321f;
      position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:1rem;
      background:var(--f);color:var(--t);font:17px/1.55 'Atkinson Hyperlegible',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
    @media (prefers-color-scheme:dark){.dd-veu{--f:#0d141f;--c:#152031;--t:#e8edf5;--m:#a6b3c7;--l:#2a3a54;--a:#6aa8ff;--af:#07172e;--e:#ff8a7a}}
    .dd-caixa{width:100%;max-width:25rem;padding:1.6rem 1.5rem;border:1px solid var(--l);border-radius:16px;background:var(--c);text-align:center;
      box-shadow:0 10px 28px -14px rgba(0,0,0,.35)}
    .dd-caixa p{margin:0}
    .dd-titulo{margin:0 0 .4rem;font:800 1.5rem/1.2 Archivo,system-ui,sans-serif}
    .dd-sub{color:var(--m)}
    .dd-campo{width:100%;box-sizing:border-box;min-height:46px;padding:.6rem .8rem;margin:1rem 0 .4rem;border:1.5px solid var(--l);border-radius:10px;
      background:var(--f);color:var(--t);font:inherit;text-align:center;letter-spacing:.05em}
    .dd-campo:focus-visible{outline:3px solid var(--a);outline-offset:1px}
    .dd-ver{background:none;border:0;color:var(--a);font:inherit;font-size:.93rem;cursor:pointer;text-decoration:underline;padding:.3rem}
    .dd-aviso{min-height:1.5em;margin:0 0 .6rem;color:var(--e);font-weight:700}
    .dd-botao{min-height:46px;padding:.6rem 1.6rem;border:0;border-radius:10px;background:var(--a);color:var(--af);font:inherit;font-weight:700;cursor:pointer}
    .dd-botao:disabled{opacity:.5;cursor:not-allowed}
    .dd-botao:focus-visible{outline:3px solid var(--a);outline-offset:2px}
  `;
  document.head.appendChild(st);
}

// ---------- Autenticação anónima (a mesma conta que o multijogador usa) ----------
async function entrar() {
  await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
  return auth.currentUser.uid;
}

async function jaTemAcesso(uid) {
  try {
    return (await getDoc(doc(db, 'acessos', uid))).exists();
  } catch (e) {
    return false;
  }
}

// Mostra o ecrã do código e espera até estar certo.
function pedirCodigo(uid, aviso) {
  return new Promise((resolve) => {
    ecra(
      '<h2 class="dd-titulo">Instrutor de Condução</h2>' +
        '<p class="dd-sub">Este site é de acesso reservado. Escreve o teu código de acesso.</p>' +
        '<input id="dd-codigo" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false" class="dd-campo" aria-label="Código de acesso" />' +
        '<button id="dd-ver" type="button" class="dd-ver">Mostrar código</button>' +
        '<p id="dd-aviso" class="dd-aviso" role="alert">' + (aviso || '') + '</p>' +
        '<button id="dd-ok" class="dd-botao">Entrar</button>',
    );
    const campo = veu.querySelector('#dd-codigo'),
      msg = veu.querySelector('#dd-aviso'),
      botao = veu.querySelector('#dd-ok');
    campo.focus();
    // O código aparece escondido (pontos); o botão mostra-o se precisares de confirmar o que escreveste.
    const ver = veu.querySelector('#dd-ver');
    ver.onclick = () => {
      const esconder = campo.type === 'text';
      campo.type = esconder ? 'password' : 'text';
      ver.textContent = esconder ? 'Mostrar código' : 'Esconder código';
    };
    const enviar = async () => {
      const codigo = campo.value.trim();
      if (!codigo) return;
      botao.disabled = true;
      msg.textContent = '';
      try {
        // As regras só deixam gravar se existir convites/<código>.
        await setDoc(doc(db, 'acessos', uid), { codigo, criado: serverTimestamp() });
        resolve();
      } catch (e) {
        botao.disabled = false;
        msg.textContent =
          e && e.code === 'permission-denied' ? 'Código inválido ou retirado.' : 'Não foi possível verificar o código. Verifica a ligação.';
        campo.select();
      }
    };
    botao.onclick = enviar;
    campo.onkeydown = (ev) => {
      if (ev.key === 'Enter') enviar();
    };
  });
}

async function garantirAcesso() {
  const uid = await entrar();
  if (await jaTemAcesso(uid)) return uid;
  await pedirCodigo(uid);
  return uid;
}

// ---------- Ler e descomprimir um documento de "conteudo" ----------
const CACHE = new Map();

// ---------- Sem cópia local: o conteúdo protegido fica só em memória enquanto a página está aberta ----------
const PARAMS = new URLSearchParams(location.search);
// Apaga a cópia que versões anteriores deixaram no browser.
try { indexedDB.deleteDatabase('conteudo-local'); } catch (e) {}

async function doServidor(nome) {
  const s = await getDoc(doc(db, 'conteudo', nome));
  if (!s.exists()) throw new Error('Falta o conteúdo "' + nome + '" no Firestore.');
  const dados = await gunzipJSON(s.data().gz);
  return dados;
}
async function gunzipJSON(bytes) {
  const fluxo = new Blob([bytes.toUint8Array()]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(fluxo).text());
}
function lerConteudo(nome) {
  if (!CACHE.has(nome)) {
    const p = doServidor(nome);
    p.catch(() => CACHE.delete(nome));
    CACHE.set(nome, p);
  }
  return CACHE.get(nome);
}

// ---------- Segundo projeto (só áudios) ----------
// A pessoa não escreve nada: entra como anónimo e leva o código que já usou no projeto principal.
let appAudios = null;
async function ligarAudios() {
  appAudios = appAudios || initializeApp(firebaseAudiosConfig, 'audios');
  const auth2 = getAuth(appAudios);
  await auth2.authStateReady();
  if (!auth2.currentUser) await signInAnonymously(auth2);
  return { db2: getFirestore(appAudios), uid2: auth2.currentUser.uid };
}

async function indiceAudios() {
  const { db2, uid2 } = await ligarAudios();
  const ler = () => getDoc(doc(db2, 'audios', '_indice'));
  let s;
  try {
    s = await ler();
  } catch (e) {
    if (e.code !== 'permission-denied') throw e;
    const meu = await getDoc(doc(db, 'acessos', auth.currentUser.uid));
    await setDoc(doc(db2, 'acessos', uid2), { codigo: meu.data().codigo, criado: serverTimestamp() });
    s = await ler();
  }
  return s.exists() ? s.data().lista : [];
}

// Junta os podcasts do projeto principal com os do projeto dos áudios.
async function listaPodcasts() {
  const principais = lerConteudo('audios-index').then(
    (d) => d.lista,
    (e) => {
      if (e.code === 'permission-denied') throw e; // sem acesso: não mostra nada
      console.warn(e);
      return [];
    },
  );
  const antigos = await principais;
  const novos = await indiceAudios().catch((e) => {
    console.warn('Áudios do segundo projeto:', e);
    return [];
  });
  return antigos.concat(novos.map((p) => ({ ...p, sec: 1 })));
}

// ---------- Podcasts: cada mp3 está em pedaços (o Firestore não aceita documentos com mais de 1 MB) ----------
// Descarrega os pedaços (6 de cada vez), junta-os num ficheiro e vai avisando o progresso (0 a 1).
async function lerAudio(podcast, progresso) {
  const pedacos = new Array(podcast.partes);
  let feitos = 0, proximo = 0;
  async function trabalhador() {
    while (proximo < podcast.partes) {
      const n = proximo++;
      const nome = 'audio-' + podcast.id + '-' + String(n + 1).padStart(3, '0');
      const s = await getDoc(
        podcast.sec
          ? doc(getFirestore(appAudios), 'audios', podcast.id, 'partes', String(n + 1).padStart(3, '0'))
          : doc(db, 'conteudo', nome),
      );
      if (!s.exists()) throw new Error('Falta o pedaço "' + nome + '" no Firestore.');
      pedacos[n] = s.data().b.toUint8Array();
      if (progresso) progresso(++feitos / podcast.partes);
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, podcast.partes) }, trabalhador));
  return new Blob(pedacos, { type: podcast.tipo || 'audio/mpeg' });
}

// ---------- Carregar scripts da página, pela ordem ----------
function carregarScript(item) {
  const src = typeof item === 'string' ? item : item.src;
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    if (typeof item !== 'string' && item.module) s.type = 'module';
    else s.async = false;
    s.src = src;
    s.onload = resolve;
    // { src, opcional: true }: se o ficheiro não existir, a página continua sem ele.
    s.onerror = () =>
      typeof item !== 'string' && item.opcional ? resolve() : reject(new Error('Não foi possível carregar ' + src));
    document.body.appendChild(s);
  });
}

// ---------- Ponto de entrada de cada página ----------
async function carregarDados(opc) {
  if (opc.quiz) {
    const d = await lerConteudo('quiz');
    window.TESTS = d.TESTS;
    window.QS = d.QS;
  }
  if (opc.manualIndex) window.MANUAL_INDEX = await lerConteudo('manual-index');
  // Usado por manual.js para pedir o texto de cada módulo quando é preciso.
  window.DADOS = {
    modulo: (id) => lerConteudo('m-' + id),
    flashcards: (id) => lerConteudo('fc-' + id), // cartas de uma apresentação, ex.: 'psi-05'
    podcasts: listaPodcasts,
    audio: lerAudio,
  };
}

function mostrarTempo() {
  const s = (performance.now() / 1000).toFixed(2) + ' s';
  console.log('[tempo] pronto em ' + s);
  if (!PARAMS.has('tempo')) return;
  const el = document.createElement('div');
  el.textContent = 'Pronto em ' + s;
  el.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:9999;padding:8px 14px;border-radius:99px;background:#ffc21a;color:#12171e;font-weight:700';
  document.body.appendChild(el);
}

export async function iniciar(opc) {
  ecra('<p>A carregar…</p>');
  try {
    const uid = await garantirAcesso();
    ecra('<p>A carregar…</p>');
    try {
      await carregarDados(opc);
    } catch (e) {
      if (!(e && e.code === 'permission-denied')) throw e;
      // O convite desta pessoa foi apagado: pede outro código (substitui o acesso antigo).
      CACHE.clear();
      await pedirCodigo(uid, 'O teu acesso foi retirado. Escreve um código válido.');
      ecra('<p>A carregar…</p>');
      await carregarDados(opc);
    }
    for (const sc of opc.scripts || []) await carregarScript(sc);
    tirarEcra();
    mostrarTempo();
  } catch (e) {
    console.error(e);
    ecra(
      '<p>Não foi possível carregar o conteúdo. Verifica a ligação e tenta outra vez.</p>' +
        '<button id="dd-r" class="dd-botao">Tentar outra vez</button>',
    );
    veu.querySelector('#dd-r').onclick = () => location.reload();
  }
}
