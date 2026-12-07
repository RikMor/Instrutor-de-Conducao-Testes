/* Simulador de escola de condução — ajuda: tutorial guiado + documentação (porquê das regras)
   Carrega depois do script principal do simulador.html e usa as suas funções (S, U, A, C, TQ, PM, dlg, render…). */
(() => {
"use strict";

/* ───────── Estado da ajuda (guardado no browser) ───────── */
const KEY = "simesc_ajuda";
let ST = { vis: 0, lidos: [] };
try { ST = Object.assign(ST, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
const gravar = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };
const AJ = { doc: false, q: "", g: "", foco: null, rolar: false };
const TUT = { on: false, i: 0, why: false, novo: false };

/* ───────── Tabelas dinâmicas (usam as constantes do próprio simulador) ───────── */
const tabela = (cab, linhas, nota) =>
  `<div class="aj-tw"><table class="aj-tab"><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${
    linhas.map(l => `<tr>${l.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${nota ? `<p class="hint">${nota}</p>` : ""}`;

const tabCat = () => tabela(["Categoria", "Idade mínima", "Horas", "Km"],
  Object.keys(C).map(k => [`<b>${k}</b>`, C[k][0] + " anos", C[k][1] || "—", C[k][2] || "—"]),
  "«—» = sem mínimo de horas e km (Port. 185, art. 7.º, n.º 4). Valores usados pelo simulador.");

const tabTeorica = () => tabela(["Categoria", "Perguntas", "Mínimo certas", "Minutos"],
  [["AM (ciclomotores)", { cat: "AM" }], ["A1, A2, A (1.ª carta de mota)", { cat: "A", tem: [] }],
   ["A1, A2, A (já tem B)", { cat: "A", tem: ["B"] }], ["B1, B", { cat: "B" }], ["Outras (pesados…)", { cat: "C" }]]
    .map(([n, c]) => { const [q, mi, du] = TQ(c); return [n, q, mi, du]; }),
  "Quanto mais exigente a categoria, mais perguntas. Valores usados pelo simulador (RHLC, arts. 43.º, 46.º e 47.º).");

const tabPratica = () => tabela(["Categoria", "Duração mínima da prova"],
  [["AM", { cat: "AM" }], ["A1, A2, A", { cat: "A" }], ["B1, B, BE", { cat: "B" }], ["Pesados e restantes", { cat: "C" }]]
    .map(([n, c]) => [n, PM(c) + " min"]),
  "Inclui até 15 minutos de condução independente (RHLC, art. 51.º).");

/* ───────── Documentação: porquê de cada regra ─────────
   g = grupo · res = a regra numa frase · regras = o que diz · porque = explicação para fixar
   base = onde confirmar no manual · dec = truque para decorar · q/r = pergunta de treino · ver = onde ver no simulador */
const DOCS = [
{ id: "perfis", g: "Geral", i: "🧭", t: "Quem faz o quê (os 3 perfis)",
  res: "A secretaria gere, o instrutor ensina e regista, o examinador avalia.",
  regras: ["<b>Secretaria:</b> inscreve alunos, agenda aulas, marca provas, recebe pagamentos, comunica ao IMT, emite a carta e gere a escola.",
           "<b>Instrutor:</b> regista as aulas práticas (horas, km, conteúdo), as faltas e as sessões teóricas com quem compareceu.",
           "<b>Examinador:</b> lança o resultado de cada prova."],
  porque: "Quem ensina não é quem avalia. Assim o resultado do exame não depende da escola nem do instrutor do aluno, e cada registo fica a cargo de quem o presenciou.",
  base: ["Lei 14/2014 (escolas e ensino)", "RHLC, Título II, Cap. III (exames)"],
  dec: "Secretaria gere · Instrutor ensina · Examinador avalia.",
  q: "Quem lança o resultado de uma prova de exame no simulador?", r: "O examinador.", ver: ["adm", "painel"] },

{ id: "tempo", g: "Geral", i: "📅", t: "O tempo e os prazos",
  res: "O tempo só passa quando o avanças, e é aí que os prazos legais correm.",
  regras: ["Ao avançar, as aulas e os exames chegam ao dia marcado.", "Correm os prazos do IMT (2 dias para registar um candidato, 20 dias para uma vistoria, 60 dias para abrir escola depois da licença).",
           "Atestados médicos, títulos de instrutor e cartas podem caducar."],
  porque: "Os prazos só se aprendem a sério vendo-os falhar. Se deixares passar o dia, o simulador marca a comunicação como «em atraso», tal como aconteceria na vida real.",
  base: ["RHLC, art. 39.º, n.º 1", "Port. 185, arts. 18.º a 20.º"],
  dec: "2 dias (registo) · 20 dias (vistoria) · 60 dias (abrir escola).",
  q: "Quanto tempo tem a escola para registar o candidato no sistema do IMT?", r: "Nos 2 dias seguintes à inscrição na formação (RHLC, art. 39.º, n.º 1).", ver: ["adm", "painel"] },

{ id: "inscricao", g: "Aluno e contrato", i: "📝", t: "Inscrever um aluno",
  res: "Antes de começar há contrato escrito, atestado médico válido e idade mínima.",
  regras: ["Contrato de formação escrito, feito <b>antes</b> de a formação começar: partes, escola, categoria, formação a dar, valores (tabela afixada), centros de exame (a escolha é do candidato), condições de transferência e número do seguro (Port. 185, art. 2.º).",
           "Atestado médico válido.", "Idade mínima da categoria (tabela abaixo). Se for menor de 18 anos, precisa de autorização de quem exerce o poder paternal.",
           "Reboques (BE, C1E, CE, D1E, DE) exigem já ter a carta base: B, C1, C, D1, D.", "Condução acompanhada por tutor: só na categoria B (Lei 14/2014, art. 7.º)."],
  extra: tabCat,
  porque: "O contrato escrito protege o aluno: fica combinado o que vai pagar, o que vai aprender e como pode mudar de escola. O atestado garante que está apto a conduzir. A carta base existe porque o reboque acrescenta dificuldade a uma condução que já se domina.",
  base: ["Port. 185, art. 2.º", "Lei 14/2014, arts. 5.º e 7.º", "RHLC (idade e aptidão)"],
  dec: "Contrato antes · atestado válido · idade mínima · reboque = carta base.",
  q: "Que carta é preciso ter para se inscrever na categoria CE?", r: "A carta C.", ver: ["adm", "alunos"] },

{ id: "registo-imt", g: "Aluno e contrato", i: "🏛️", t: "Registar o aluno no IMT",
  res: "A escola regista o candidato no sistema do IMT nos 2 dias seguintes à inscrição; sem isso não há prova.",
  regras: ["Prazo: <b>2 dias</b> seguintes à inscrição na formação (RHLC, art. 39.º, n.º 1).", "A prova só se marca depois de o IMT ter os dados do candidato.",
           "Os registos da formação (presenças, temas) atualizam-se em <b>2 dias úteis</b> (Port. 185, art. 11.º, n.º 2).", "Se enviares depois do prazo, o simulador mostra «fora do prazo»."],
  porque: "O IMT marca e controla os exames. Se não conhece o candidato, não há prova. Um prazo curto mantém o IMT a par de quem está em formação.",
  base: ["RHLC, art. 39.º, n.º 1", "Port. 185, art. 11.º"],
  dec: "Registo: 2 dias. Atualizar registos: 2 dias úteis.",
  q: "Em quanto tempo se atualizam os registos da formação?", r: "No máximo 2 dias úteis depois de ocorrerem (Port. 185, art. 11.º).", ver: ["adm", "imt"] },

{ id: "tutor", g: "Aluno e contrato", i: "👨‍👧", t: "Condução acompanhada por tutor",
  res: "Só na categoria B, só depois do módulo comum, e sem mínimo de horas e km.",
  regras: ["Só na categoria B (Lei 14/2014, art. 7.º).", "Só pode começar depois do <b>módulo comum</b> de segurança rodoviária (Port. 185, art. 9.º, n.º 1).",
           "Não há mínimo de horas nem de quilómetros (art. 7.º, n.º 12).", "O carro leva o <b>dístico</b> do Anexo IV e o travão de estacionamento ao alcance do tutor (art. 9.º).",
           "O tutor é identificado no contrato (art. 2.º, al. k)).", "A formação completa não é exigida para ir a exame, ao contrário dos restantes alunos (art. 10.º)."],
  porque: "Há uma pessoa experiente ao lado, por isso a lei dispensa os mínimos. Mas exige a base teórica antes de arrancar e meios de segurança no carro (dístico e travão).",
  base: ["Lei 14/2014, art. 7.º", "Port. 185, arts. 2.º, 7.º, 9.º e 10.º", "Anexo IV"],
  dec: "Tutor = só B · módulo comum primeiro · dístico + travão.",
  q: "O que tem de existir no carro numa aula com tutor?", r: "O dístico do Anexo IV e o travão de estacionamento ao alcance do tutor.", ver: ["adm", "alunos"] },

{ id: "transferencia", g: "Aluno e contrato", i: "🔁", t: "Transferir ou cancelar uma inscrição",
  res: "Mudar de escola é possível, mas só contam as horas dadas há menos de 1 ano.",
  regras: ["<b>Transferência:</b> o diretor da nova escola comunica em 2 dias ao IMT e à escola de origem; esta tem 5 dias para enviar o atestado médico e o ensino já dado (art. 12.º).",
           "Só contam as horas de formação dadas há <b>menos de 1 ano</b> (art. 12.º, n.º 5).",
           "<b>Cancelamento</b> pelo diretor: comportamento irregular que prejudica o ensino, afastamento de mais de 30 dias sem aviso ou 5 lições marcadas sem aviso (art. 13.º).",
           "O cancelamento só produz efeitos depois de comunicado por escrito ao candidato.",
           "A inscrição caduca se o aluno se transfere, passa no exame, a escola encerra ou a licença da empresa é revogada (art. 14.º)."],
  porque: "O aluno pode mudar, e a nova escola precisa de saber o que já foi dado. O limite de 1 ano evita contar formação muito antiga, que o aluno já esqueceu.",
  base: ["Port. 185, arts. 12.º, 13.º e 14.º"],
  dec: "Transferir: 2 dias + 5 dias. Cancelar: 30 dias afastado ou 5 faltas.",
  q: "Quantos dias de afastamento sem aviso permitem cancelar a inscrição?", r: "Mais de 30 dias (Port. 185, art. 13.º).", ver: ["adm", "alunos"] },

{ id: "teoria", g: "Teoria", i: "📚", t: "Os módulos da teoria",
  res: "Teoria por módulos e por ordem: comum (7 h) → teoria da condução (16 h) → complementares (5 h).",
  regras: ["<b>Módulo comum</b> de segurança rodoviária (A1, A2, A, B1, B): mínimo 7 h, presencial e sequencial. Nos pesados (C1, C, D1, D) é o <b>módulo específico</b>: mínimo 4 h (arts. 3.º e 4.º).",
           "<b>Teoria da condução:</b> 16 h na primeira habilitação; mais 4 h para A1, A2 e A; mais 12 h para C1, C, D1 e D (art. 5.º).",
           "<b>4 módulos complementares:</b> Perceção do risco I (1 h), Perceção do risco II (2 h), Distração na condução (1 h) e Eco-condução (1 h) = 5 h. Só depois de metade das horas práticas; o II só depois do I (art. 6.º).",
           "Quem já tem carta fica dispensado do módulo comum quando tira outras categorias (art. 3.º, n.º 5).",
           "No simulador a teoria não tem dia marcado por aluno: cada um vem quando quiser e acumula as horas."],
  porque: "O módulo comum vem primeiro para criar atitudes de condução segura antes de pegar no volante. Os complementares vêm depois de alguma prática porque falam de perceção do risco, distração e eco-condução, que só fazem sentido com experiência ao volante.",
  base: ["Port. 185, arts. 3.º, 4.º, 5.º e 6.º", "Lei 14/2014, art. 6.º"],
  dec: "7 + 16 + 5 = 28 h de teoria na 1.ª carta B.",
  q: "Quantas horas de teoria faz, no total, um aluno de B na primeira habilitação?", r: "28 h: 7 (comum) + 16 (teoria da condução) + 5 (complementares).", ver: ["adm", "alunos"] },

{ id: "pratica", g: "Prática", i: "🚗", t: "Horas e quilómetros de prática",
  res: "Os mínimos de horas e de km cumprem-se ao mesmo tempo (B: 32 h e 500 km).",
  regras: ["A prática só começa depois do módulo comum (ou do específico, nos pesados) estar concluído (art. 7.º).", "Máximo de <b>4 h por dia</b> de formação prática (art. 10.º).",
           "Sempre que possível: 2 h de condução noturna em B (1 h nas outras categorias) (art. 7.º).", "Horas e km registam-se num equipamento certificado pelo IMT (o «dispositivo de monitorização»).",
           "A aula começa junto às instalações da escola, exceto no dia da prova prática.", "Simuladores de condução: até 25 % das horas; 1 h de simulador vale 15 km (art. 8.º).",
           "Se reprovar: +5 h de teoria (teórica) ou +25 % das horas e km (prática) (art. 10.º)."],
  extra: tabCat,
  porque: "Exigir horas <b>e</b> quilómetros evita dois extremos: muitas horas quase parado, ou muitos km em poucas aulas. O limite diário evita aulas longas e cansativas. O registo certificado dá ao IMT prova do que foi mesmo dado.",
  base: ["Port. 185, arts. 7.º, 8.º e 10.º"],
  dec: "Horas E km. Máx. 4 h/dia. Simulador: 25 % e 1 h = 15 km.",
  q: "Qual o máximo de horas de formação prática por dia?", r: "4 horas (Port. 185, art. 10.º).", ver: ["adm", "alunos"] },

{ id: "agendar", g: "Prática", i: "🗓️", t: "Agendar uma aula prática",
  res: "Para agendar tem de bater certo: dia, instrutor, veículo e escola.",
  regras: ["Escolas abertas das <b>7h às 24h</b>, nunca aos domingos e feriados (Port. 185, art. 21.º).", "O instrutor tem título válido nessa data e está habilitado na categoria do aluno.",
           "O veículo é da mesma categoria do aluno, tem <b>letra L</b> e está afeto à escola do aluno.", "Não pode haver conflito de horário (instrutor, aluno ou veículo).",
           "Com tutor: só depois do módulo comum (art. 9.º, n.º 1).", "Se o carro não tiver dispositivo de monitorização, o simulador avisa (art. 25.º)."],
  porque: "Cada condição protege alguém. O título do instrutor garante qualidade e segurança. A letra L avisa os outros condutores de que é uma aula. O veículo afeto à escola garante que a escola responde por ele.",
  base: ["Port. 185, arts. 21.º, 25.º e 26.º", "Lei 14/2014, art. 23.º"],
  dec: "7h–24h · nunca domingo/feriado · instrutor + carro com L.",
  q: "Podes marcar uma aula a um domingo?", r: "Não. As escolas não funcionam aos domingos e feriados (Port. 185, art. 21.º).", ver: ["adm", "agenda"] },

{ id: "aulas-registo", g: "Prática", i: "✍️", t: "Registar aulas, faltas e presenças",
  res: "Só o que fica registado conta para os mínimos e para o IMT.",
  regras: ["Aula realizada: horas, quilómetros, conteúdo dado e se foi noturna.", "Falta: fica registada. Com <b>5 lições marcadas sem aviso</b> o diretor pode cancelar a inscrição (art. 13.º).",
           "Em cada sessão há registo de assiduidade e dos temas dados (art. 10.º).", "Aulas teóricas: o instrutor regista a sessão e quem compareceu."],
  porque: "Sem registo não há prova de que a formação foi dada. É com estes registos que o IMT confirma que o aluno cumpriu os mínimos antes de ir a exame.",
  base: ["Port. 185, arts. 7.º, 10.º, 11.º e 13.º"],
  dec: "Registou = contou.",
  q: "Quantas lições marcadas sem aviso permitem cancelar a inscrição?", r: "5 (Port. 185, art. 13.º).", ver: ["ins", "hoje"] },

{ id: "veiculos", g: "Escola e veículos", i: "🚙", t: "Veículos de instrução",
  res: "Letra L, dispositivo de monitorização e titularidade comprovada.",
  regras: ["<b>Letra L</b> afixada (Lei 14/2014, art. 23.º; Port. 185, art. 25.º e Anexo VIII).", "<b>Dispositivo de monitorização</b> certificado, que regista horas e km.",
           "Titularidade comprovada. Um veículo de outra empresa só pode ser usado nos pesados e com autorização expressa do proprietário.",
           "Um veículo pode ser <b>partilhado</b> entre escolas: a empresa identifica os partilhados e o IMT emite a declaração (art. 26.º, n.os 3 e 4)."],
  porque: "A letra L é o sinal público de que é uma aula. O dispositivo é a prova das horas e km. A titularidade garante que a escola pode responder pelo veículo.",
  base: ["Lei 14/2014, art. 23.º", "Port. 185, arts. 25.º e 26.º, Anexo VIII"],
  dec: "L = aula · monitorização = prova · titularidade = responsável.",
  q: "Que sinal identifica um veículo de instrução?", r: "A letra L (Anexo VIII da Port. 185).", ver: ["adm", "equipa"] },

{ id: "exame-marcar", g: "Exames", i: "🎫", t: "Marcar a prova de exame",
  res: "Só vai a exame quem concluiu a formação e está registado no IMT. Primeiro a teórica, depois a prática.",
  regras: ["Formação completa com aproveitamento (Port. 185, art. 10.º) e aluno registado no IMT.", "A prova <b>teórica</b> vem primeiro; a aprovação vale <b>1 ano</b>, e nesse prazo tem de passar na prática (RHLC).",
           "As categorias com reboque (BE, C1E, CE, D1E, DE) só têm prova prática.", "Teórica: segunda a sexta, 8h30–17h30 (pausa 13h–14h), sessões de hora a hora com 5 a 15 candidatos.",
           "A escolha do centro de exames cabe ao candidato (Port. 185, art. 2.º, al. h))."],
  extra: tabTeorica,
  porque: "Só deve conduzir em exame quem já provou conhecer as regras, por isso a teórica vem antes. A validade de 1 ano obriga a não deixar passar muito tempo entre as duas provas.",
  base: ["RHLC, arts. 39.º, 43.º, 46.º e 47.º", "Port. 185, arts. 2.º e 10.º"],
  dec: "Teórica → prática · vale 1 ano · reboque só prática.",
  q: "Durante quanto tempo vale a aprovação na prova teórica?", r: "1 ano. Nesse prazo tem de passar na prática.", ver: ["adm", "exames"] },

{ id: "prova-pratica", g: "Exames", i: "🏁", t: "A prova prática e as reprovações",
  res: "Reprova com 10 faltas, 3 na mesma manobra ou uma causa eliminatória.",
  regras: ["Duração mínima por categoria (tabela abaixo), com até 15 minutos de condução independente (art. 51.º).",
           "<b>Causas de reprovação</b> (art. 60.º): pôr em causa a segurança; contraordenação grave ou muito grave; embate sem controlo ou com violência; recusar ou desistir de um bloco de manobras; queda do ciclomotor ou da mota.",
           "Reprova também com <b>10 faltas</b> na prova ou <b>3 faltas na mesma manobra</b>.",
           "Repetição: uma única vez, no mesmo centro, pedida em 90 dias; reprovando duas vezes só se volta a exame depois de nova formação, proposto por escola (texto do RHLC sobre o exame especial, que o simulador aplica aos exames)."],
  extra: tabPratica,
  porque: "As causas eliminatórias são os erros que mostram risco real para os outros, por isso reprovam logo. As faltas medem erros pequenos que se vão acumulando.",
  base: ["RHLC, arts. 51.º e 60.º"],
  dec: "10 faltas ou 3 na mesma manobra.",
  q: "Quantas faltas na mesma manobra reprovam na prova prática?", r: "3 faltas na mesma manobra (ou 10 faltas na prova toda).", ver: ["exa", "hoje"] },

{ id: "carta", g: "Exames", i: "🪪", t: "Emitir e renovar a carta",
  res: "Depois das duas provas emite-se a carta e a inscrição caduca. Mais tempo sem renovar, mais exigência.",
  regras: ["Aprovado nas duas provas: emite-se a carta e a inscrição do candidato caduca (Port. 185, art. 14.º).",
           "Validade simplificada no simulador: 15 anos em motas e ligeiros, 5 anos em pesados.",
           "Renovação (simplificada): até 2 anos depois de caducar, normal; entre 2 e 5 anos, normal em motas e ligeiros para menores de 50 anos e exame especial nos restantes; entre 5 e 10 anos, exame especial; mais de 10 anos, já não se renova."],
  porque: "Quanto mais tempo passa sem conduzir, mais se perdem hábitos e conhecimento, por isso a exigência sobe com o tempo. Confirma sempre os casos reais no RHLC e no Código da Estrada: o simulador simplifica.",
  base: ["Port. 185, art. 14.º", "RHLC", "Código da Estrada, art. 130.º (a confirmar)"],
  dec: "2 anos · 5 anos · 10 anos: os três patamares.",
  q: "Quando é que a inscrição de um candidato caduca?", r: "Quando se transfere, passa no exame, a escola encerra ou a licença da empresa é revogada (art. 14.º).", ver: ["adm", "cartas"] },

{ id: "escola", g: "Escola e veículos", i: "🏫", t: "Licença, abertura e vistoria da escola",
  res: "O Estado confirma primeiro a empresa, depois as instalações e o diretor.",
  regras: ["A empresa (EEEC) pede licença: constituição regular, idoneidade, situação fiscal regularizada, sem incompatibilidade e capacidade técnica (Lei 14/2014, arts. 15.º a 18.º).",
           "O pedido considera-se deferido quando o IMT verifica os requisitos, ou 60 dias depois do pagamento.", "A licença só tem eficácia se a empresa abrir uma escola em <b>60 dias</b> (Port. 185, art. 18.º).",
           "Escola nova: declarar as instalações (Anexos V, VI e VII), pedir a vistoria e o IMT faz a vistoria em <b>20 dias</b> (arts. 19.º e 20.º).",
           "Precisa de um diretor com certificado válido. O IMT fiscaliza e, havendo risco para a higiene ou a segurança, pode encerrar até 90 dias (Lei 14/2014, arts. 62.º e 63.º)."],
  porque: "Uma escola forma condutores, por isso o Estado confirma antes de abrir que a empresa é idónea, que as instalações servem para ensinar e que há um diretor qualificado.",
  base: ["Lei 14/2014, arts. 15.º a 18.º, 62.º e 63.º", "Port. 185, arts. 18.º a 20.º"],
  dec: "Licença → abrir em 60 dias → vistoria em 20 dias.",
  q: "Quantos dias tem a empresa para abrir uma escola depois de a licença ser deferida?", r: "60 dias (Port. 185, art. 18.º).", ver: ["adm", "escola"] },

{ id: "formacao-instrutor", g: "Instrutores e IMT", i: "🎓", t: "Formação de instrutores e diretores",
  res: "Instrutor: curso de 325 h, prova teórica, formação prática e prova prática.",
  regras: ["<b>Instrutor:</b> 12.º ano, carta B definitiva há 2 anos, certificado pedagógico, idoneidade e aptidão (Lei 14/2014, art. 37.º).", "Curso de <b>325 h</b>: 200 de teoria e 125 de prática (Port. 1/2024, art. 21.º).",
           "Prova teórica: 100 perguntas em 2 horas, aprovado com <b>80 ou mais</b> (arts. 22.º e 31.º).", "Formação prática até 1 ano e prova prática de 90 a 120 minutos (art. 24.º). Quem passa recebe o título profissional.",
           "<b>Diretor:</b> 12.º ano, título de instrutor válido há 5 anos, certificado pedagógico, curso de 125 h e exame (Lei, art. 53.º)."],
  porque: "Quem ensina precisa de saber conduzir bem e de saber ensinar. Por isso há uma prova de conhecimentos, uma formação prática acompanhada e uma prova prática.",
  base: ["Port. 1/2024, arts. 21.º a 26.º e 31.º", "Lei 14/2014, arts. 37.º, 46.º e 53.º"],
  dec: "325 h = 200 + 125. Nota mínima: 80/100.",
  q: "Qual a nota mínima na prova teórica de instrutor?", r: "80 em 100 (Port. 1/2024, arts. 22.º e 31.º).", ver: ["adm", "formacao"] },

{ id: "titulo", g: "Instrutores e IMT", i: "📜", t: "Título de instrutor e revalidação",
  res: "Título caducado = não pode dar aulas. A escola precisa de um diretor com certificado válido.",
  regras: ["O simulador bloqueia o agendamento se o título do instrutor caducar antes do dia da aula.", "A escola sem diretor com certificado válido fica em incumprimento.",
           "O curso de atualização e as revalidações pedem <b>90 %</b> de presença."],
  porque: "Quem ensina tem de manter os conhecimentos atualizados. O título com validade obriga a revalidar de tempos a tempos.",
  base: ["Port. 1/2024", "Lei 14/2014"],
  dec: "Título caducado: nem uma aula.",
  q: "Que presença é pedida nos cursos de atualização e revalidação?", r: "90 %.", ver: ["adm", "equipa"] }
];

const GRUPOS = ["Geral", "Aluno e contrato", "Teoria", "Prática", "Exames", "Escola e veículos", "Instrutores e IMT"];

/* ───────── Ecrã → tema da documentação (botão 💡 Porquê?) ───────── */
const CTX = { "adm.painel": "perfis", "adm.alunos": "inscricao", "adm.agenda": "agendar", "adm.exames": "exame-marcar", "adm.equipa": "veiculos",
  "adm.formacao": "formacao-instrutor", "adm.escola": "escola", "adm.imt": "registo-imt", "adm.fin": "perfis", "adm.cartas": "carta",
  "exa.hoje": "prova-pratica", "exa.calendario": "prova-pratica", "exa.proximos": "exame-marcar", "exa.resultados": "prova-pratica" };
const ctxDoc = () => (U.role == "ins" ? "aulas-registo" : (U.role == "adm" && U.view == "alunos" && U.sel) ? "teoria" : CTX[U.role + "." + U.view]) || null;

/* ───────── Caixa «Porquê assim?» dentro dos formulários ───────── */
const docPorTitulo = (t, b) => {
  if (/^Prova /.test(t)) return /Port\. 1\/2024/.test(b) ? "formacao-instrutor" : /Causas de reprovação/.test(b) ? "prova-pratica" : "exame-marcar";
  const m = [["Novo aluno", "inscricao"], ["Agendar aula", "agendar"], ["Marcar prova", "exame-marcar"], ["Aula prática", "aulas-registo"], ["Registar aula teórica", "teoria"],
    ["Transferir", "transferencia"], ["Cancelar inscrição", "transferencia"], ["Novo veículo", "veiculos"], ["Partilhar veículo", "veiculos"], ["Avançar no tempo", "tempo"],
    ["Pedir licença", "escola"], ["Abrir nova escola", "escola"], ["Transmitir escola", "escola"], ["Instalações", "escola"], ["Novo candidato", "formacao-instrutor"],
    ["Horas do curso", "formacao-instrutor"], ["Formação prática", "formacao-instrutor"], ["Formação específica", "formacao-instrutor"],
    ["Revalidar título", "titulo"], ["Registar instrutor", "titulo"]].find(([p]) => t.startsWith(p));
  return m ? m[1] : null;
};
const porqueBox = d => `<details class="aj-box"><summary>💡 Porquê assim? <small>${d.t}</small></summary><p><b>${d.res}</b></p><p>${d.porque}</p><p class="hint">Base: ${d.base.join(" · ")}</p><button class="btn sm" data-do="aj:doc:${d.id}" title="Fecha este formulário e abre o tema">📖 Abrir na documentação</button></details>`;

const _dlg = window.dlg;
window.dlg = function (t, b, btns) {
  _dlg(t, b, btns);
  const id = docPorTitulo(String(t), String(b)), d = id && DOCS.find(x => x.id == id);
  if (d) $("#db").insertAdjacentHTML("afterbegin", porqueBox(d));
};

/* ───────── Documentação (ecrã completo) ───────── */
const texto = d => (d.t + " " + d.res + " " + d.regras.join(" ") + " " + d.porque + " " + d.base.join(" ") + " " + d.g + " " + d.dec + " " + d.q + " " + d.r)
  .replace(/<[^>]+>/g, " ").toLowerCase();

const cartao = (d, abrir) => {
  const lido = ST.lidos.includes(d.id);
  return `<details class="card aj-t" id="aj-${d.id}" ${abrir ? "open" : ""}>
<summary><span class="aj-ic" aria-hidden="true">${d.i}</span><span class="aj-tt"><b>${d.t}</b><small>${d.g}</small></span>${lido ? '<span class="tag ok">✓ estudado</span>' : ""}</summary>
<p class="aj-res">${d.res}</p>
<h4>O que diz a regra</h4><ul>${d.regras.map(x => `<li>${x}</li>`).join("")}</ul>
${d.extra ? d.extra() : ""}
<div class="aj-why"><h4>💡 Porquê assim?</h4><p>${d.porque}</p></div>
<p class="aj-base"><span class="tag">Onde confirmar</span> ${d.base.join(" · ")}</p>
<p class="aj-dec">🧠 <b>Para decorar:</b> ${d.dec}</p>
<details class="aj-q"><summary>🎯 Testa-te: ${d.q}</summary><p><b>${d.r}</b></p></details>
<div class="tb"><button class="btn sm" data-do="aj:ver:${d.id}">👀 Ver no simulador</button>
<label class="ck"><input type="checkbox" data-aj="lido" data-id="${d.id}" ${lido ? "checked" : ""}> Já estudei este tema</label></div></details>`;
};

const lista = () => {
  const q = AJ.q.trim().toLowerCase(), l = DOCS.filter(d => (!AJ.g || d.g == AJ.g) && (!q || texto(d).includes(q)));
  if (!l.length) return `<p class="hint">Nenhum tema encontrado para «${esc(AJ.q)}». Tenta outra palavra (ex.: letra L, tutor, 90 dias).</p>`;
  return l.map(d => cartao(d, d.id == AJ.foco || (q && l.length <= 3))).join("");
};

const progresso = () => { const n = ST.lidos.filter(x => DOCS.some(d => d.id == x)).length;
  return `<small>${n} de ${DOCS.length} temas estudados</small><div class="bar"><i class="${n == DOCS.length ? "f" : ""}" style="width:${n / DOCS.length * 100}%"></i></div>`; };

const docView = () => `<div class="card aj-head">
<div class="tb" style="margin-top:0"><button class="btn ghost" data-do="aj:sair">← Voltar ao simulador</button><span class="grow"></span><button class="btn" data-do="aj:treino">🎯 Treino rápido</button><button class="btn pri" data-do="aj:tut">▶ Tutorial</button></div>
<h2 style="margin-top:0">📖 Documentação: porquê de cada regra</h2>
<p class="hint">Cada tema explica a regra, <b>porque é assim</b>, onde a confirmar no manual, um truque para decorar e uma pergunta para te testares. Marca os temas que já estudaste.</p>
<div id="aj-prog">${progresso()}</div>
<div class="tb"><div class="grow"><input id="aj-q" type="search" placeholder="Procurar (ex.: letra L, tutor, 90 dias)" value="${esc(AJ.q)}" aria-label="Procurar na documentação"></div></div>
<div class="aj-chips" role="group" aria-label="Filtrar por grupo"><button class="chip" aria-pressed="${!AJ.g}" data-do="aj:g:">Todos</button>${GRUPOS.map(g => `<button class="chip" aria-pressed="${AJ.g == g}" data-do="aj:g:${g}">${g}</button>`).join("")}</div>
</div><div id="aj-list">${lista()}</div>
<p class="hint">As explicações do «porquê» servem para estudar e fixar; a base legal indica onde confirmar o texto exato. Valores do simulador simplificados.</p>`;

const abrirDoc = id => { AJ.doc = true; AJ.q = ""; AJ.g = ""; AJ.foco = id || null; AJ.rolar = true; if (TUT.on) TUT.on = false; };

/* ───────── Tutorial guiado ───────── */
const c0 = () => S.alunos.find(c => c.estado == "Em formação") || S.alunos[0];
const el = s => document.querySelector(s);
const h2 = t => [...document.querySelectorAll("#v h2")].find(h => h.textContent.includes(t));
const STEPS = [
 { r: "adm", v: "painel", t: "Vamos percorrer o ciclo de um aluno",
   x: () => `Uma escola de condução faz sempre o mesmo caminho: <b>inscrever → formar → examinar → emitir a carta</b>. Em cerca de 3 minutos vês onde se faz cada passo. Nada aqui estraga os teus dados.<br><small>Podes usar as setas do teclado. Saltar é sempre possível.</small>` },
 { t: "Escolhe quem és", alvo: () => el("#top .seg"), doc: "perfis",
   x: () => `Em cima escolhes o <b>perfil</b>: Secretaria, Instrutor ou Examinador. Cada um só vê o que lhe cabe. Começamos na <b>Secretaria</b>.` },
 { t: "O tempo só passa quando tu avanças", alvo: () => el('#top [data-do="tempo:0"]'), doc: "tempo",
   x: () => `Hoje, no simulador, é <b>${fd(S.hoje)}</b>. Quando avanças, as aulas e os exames chegam ao dia marcado, os prazos do IMT correm e documentos podem caducar.`,
   abre: [() => A.tempo(), "👀 Espreitar o calendário"] },
 { r: "adm", v: "painel", t: "O painel resume a escola", alvo: () => el("#v .kp"),
   x: () => `Alunos ativos, aulas e provas de hoje, taxa de aprovação, comunicações ao IMT por enviar e dívidas. Vê de relance se há algo a precisar de atenção.` },
 { t: "O que fazer agora", alvo: () => h2("O que fazer agora"), doc: "registo-imt",
   x: () => `Aqui o simulador diz-te o que está por fazer. Neste momento há <b>${tasks().length}</b> tarefa(s) e cada uma tem o botão que leva direto à ação. Quando não souberes por onde começar, começa aqui.` },
 { r: "adm", v: "alunos", t: "Tudo começa com a inscrição", alvo: () => el('[data-do="novo:0"]'), doc: "inscricao",
   x: () => `Ao inscrever, o simulador confere a <b>idade mínima</b> da categoria, o <b>atestado médico</b>, a <b>carta base</b> (nos reboques) e a escola. Se faltar algo, diz o motivo e o artigo da lei.`,
   abre: [() => A.novo(), "👀 Ver o formulário"] },
 { r: "adm", v: "alunos", sel: () => (c0() || {}).id || null, t: "A ficha acompanha o aluno", alvo: () => el("#v .st"),
   x: () => { const c = c0(); return c ? `Esta é a ficha de <b>${esc(c.nome)}</b>. A barra mostra a etapa: <b>Inscrito → Em formação → Provas → Aprovado → Carta emitida</b>.` : `Quando houver alunos, a ficha mostra a etapa de cada um.`; } },
 { r: "adm", v: "alunos", sel: () => (c0() || {}).id || null, t: "O «Próximo passo» guia-te", alvo: () => el("#v .next"), doc: "exame-marcar",
   x: () => { const c = c0(); if (!c) return "O cartão «Próximo passo» diz o que falta e dá o botão certo."; const f = falta(c); return `O cartão diz o que falta e dá o botão certo. Para <b>${esc(c.nome)}</b> falta: <b>${f.length ? esc(f.join("; ")) : "nada, já pode ir a exame (se estiver registado no IMT)"}</b>.`; } },
 { r: "adm", v: "alunos", sel: () => (c0() || {}).id || null, t: "Teoria e prática, lado a lado",
   alvo: () => { const h = [...document.querySelectorAll("#v h3")].find(x => x.textContent.trim() == "Formação"); return h && h.closest(".card"); }, doc: "teoria",
   x: () => `As etiquetas mostram a <b>teoria</b> (módulos) e as barras a <b>prática</b> (horas e km). Só com tudo completo o aluno fica apto para exame.` },
 { r: "adm", v: "agenda", t: "Agendar aulas práticas", alvo: () => el('[data-do="ag:0"]'), doc: "agendar",
   x: () => `Uma aula junta <b>aluno + instrutor + veículo + dia e hora</b>. O simulador valida tudo: horário 7h–24h, nunca ao domingo ou feriado, título do instrutor, letra L no carro…`,
   abre: [() => A.ag(""), "👀 Ver o formulário"] },
 { r: "adm", v: "equipa", t: "Instrutores e veículos",
   alvo: () => [...document.querySelectorAll("#v .tag.er")].find(x => /letra L/i.test(x.textContent)) || el('[data-do="nv:0"]'), doc: "veiculos",
   x: () => `Os carros de instrução precisam de <b>letra L</b> e de dispositivo de monitorização. Um carro sem letra L não pode dar aulas: afixa-a aqui.` },
 { r: "ins", v: "hoje", t: "O instrutor regista o que aconteceu", alvo: () => el('[data-do="teo:0"]'), doc: "aulas-registo",
   x: () => `No perfil <b>Instrutor</b> registas aulas práticas (horas, km, conteúdo), faltas e sessões teóricas com quem compareceu. Só o que fica registado conta para os mínimos.` },
 { r: "adm", v: "imt", t: "Comunicações ao IMT", alvo: () => h2("Comunicações"), doc: "registo-imt",
   x: () => `Há <b>${S.imt.filter(m => !m.done).length}</b> comunicação(ões) pendente(s). Cada uma tem prazo; se o deixares passar fica «em atraso». Sem registo no IMT não se marca prova.` },
 { r: "adm", v: "exames", t: "Marcar a prova", alvo: () => el('[data-do="ex:0"]'), doc: "exame-marcar",
   x: () => `Com a formação completa e o aluno registado no IMT, marcas a prova: <b>teórica primeiro</b>, depois a prática. A aprovação na teórica vale <b>1 ano</b>.`,
   abre: [() => A.ex(""), "👀 Ver o formulário"] },
 { r: "exa", v: "hoje", t: "O examinador lança o resultado", alvo: () => h2("Provas de hoje"), doc: "prova-pratica",
   x: () => `O <b>Examinador</b> lança o resultado. Na teórica conta respostas certas; na prática regista as faltas e as causas de reprovação.` },
 { r: "adm", v: "cartas", t: "Emitir e renovar a carta", alvo: () => h2("Cartas"), doc: "carta",
   x: () => `Depois das duas provas emite-se a carta (botão no «Próximo passo» do aluno) e a inscrição caduca. Aqui vês as cartas e as que já caducaram: avança no tempo para ver as renovações.` },
 { r: "adm", v: "escola", t: "A escola e a licença", alvo: () => el('[data-do="ne:0"]'), doc: "escola",
   x: () => `Em <b>Escola</b> geres a licença da empresa, a abertura de escolas e a vistoria. Podes até simular uma fiscalização do IMT.` },
 { r: "adm", v: "painel", t: "Pronto! 🎉", final: 1,
   x: () => `Já sabes o caminho. A <b>documentação</b> explica o <b>porquê</b> de cada regra, com a base legal, truques para decorar e perguntas para te testares. Em qualquer ecrã tens o botão <b>💡 Porquê?</b> a levar-te ao tema certo.` }
];

function ir(i) {
  if (i < 0) i = 0;
  if (i >= STEPS.length) return fimTut(true);
  TUT.i = i; TUT.on = true; TUT.novo = true; TUT.foco = true;
  const s = STEPS[i];
  if (s.r) { U.role = s.r; U.view = s.v; U.sel = s.sel ? s.sel() : null; }
  AJ.doc = false;
  const d = $("#d"); if (d.open) d.close();
  render();
}
const iniciarTut = () => { TUT.why = false; ir(0); };
function fimTut(concluido) {
  TUT.on = false; U.role = "adm"; U.view = "painel"; U.sel = null;
  if (concluido) {
    dlg("🎉 Tutorial concluído", `<p>Boa! Já sabes onde se faz cada passo.</p><p>Queres ver agora a <b>documentação</b>? Explica o <b>porquê</b> de cada regra, para estudares a matéria.</p>`,
      [["📖 Abrir a documentação", () => { abrirDoc(); }], ["Começar a usar", () => {}, "sec"]]);
  }
  render();
}

function draw() {
  let c = $("#tut"), sp = $("#tut-spot");
  if (!c) { document.body.insertAdjacentHTML("beforeend", '<div id="tut-spot" hidden></div><section id="tut" role="region" aria-label="Tutorial" aria-live="polite" hidden></section>'); c = $("#tut"); sp = $("#tut-spot"); }
  if (!TUT.on) { c.hidden = true; sp.hidden = true; return; }
  const s = STEPS[TUT.i], n = STEPS.length, d = s.doc && DOCS.find(x => x.id == s.doc), ultimo = TUT.i == n - 1;
  c.hidden = $("#d").open;
  const html = `<div class="tut-top"><small>Passo ${TUT.i + 1} de ${n}</small><button class="btn ghost sm" data-do="aj:tfim">Saltar tutorial ✕</button></div>
<div class="bar"><i style="width:${(TUT.i + 1) / n * 100}%"></i></div>
<h3>${s.t}</h3><div class="tut-x">${s.x()}</div>
${d ? `<button class="btn sm" data-do="aj:twhy" aria-expanded="${TUT.why}">💡 Porquê assim?</button>${TUT.why ? `<div class="aj-box open"><p><b>${d.res}</b></p><p>${d.porque}</p><p class="hint">Base: ${d.base.join(" · ")}</p></div>` : ""}` : ""}
<div class="tb"><button class="btn" data-do="aj:tprev" ${TUT.i == 0 ? "disabled" : ""}>← Anterior</button>${s.abre ? `<button class="btn sec" data-do="aj:tabre">${s.abre[1]}</button>` : ""}<span class="grow"></span>${ultimo ? `<button class="btn pri" data-do="aj:tnext">Concluir ✓</button>` : `<button class="btn pri" data-do="aj:tnext">Seguinte →</button>`}</div>`;
  if (c._h !== html) {
    const fa = c.contains(document.activeElement) ? document.activeElement.dataset.do : null;
    c.innerHTML = html; c._h = html;
    if (fa && !TUT.foco) { const b = c.querySelector(`[data-do="${fa}"]`); if (b) b.focus({ preventScroll: true }); }
  }
  const a = s.alvo && s.alvo();
  if (a && TUT.novo) { a.scrollIntoView({ block: "center" }); }
  TUT.novo = false;
  spot();
  if (TUT.foco && !c.hidden) { const b = c.querySelector(".pri"); if (b) b.focus({ preventScroll: true }); TUT.foco = false; }
}
function spot() {
  const sp = $("#tut-spot"), c = $("#tut"); if (!sp || !TUT.on) return;
  const s = STEPS[TUT.i], a = s.alvo && s.alvo();
  if (!a || $("#d").open) { sp.hidden = true; c.classList.remove("top"); return; }
  const r = a.getBoundingClientRect();
  if (!r.width && !r.height) { sp.hidden = true; return; }
  Object.assign(sp.style, { left: r.left - 6 + "px", top: r.top - 6 + "px", width: r.width + 12 + "px", height: r.height + 12 + "px" });
  sp.hidden = false;
  c.classList.toggle("top", r.top + r.height / 2 > innerHeight * 0.55);
}
let raf = 0; const reposicionar = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(spot); };
addEventListener("scroll", reposicionar, { passive: true }); addEventListener("resize", reposicionar);

/* ───────── Menus e treino ───────── */
const grande = (acao, ic, t, sub) => `<button class="aj-big" data-do="aj:${acao}"><span class="aj-bi" aria-hidden="true">${ic}</span><span><b>${t}</b><small>${sub}</small></span></button>`;
function menu() {
  dlg("❓ Ajuda", `<p class="hint" style="margin-top:0">Escolhe como queres aprender. Podes voltar aqui sempre que quiseres.</p>
${grande("tut", "▶", "Fazer o tutorial", "Percurso guiado de 3 minutos, no próprio simulador")}
${grande("doc", "📖", "Ver a documentação", "O porquê de cada regra, com base legal e truques para decorar")}
${grande("treino", "🎯", "Treino rápido", "Perguntas aleatórias para te testares")}
${grande("ctx", "💡", "Porquê neste ecrã?", "Abre o tema da documentação ligado ao que estás a ver")}`, []);
  $("#df .ghost").textContent = "Fechar";
}
function boasVindas() {
  dlg("👋 Bem-vindo ao simulador", `<p>Queres uma ajuda para começar?</p>
${grande("tut", "▶", "Fazer o tutorial", "Percurso guiado de 3 minutos")}
${grande("doc", "📖", "Ver a documentação", "Explica o porquê de cada regra, para estudar")}
<p class="hint">Se preferires, salta: a ajuda fica sempre no botão <b>❓ Ajuda</b>.</p>`, []);
  $("#df .ghost").textContent = "Saltar";
}
function treino() {
  const pool = DOCS.filter(d => d.q); let cur = null;
  const nova = () => { let n; do { n = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 1 && n === cur); cur = n;
    $("#db").innerHTML = `<p class="hint" style="margin-top:0">${n.i} ${n.t}</p><p><b>${n.q}</b></p><div class="aj-ans" id="aj-ans" hidden>${n.r}</div>`; };
  dlg("🎯 Treino rápido", "", [["Ver resposta", () => { $("#aj-ans").hidden = false; return false; }], ["Outra pergunta", () => { nova(); return false; }, "sec"], ["📖 Ver o tema", () => { abrirDoc(cur.id); }, "sec"]]);
  nova(); $("#df .ghost").textContent = "Fechar";
}

/* ───────── Ações (usadas por data-do="aj:...") ───────── */
A.aj = a => {
  const [k, ...r] = a.split(":"), p = r.join(":"), d = $("#d");
  const fechar = () => { if (d.open) d.close(); };
  switch (k) {
    case "menu": menu(); break;
    case "tut": fechar(); iniciarTut(); break;
    case "doc": fechar(); abrirDoc(p); break;
    case "ctx": fechar(); abrirDoc(ctxDoc()); break;
    case "treino": fechar(); treino(); break;
    case "sair": AJ.doc = false; break;
    case "g": AJ.g = p; AJ.foco = null; break;
    case "ver": { const x = DOCS.find(z => z.id == p); if (x && x.ver) { AJ.doc = false; U.role = x.ver[0]; U.view = x.ver[1]; U.sel = null; } break; }
    case "tnext": ir(TUT.i + 1); break;
    case "tprev": ir(TUT.i - 1); break;
    case "tfim": fimTut(false); say("Tutorial fechado. Podes retomá-lo em ❓ Ajuda."); break;
    case "twhy": TUT.why = !TUT.why; break;
    case "tabre": { const s = STEPS[TUT.i]; if (s.abre) s.abre[0](); break; }
  }
};

/* ───────── Ligação ao render do simulador ───────── */
const _render = window.render;
window.render = function () {
  _render();
  const barra = el("#top .bar1");
  if (barra && !barra.querySelector('[data-do="aj:menu"]')) barra.insertAdjacentHTML("beforeend", '<button class="chip" data-do="aj:menu" aria-label="Ajuda: tutorial e documentação">❓ Ajuda</button>');
  if (AJ.doc) {
    $("#nav").innerHTML = '<button data-do="aj:sair">← Simulador</button><button aria-current="page">📖 Documentação</button>';
    $("#v").innerHTML = docView();
    if (AJ.rolar) { AJ.rolar = false; const f = AJ.foco && el("#aj-" + AJ.foco); (f || el("#v")).scrollIntoView({ block: "start" }); }
  }
  let fab = $("#aj-fab");
  if (!fab) { document.body.insertAdjacentHTML("beforeend", '<button id="aj-fab" class="btn pri" data-do="aj:ctx" aria-label="Porquê? Abrir a documentação deste ecrã">💡 Porquê?</button>'); fab = $("#aj-fab"); }
  fab.hidden = AJ.doc || TUT.on;
  draw();
};

/* ───────── Eventos extra ───────── */
document.addEventListener("input", e => { if (e.target.id == "aj-q") { AJ.q = e.target.value; $("#aj-list").innerHTML = lista(); } });
document.addEventListener("change", e => {
  const t = e.target; if (!t.dataset || t.dataset.aj != "lido") return;
  const s = new Set(ST.lidos); t.checked ? s.add(t.dataset.id) : s.delete(t.dataset.id); ST.lidos = [...s]; gravar();
  $("#aj-prog").innerHTML = progresso();
  const tg = t.closest(".aj-t").querySelector("summary .tag"); if (tg) tg.remove();
  if (t.checked) t.closest(".aj-t").querySelector("summary").insertAdjacentHTML("beforeend", '<span class="tag ok">✓ estudado</span>');
});
$("#d").addEventListener("close", () => { if (TUT.on) draw(); });
document.addEventListener("keydown", e => {
  if (!TUT.on || $("#d").open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key == "ArrowRight") { e.preventDefault(); ir(TUT.i + 1); }
  else if (e.key == "ArrowLeft") { e.preventDefault(); ir(TUT.i - 1); }
  else if (e.key == "Escape") { fimTut(false); }
});

/* ───────── Estilos ───────── */
const css = document.createElement("style");
css.textContent = `
[hidden]{display:none!important}
#tut{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom,0px));width:min(560px,calc(100% - 20px));z-index:15;background:var(--card);color:var(--fg);border:2px solid var(--ac);border-radius:14px;padding:12px 14px;box-shadow:0 8px 30px #0006;max-height:58vh;overflow:auto}
#tut.top{bottom:auto;top:calc(8px + env(safe-area-inset-top,0px))}
#tut h3{margin:8px 0 4px;font-size:1.05rem}.tut-x{margin:0 0 8px}.tut-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}
#tut .tb{margin:10px 0 0}#tut .tb .grow{flex:1 1 0;min-width:0}#v,.aj-t{scroll-margin-top:135px}#tut .btn:disabled{opacity:.45;cursor:default}
#tut-spot{position:fixed;z-index:14;pointer-events:none;border-radius:12px;box-shadow:0 0 0 9999px #000a;outline:3px solid var(--ac);outline-offset:0;transition:left .2s,top .2s,width .2s,height .2s}
.aj-box{margin:8px 0;padding:8px 12px;border:1px solid var(--bd);border-left:4px solid var(--wa);border-radius:10px;background:var(--wabg);color:var(--fg)}
.aj-box summary{font-weight:700}.aj-box p{margin:6px 0}.aj-box.open{margin-top:8px}
#aj-fab{position:fixed;right:12px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:8;border-radius:99px;padding:10px 16px;box-shadow:0 4px 14px #0004}
.aj-big{display:flex;gap:12px;align-items:center;width:100%;text-align:left;margin:8px 0;padding:12px;border:1px solid var(--bd);border-radius:12px;background:var(--bg);color:var(--fg);font:inherit;cursor:pointer}
.aj-big:hover{border-color:var(--ac)}.aj-big b{display:block;font-family:Archivo,system-ui,sans-serif}.aj-big small{display:block;color:var(--mu)}.aj-bi{font-size:1.6rem;width:2.2rem;text-align:center}
.aj-head h2{font-size:1.25rem}.aj-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.aj-chips .chip[aria-pressed=true]{background:var(--ac);color:var(--acfg);border-color:var(--ac)}
.aj-t summary{display:flex;gap:10px;align-items:center}.aj-ic{font-size:1.4rem}.aj-tt{flex:1}.aj-tt b{display:block;font-family:Archivo,system-ui,sans-serif}.aj-tt small{color:var(--mu)}
.aj-t h4{margin:12px 0 4px;font-family:Archivo,system-ui,sans-serif;font-size:.9rem;color:var(--mu);text-transform:uppercase;letter-spacing:.03em}
.aj-t ul{margin:4px 0;padding-left:20px}.aj-t li{margin:3px 0}.aj-res{font-weight:700;margin:10px 0 0}
.aj-why{margin:12px 0;padding:8px 12px;border-left:4px solid var(--wa);background:var(--wabg);border-radius:8px}.aj-why h4{margin:0 0 2px;color:var(--wa)}.aj-why p{margin:2px 0}
.aj-dec{padding:8px 12px;background:var(--okbg);color:var(--ok);border-radius:8px}.aj-dec b{color:inherit}
.aj-q{margin:8px 0;border:1px dashed var(--bd);border-radius:8px;padding:8px 12px}.aj-q p{margin:6px 0 0;color:var(--ok)}
.aj-ans{margin-top:8px;padding:10px 12px;background:var(--okbg);color:var(--ok);border-radius:8px;font-weight:700}
.aj-tw{overflow-x:auto;margin:8px 0}.aj-tab{border-collapse:collapse;width:100%;font-size:.85rem}.aj-tab th,.aj-tab td{border-bottom:1px solid var(--bd);padding:5px 8px;text-align:left}.aj-tab th{color:var(--mu)}
@media (prefers-reduced-motion:reduce){#tut-spot{transition:none}}
@media print{#tut,#tut-spot,#aj-fab{display:none!important}}`;
document.head.appendChild(css);

/* ───────── Arranque ───────── */
render();
if (!ST.vis) { ST.vis = 1; gravar(); boasVindas(); }
})();
