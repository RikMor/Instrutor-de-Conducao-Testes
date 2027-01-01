/* apresentacoes.js — Os diapositivos e o guião vêm do Firestore (conteudo/m-ap-<id>-NN; o texto é o que cada slide representa).
   "Abrir ecrã do público" abre uma segunda janela só com o diapositivo, sincronizada com esta. */
(function () {
  // Gerado a partir dos PDFs do vault (id = disciplina-número; os slides estão em conteudo/m-ap-<id>-NN).
  var LISTA = [
    {"id": "mec-00", "disc": "Técnica Automóvel (Mecânica)", "num": 0, "titulo": "Mecânica geral (revisão para o exame)", "total": 20},
    {"id": "mec-01", "disc": "Técnica Automóvel (Mecânica)", "num": 1, "titulo": "Enquadramento Legal e Classificação de Veículos", "total": 12, "flash": 22},
    {"id": "mec-02", "disc": "Técnica Automóvel (Mecânica)", "num": 2, "titulo": "Fundamentos de Engenharia Automóvel", "total": 12, "flash": 25},
    {"id": "mec-03", "disc": "Técnica Automóvel (Mecânica)", "num": 3, "titulo": "Painel de Instrumentos e Alertas", "total": 13, "flash": 22},
    {"id": "mec-04", "disc": "Técnica Automóvel (Mecânica)", "num": 4, "titulo": "Cinemática Automóvel e o Tacógrafo", "total": 11, "flash": 18},
    {"id": "mec-05", "disc": "Técnica Automóvel (Mecânica)", "num": 5, "titulo": "Telemática para Veículos Pesados", "total": 11, "flash": 20},
    {"id": "mec-06", "disc": "Técnica Automóvel (Mecânica)", "num": 6, "titulo": "Tacógrafos e Tempos de Condução", "total": 14, "flash": 21},
    {"id": "mec-07", "disc": "Técnica Automóvel (Mecânica)", "num": 7, "titulo": "Segurança Técnica de Veículos Pesados", "total": 12, "flash": 15},
    {"id": "mec-08", "disc": "Técnica Automóvel (Mecânica)", "num": 8, "titulo": "Legislação e Conformidade em Transportes Rodoviários", "total": 12, "flash": 22},
    {"id": "mec-09", "disc": "Técnica Automóvel (Mecânica)", "num": 9, "titulo": "Engenharia de Motores", "total": 10, "flash": 25},
    {"id": "mec-10", "disc": "Técnica Automóvel (Mecânica)", "num": 10, "titulo": "Sistemas de Apoio a Motores Pesados", "total": 10, "flash": 20},
    {"id": "mec-11", "disc": "Técnica Automóvel (Mecânica)", "num": 11, "titulo": "Propulsão e Controlo em Veículos Pesados", "total": 7, "flash": 20},
    {"id": "mec-12", "disc": "Técnica Automóvel (Mecânica)", "num": 12, "titulo": "Transmissão em Veículos Pesados", "total": 11, "flash": 21},
    {"id": "mec-13", "disc": "Técnica Automóvel (Mecânica)", "num": 13, "titulo": "Dinâmica de Veículos Pesados", "total": 11, "flash": 28},
    {"id": "mec-14", "disc": "Técnica Automóvel (Mecânica)", "num": 14, "titulo": "Sistemas de Travagem e Retardadores em Veículos Pesados", "total": 10, "flash": 19},
    {"id": "mec-15", "disc": "Técnica Automóvel (Mecânica)", "num": 15, "titulo": "Sistemas Críticos em Veículos Pesados", "total": 11, "flash": 14},
    {"id": "mec-16", "disc": "Técnica Automóvel (Mecânica)", "num": 16, "titulo": "Condução de Pesados em Condições Adversas", "total": 12, "flash": 22},
    {"id": "mec-17", "disc": "Técnica Automóvel (Mecânica)", "num": 17, "titulo": "Conformidade Ambiental em Veículos Pesados", "total": 9, "flash": 20},
    {"id": "ped-01", "disc": "Métodos de Ensino e Pedagogia", "num": 1, "titulo": "Fundamentos da Pedagogia", "total": 6, "flash": 100},
    {"id": "ped-02", "disc": "Métodos de Ensino e Pedagogia", "num": 2, "titulo": "Engenharia da Aprendizagem", "total": 9, "flash": 107},
    {"id": "ped-03", "disc": "Métodos de Ensino e Pedagogia", "num": 3, "titulo": "O Blueprint do Ensino - Arquitetura Pedagógica e Planificação", "total": 10, "flash": 105},
    {"id": "ped-04", "disc": "Métodos de Ensino e Pedagogia", "num": 4, "titulo": "O Blueprint Pedagógico - Métodos de Ensino e Domínios do Saber", "total": 8, "flash": 132},
    {"id": "ped-05", "disc": "Métodos de Ensino e Pedagogia", "num": 5, "titulo": "O Circuito Pedagógico - Engenharia da Condução", "total": 12, "flash": 147},
    {"id": "ped-06", "disc": "Métodos de Ensino e Pedagogia", "num": 6, "titulo": "A Arquitetura da Avaliação Pedagógica", "total": 10, "flash": 150},
    {"id": "psi-00", "disc": "Psicologia na Condução", "num": 0, "titulo": "Psicologia na Condução (resumo geral)", "total": 14},
    {"id": "psi-01", "disc": "Psicologia na Condução", "num": 1, "titulo": "A Psicologia da Função Condução - Do Instinto à Experiência", "total": 12, "flash": 103},
    {"id": "psi-02", "disc": "Psicologia na Condução", "num": 2, "titulo": "A Arquitetura Cognitiva do Condutor", "total": 12, "flash": 116},
    {"id": "psi-03", "disc": "Psicologia na Condução", "num": 3, "titulo": "A Mecânica Cognitiva da Condução", "total": 8, "flash": 114},
    {"id": "psi-04", "disc": "Psicologia na Condução", "num": 4, "titulo": "O Agir na Condução", "total": 10, "flash": 76},
    {"id": "psi-05", "disc": "Psicologia na Condução", "num": 5, "titulo": "O Condutor, o Meio e o Cérebro", "total": 10, "flash": 119},
    {"id": "psi-06", "disc": "Psicologia na Condução", "num": 6, "titulo": "Álcool e a Degradação Visual na Condução", "total": 10, "flash": 119},
    {"id": "psi-07", "disc": "Psicologia na Condução", "num": 7, "titulo": "Dinâmica da Alcoolemia na Condução", "total": 8, "flash": 137},
    {"id": "psi-08", "disc": "Psicologia na Condução", "num": 8, "titulo": "Psicologia do Risco na Condução", "total": 10, "flash": 135},
    {"id": "socorros-01", "disc": "Primeiros Socorros", "num": 1, "titulo": "O Manual Tático do Socorrista", "total": 12},
    {"id": "socorros-02", "disc": "Primeiros Socorros", "num": 2, "titulo": "A Linha de Vida: o Papel do Oxigénio", "total": 15},
    {"id": "socorros-03", "disc": "Primeiros Socorros", "num": 3, "titulo": "A Cadeia de Sobrevivência", "total": 13},
    {"id": "socorros-04", "disc": "Primeiros Socorros", "num": 4, "titulo": "Suporte Básico de Vida: o Protocolo de Emergência", "total": 15},
    {"id": "socorros-05", "disc": "Primeiros Socorros", "num": 5, "titulo": "Protocolos de Atuação em Emergência", "total": 21},
    {"id": "socorros-06", "disc": "Primeiros Socorros", "num": 6, "titulo": "Protocolos de SBV, Feridas e Imobilizações", "total": 21},
    {"id": "socorros-07", "disc": "Primeiros Socorros", "num": 7, "titulo": "Protocolos de Emergência e Suporte Básico de Vida", "total": 7},
    {"id": "socorros-08", "disc": "Primeiros Socorros", "num": 8, "titulo": "Resposta a Emergências e Suporte Básico de Vida", "total": 18},
    {"id": "socorros-09", "disc": "Primeiros Socorros", "num": 9, "titulo": "O Código 09: A Cadeia de Sobrevivência", "total": 14},
    {"id": "socorros-10", "disc": "Primeiros Socorros", "num": 10, "titulo": "Os 10 Críticos nos Primeiros Socorros", "total": 10},
    {"id": "socorros-11", "disc": "Primeiros Socorros", "num": 11, "titulo": "112: O Sistema Nervoso da Sobrevivência", "total": 11},
    {"id": "socorros-12", "disc": "Primeiros Socorros", "num": 12, "titulo": "Os 12 Pilares de Atuação", "total": 12},
    {"id": "socorros-13", "disc": "Primeiros Socorros", "num": 13, "titulo": "Do Suporte Básico à Abordagem de Sistemas", "total": 13},
    {"id": "socorros-14", "disc": "Primeiros Socorros", "num": 14, "titulo": "Protocolos Vitais e Intervenção Rápida", "total": 14},
    {"id": "socorros-15", "disc": "Primeiros Socorros", "num": 15, "titulo": "Suporte Básico de Vida: o Algoritmo de Reanimação", "total": 15},
    {"id": "socorros-16", "disc": "Primeiros Socorros", "num": 16, "titulo": "Suporte de Vida e Estabilização de Vítimas", "total": 16},
    {"id": "socorros-17", "disc": "Primeiros Socorros", "num": 17, "titulo": "Os 17 Tópicos Essenciais", "total": 17},
    {"id": "socorros-18", "disc": "Primeiros Socorros", "num": 18, "titulo": "Guia Completo de Ação", "total": 18},
    {"id": "socorros-19", "disc": "Primeiros Socorros", "num": 19, "titulo": "O Guia Sistémico de Salvamento", "total": 28},
    {"id": "socorros-20", "disc": "Primeiros Socorros", "num": 20, "titulo": "O Kit do Socorrista", "total": 20},
    {"id": "socorros-21", "disc": "Primeiros Socorros", "num": 21, "titulo": "Manual de Primeiros Socorros", "total": 21},
    {"id": "socorros-22", "disc": "Primeiros Socorros", "num": 22, "titulo": "Manual de Primeiros Socorros", "total": 22},
    {"id": "socorros-23", "disc": "Primeiros Socorros", "num": 23, "titulo": "Manual do Socorrista", "total": 23},
    {"id": "socorros-24", "disc": "Primeiros Socorros", "num": 24, "titulo": "Manual Tático de Primeiros Socorros", "total": 24},
    {"id": "socorros-25", "disc": "Primeiros Socorros", "num": 25, "titulo": "Guia de Primeiros Socorros", "total": 25},
    {"id": "socorros-26", "disc": "Primeiros Socorros", "num": 26, "titulo": "Primeiros Socorros Respiratórios", "total": 12},
    {"id": "socorros-27", "disc": "Primeiros Socorros", "num": 27, "titulo": "Desobstrução das Vias Aéreas", "total": 10},
    {"id": "socorros-28", "disc": "Primeiros Socorros", "num": 28, "titulo": "Protocolo de Queimaduras Químicas", "total": 9},
    {"id": "socorros-29", "disc": "Primeiros Socorros", "num": 29, "titulo": "Desobstrução das Vias Aéreas em Lactentes", "total": 8},
    {"id": "socorros-30", "disc": "Primeiros Socorros", "num": 30, "titulo": "Manual Tático de Primeiros Socorros", "total": 30},
    {"id": "socorros-31", "disc": "Primeiros Socorros", "num": 31, "titulo": "Protocolo de Emergência e Primeiros Socorros", "total": 21},
    {"id": "socorros-32", "disc": "Primeiros Socorros", "num": 32, "titulo": "Guia para Picadas e Mordeduras", "total": 10},
    {"id": "codigo-02", "disc": "Código da Estrada", "num": 2, "titulo": "O Fator Humano na Condução", "total": 13},
    {"id": "codigo-03", "disc": "Código da Estrada", "num": 3, "titulo": "Condução Defensiva e Gestão do Risco", "total": 12},
    {"id": "codigo-04", "disc": "Código da Estrada", "num": 4, "titulo": "Segurança Rodoviária", "total": 13},
    {"id": "codigo-05", "disc": "Código da Estrada", "num": 5, "titulo": "Manual de Segurança Rodoviária", "total": 15},
    {"id": "codigo-06", "disc": "Código da Estrada", "num": 6, "titulo": "Guia de Condução Segura", "total": 12},
    {"id": "codigo-07", "disc": "Código da Estrada", "num": 7, "titulo": "Mestria e Segurança Rodoviária", "total": 14},
    {"id": "codigo-08", "disc": "Código da Estrada", "num": 8, "titulo": "O Sistema Dinâmico da Condução", "total": 15},
    {"id": "codigo-09", "disc": "Código da Estrada", "num": 9, "titulo": "Matriz de Segurança Rodoviária", "total": 15},
    {"id": "codigo-10", "disc": "Código da Estrada", "num": 10, "titulo": "Guia Definitivo do Sistema Rodoviário", "total": 10},
    {"id": "codigo-11", "disc": "Código da Estrada", "num": 11, "titulo": "Segurança Rodoviária e Condução Defensiva", "total": 15},
    {"id": "codigo-12", "disc": "Código da Estrada", "num": 12, "titulo": "A Anatomia de um Segundo", "total": 12},
    {"id": "codigo-13", "disc": "Código da Estrada", "num": 13, "titulo": "Segurança Rodoviária e Condução", "total": 13},
    {"id": "codigo-14", "disc": "Código da Estrada", "num": 14, "titulo": "Segurança Rodoviária e Condução Defensiva", "total": 14},
    {"id": "codigo-15", "disc": "Código da Estrada", "num": 15, "titulo": "Guia Essencial de Segurança Rodoviária", "total": 15},
    {"id": "codigo-16", "disc": "Código da Estrada", "num": 16, "titulo": "Roteiro da Teoria da Condução", "total": 14},
    {"id": "codigo-17", "disc": "Código da Estrada", "num": 17, "titulo": "Guia da Condução Segura e Sustentável", "total": 17},
    {"id": "codigo-18", "disc": "Código da Estrada", "num": 18, "titulo": "Guia Definitivo do Condutor", "total": 15},
    {"id": "codigo-19", "disc": "Código da Estrada", "num": 19, "titulo": "Teoria da Condução e Segurança Rodoviária", "total": 15},
    {"id": "codigo-20", "disc": "Código da Estrada", "num": 20, "titulo": "Guia do Código da Estrada", "total": 20},
    {"id": "codigo-21", "disc": "Código da Estrada", "num": 21, "titulo": "Guia Visual de Segurança Rodoviária", "total": 21},
    {"id": "codigo-22", "disc": "Código da Estrada", "num": 22, "titulo": "Guia Visual do Código da Estrada", "total": 22},
    {"id": "codigo-23", "disc": "Código da Estrada", "num": 23, "titulo": "Mestria na Condução", "total": 18},
    {"id": "codigo-24", "disc": "Código da Estrada", "num": 24, "titulo": "Código da Estrada e Condução Defensiva", "total": 24},
    {"id": "codigo-25", "disc": "Código da Estrada", "num": 25, "titulo": "Trânsito e Segurança Rodoviária", "total": 25},
    {"id": "codigo-26", "disc": "Código da Estrada", "num": 26, "titulo": "Segurança Rodoviária e Teoria da Condução", "total": 15},
    {"id": "codigo-27", "disc": "Código da Estrada", "num": 27, "titulo": "Sinalização de Indicação", "total": 15},
    {"id": "codigo-28", "disc": "Código da Estrada", "num": 28, "titulo": "Domínio do Código da Estrada", "total": 28},
    {"id": "codigo-29", "disc": "Código da Estrada", "num": 29, "titulo": "Manual de Segurança Rodoviária", "total": 29},
    {"id": "codigo-30", "disc": "Código da Estrada", "num": 30, "titulo": "O Elemento 30 no Código da Estrada", "total": 9},
    {"id": "codigo-31", "disc": "Código da Estrada", "num": 31, "titulo": "A Anatomia do 31", "total": 12},
    {"id": "codigo-32", "disc": "Código da Estrada", "num": 32, "titulo": "Guia da Condução Defensiva", "total": 10},
    {"id": "codigo-33", "disc": "Código da Estrada", "num": 33, "titulo": "O Fator 33 do Código da Estrada", "total": 15},
    {"id": "codigo-34", "disc": "Código da Estrada", "num": 34, "titulo": "Ecossistema da Condução", "total": 15},
    {"id": "codigo-35", "disc": "Código da Estrada", "num": 35, "titulo": "A Maestria da Condução", "total": 30},
    {"id": "codigo-36", "disc": "Código da Estrada", "num": 36, "titulo": "Guia Definitivo do Código da Estrada", "total": 15},
    {"id": "codigo-37", "disc": "Código da Estrada", "num": 37, "titulo": "Segurança Rodoviária e Condução Defensiva", "total": 15},
    {"id": "codigo-38", "disc": "Código da Estrada", "num": 38, "titulo": "Guia do Código da Estrada", "total": 18},
    {"id": "codigo-39", "disc": "Código da Estrada", "num": 39, "titulo": "Guia Essencial de Segurança Rodoviária", "total": 30},
    {"id": "codigo-40", "disc": "Código da Estrada", "num": 40, "titulo": "Anatomia dos 40 km/h", "total": 10},
    {"id": "codigo-41", "disc": "Código da Estrada", "num": 41, "titulo": "A Gramática da Estrada", "total": 12},
    {"id": "codigo-42", "disc": "Código da Estrada", "num": 42, "titulo": "A Dinâmica do Cruzamento Rodoviário", "total": 10},
    {"id": "codigo-43", "disc": "Código da Estrada", "num": 43, "titulo": "A Anatomia da Ultrapassagem", "total": 12},
    {"id": "codigo-44", "disc": "Código da Estrada", "num": 44, "titulo": "Ultrapassagem Segura", "total": 11},
    {"id": "codigo-45", "disc": "Código da Estrada", "num": 45, "titulo": "Guia Tático de Manobras Rodoviárias", "total": 11},
    {"id": "codigo-46", "disc": "Código da Estrada", "num": 46, "titulo": "Paragem e Estacionamento", "total": 11},
    {"id": "codigo-47", "disc": "Código da Estrada", "num": 47, "titulo": "Manobras e Condução Defensiva", "total": 10},
    {"id": "codigo-48", "disc": "Código da Estrada", "num": 48, "titulo": "Guia de Paragem e Estacionamento", "total": 12},
    {"id": "codigo-49", "disc": "Código da Estrada", "num": 49, "titulo": "Guia da Categoria AM", "total": 10},
    {"id": "codigo-50", "disc": "Código da Estrada", "num": 50, "titulo": "O Código dos 50", "total": 15},
    {"id": "codigo-51", "disc": "Código da Estrada", "num": 51, "titulo": "Manual de Condução e Segurança Rodoviária", "total": 15},
    {"id": "codigo-52", "disc": "Código da Estrada", "num": 52, "titulo": "Guia do Código da Estrada", "total": 13},
    {"id": "codigo-53", "disc": "Código da Estrada", "num": 53, "titulo": "Transporte Seguro de Passageiros e Carga", "total": 9},
    {"id": "codigo-54", "disc": "Código da Estrada", "num": 54, "titulo": "Transporte de Passageiros e Carga", "total": 14},
    {"id": "codigo-55", "disc": "Código da Estrada", "num": 55, "titulo": "Guia do Código da Estrada", "total": 15},
    {"id": "codigo-56", "disc": "Código da Estrada", "num": 56, "titulo": "O Código da Estrada", "total": 30},
    {"id": "codigo-57", "disc": "Código da Estrada", "num": 57, "titulo": "Sistema e Segurança Rodoviária", "total": 20},
    {"id": "codigo-58", "disc": "Código da Estrada", "num": 58, "titulo": "Guia Prático do Código da Estrada", "total": 19},
    {"id": "codigo-59", "disc": "Código da Estrada", "num": 59, "titulo": "Guia do Código da Estrada", "total": 30},
    {"id": "codigo-60", "disc": "Código da Estrada", "num": 60, "titulo": "Guia Definitivo do Código da Estrada", "total": 30},
    {"id": "codigo-61", "disc": "Código da Estrada", "num": 61, "titulo": "Guia de Segurança Rodoviária", "total": 15},
    {"id": "codigo-62", "disc": "Código da Estrada", "num": 62, "titulo": "Ver e Ser Visto", "total": 12},
    {"id": "codigo-63", "disc": "Código da Estrada", "num": 63, "titulo": "Iluminação e Sinalização de Perigo", "total": 9},
    {"id": "codigo-64", "disc": "Código da Estrada", "num": 64, "titulo": "Manual da Condução Segura", "total": 15},
    {"id": "codigo-65", "disc": "Código da Estrada", "num": 65, "titulo": "Manual de Sobrevivência Rodoviária", "total": 15},
    {"id": "codigo-66", "disc": "Código da Estrada", "num": 66, "titulo": "Guia Completo do Condutor", "total": 30},
    {"id": "codigo-67", "disc": "Código da Estrada", "num": 67, "titulo": "Código da Estrada e Segurança Rodoviária", "total": 15},
    {"id": "codigo-68", "disc": "Código da Estrada", "num": 68, "titulo": "Manual do Código da Estrada", "total": 15},
    {"id": "codigo-70", "disc": "Código da Estrada", "num": 70, "titulo": "Guia Completo de Segurança Rodoviária", "total": 15},
    {"id": "codigo-71", "disc": "Código da Estrada", "num": 71, "titulo": "A Ciência da Segurança Rodoviária", "total": 12},
    {"id": "codigo-72", "disc": "Código da Estrada", "num": 72, "titulo": "O Fator Humano ao Volante", "total": 10},
    {"id": "codigo-73", "disc": "Código da Estrada", "num": 73, "titulo": "Guia de Segurança Rodoviária", "total": 15},
    {"id": "codigo-74", "disc": "Código da Estrada", "num": 74, "titulo": "A Mente ao Volante", "total": 14}
  ];
  var DESC_CODIGO = {"2": "O fator humano: reação, personalidade e condução defensiva.", "3": "A função da condução e a gestão do risco.", "4": "O sistema de circulação e a prevenção de acidentes.", "5": "Fator humano, regras de trânsito e sinalização.", "6": "Regras de trânsito, manobras e condução segura.", "7": "O sistema de circulação e o controlo do condutor.", "8": "Teoria, segurança e fator humano.", "9": "Princípios, psicologia do condutor e sinalização.", "10": "Condução, segurança e atitude ao volante.", "11": "A interação entre o condutor, o veículo e a via.", "12": "Tempo de reação e distâncias de segurança.", "13": "A tarefa da condução: comportamento e regras.", "14": "Segurança, regras e comportamento.", "15": "Teoria da condução: regras, sinalização e civismo.", "16": "O roteiro da teoria da condução.", "17": "O sistema rodoviário e a condução segura.", "18": "Fator humano, sinalização e manobras.", "19": "Guia de estudo de teoria da condução.", "20": "Do fator humano à sinalização.", "21": "Segurança rodoviária e teoria da condução.", "22": "Segurança, sinalização e mobilidade sustentável.", "23": "Guia de segurança e Código da Estrada.", "24": "Formação, segurança e regras essenciais.", "25": "Psicologia do condutor, sinalização e mobilidade.", "26": "Princípios, comportamento e sinalização.", "27": "Os sinais de indicação.", "28": "A velocidade e a segurança rodoviária.", "29": "Navegação segura, cedência e sinalização.", "30": "Congestionamento, distâncias, velocidade e cedência.", "31": "Obstruções na via: prevenir, reagir e sinalizar.", "32": "Condução defensiva e cedência de passagem.", "33": "Condutor, vias estreitas, manobras e sinais.", "34": "Segurança, regras e comportamento na via.", "35": "O condutor, a partilha da via, as manobras e a sinalização.", "36": "Princípios de trânsito, velocidade e manobras.", "37": "O sistema de circulação e a psicologia da condução.", "38": "Guia visual de sinais, manobras e velocidade.", "39": "Princípios gerais, sinalização e manobras.", "40": "O limite de 40 km/h e o que implica.", "41": "Marcas rodoviárias e ultrapassagem.", "42": "O cruzamento de veículos.", "43": "A ultrapassagem: regras, física e segurança.", "44": "A ultrapassagem passo a passo.", "45": "Mudança de direção, inversão e marcha atrás.", "46": "As regras de paragem e estacionamento.", "47": "A marcha atrás e a condução defensiva.", "48": "Paragem, estacionamento e respetiva sinalização.", "49": "Ciclomotores e quadriciclos ligeiros (categoria AM).", "50": "Veículos de 50 cm³, 50 km/h e 50 metros.", "51": "Condutor, veículo e via.", "52": "Comportamento, veículo, via e estacionamento.", "53": "Transporte de passageiros e de carga.", "54": "Lotação, crianças, carga e reboques.", "55": "Segurança rodoviária e transporte de crianças.", "56": "Guia integral: condutor, veículo, via e responsabilidade.", "57": "Do fator humano à sinalização e responsabilidade.", "58": "Guia prático de segurança, veículos e conduta.", "59": "Segurança, condução e responsabilidade legal.", "60": "Guia geral de segurança rodoviária.", "61": "Como evitar acidentes e controlar o risco.", "62": "Ver e ser visto: posição e luzes.", "63": "Iluminação em veículos de duas e três rodas.", "64": "O condutor, a habilitação e a segurança.", "65": "O ciclo de vida do condutor e a sobrevivência na estrada.", "66": "Condutor, veículo, via, condução e responsabilidade.", "67": "Guia geral de trânsito e segurança.", "68": "Condutor, veículo, via e lei.", "70": "Segurança rodoviária, com o caso dos 70 km/h.", "71": "Substâncias, equipamentos e perceção do risco.", "72": "O fator humano perante o imprevisto.", "73": "Guia essencial de trânsito e segurança.", "74": "Previsão, decisão e avaliação do risco."};
  var MODULOS = [["Perfil do Condutor", 2, 4], ["Comportamento Cívico e Segurança Rodoviária", 5, 10], ["A Condução", 11, 14], ["Mobilidade Sustentável", 15, 15], ["Princípios Gerais de Trânsito e de Segurança Rodoviária", 16, 46], ["O Condutor e o seu Estado Físico e Psicológico", 47, 50], ["O Condutor e o Veículo", 51, 60], ["O Condutor e os Outros Utentes da Via", 61, 61], ["O Condutor, a Via e Outros Fatores Externos", 62, 63], ["Diversos - Habilitação Legal para Conduzir e Responsabilidade", 64, 70], ["Módulo Complementar Teórico-Prático", 71, 74]]; // [nome, primeira aula, última aula]
  LISTA.forEach(function (a) { if (a.id.indexOf('codigo-') === 0) a.desc = DESC_CODIGO[a.num]; });
  var main = document.querySelector('#main');
  var publico = /[?&]publico=1/.test(location.search);
  var canal = new BroadcastChannel('apresentacao');
  var ap = null, i = 0, inicio = 0;
  if (publico) document.body.classList.add('publico');
  // Dentro da janela dos testes (apresentacoes.html?embed=1, aberta pelo botão "🎞️ Apresentação") esconde o cabeçalho.
  if (/[?&]embed=1/.test(location.search)) document.body.classList.add('embed');

  var dados = function (n) { return window.DADOS.modulo('ap-' + ap.id + '-' + String(n + 1).padStart(2, '0')); };
  var $ = function (s) { return main.querySelector(s); };

  var CLASSE = { mec: 'd-mec', ped: 'd-ped', psi: 'd-psi', socorros: 'd-mec', codigo: 'd-codigo' };
  var NOME_CURTO = { mec: 'Mecânica', ped: 'Pedagogia', psi: 'Psicologia', socorros: 'Primeiros Socorros', codigo: 'Código da Estrada' }; // ordem dos cartões
  var disc = null, pesquisa = ''; // disc = disciplina aberta (mec, ped, psi) ou null no ecrã das disciplinas
  var prefixo = function (a) { return a.id.split('-')[0]; };
  var texto = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var DESCRICAO = {
    mec: 'Veículos pesados, motores, tacógrafos, travagem, legislação de transportes e conformidade ambiental.',
    ped: 'Fundamentos da pedagogia, aprendizagem, planificação, métodos de ensino e avaliação.',
    psi: 'Perceção, decisão e comportamento do condutor, álcool, fadiga e psicologia do risco.',
    socorros: 'Suporte básico de vida, cadeia de sobrevivência, 112 e atuação em emergências.',
    codigo: 'Princípios de trânsito, sinalização, manobras, segurança rodoviária, condutor, veículo e habilitação legal.'
  };
  // Texto de um slide: "Título\n\ncorpo" -> título a negrito e corpo por baixo.
  var formatar = function (n) {
    var k = String(n).indexOf('\n\n');
    return k < 0 ? texto(n) : '<b>' + texto(n.slice(0, k)) + '</b>' + texto(n.slice(k + 2));
  };
  // Ligação "Onde fica no manual": usa a procura do manual (rota achar), com o título do slide e a explicação,
  // e abre a nota do manual mais parecida com a frase destacada (botão tratado por js/ver-manual.js).
  // Onde procurar no manual: só os módulos e os resumos de aulas da disciplina da apresentação.
  var ONDE_PROCURAR = { mec: 'mecanica,aulas', ped: 'pedagogia,aulas', psi: 'psicologia,aulas', codigo: 'transito,aulas' };
  var ondeNoManual = function (n) {
    var k = String(n).indexOf('\n\n'), tit = k < 0 ? '' : n.slice(0, k), corpo = k < 0 ? String(n) : n.slice(k + 2);
    if (tit === 'Título') tit = ap.titulo;
    var u = function (c, v) { return c + '=' + encodeURIComponent(v); };
    return 'achar?' + [u('p', ap.titulo), u('r', tit), u('e', corpo.slice(0, 400)), u('m', ONDE_PROCURAR[prefixo(ap)]), u('d', ap.disc)].join('&');
  };
  var botaoManual = function (n, id) {
    return '<button type="button" class="btn vm-btn"' + (id ? ' id="' + id + '"' : '') + ' data-vm="' + texto(ondeNoManual(n)) + '">📖 Onde fica no manual</button>';
  };
  var daDisc = function (d) { return LISTA.filter(function (a) { return prefixo(a) === d; }); };

  // Passo 1: cartões das disciplinas. Passo 2: as apresentações da disciplina escolhida.
  var soFlash = /[?&]flashcards=1/.test(location.search);

  function lista() {
    ap = null;
    guardar(); // saiu da apresentação: apaga o que estava guardado
    fecharSlide();
    main.className = '';
    var slides = LISTA.reduce(function (t, a) { return t + a.total; }, 0);
    if (!disc) {
      main.innerHTML = '<div class="ap-topo"><div><h1>' + (soFlash ? 'Flashcards' : 'Apresentações') + '</h1><p>Escolhe a disciplina e depois a apresentação.</p></div>' +
        '<div class="ap-num"><div><b>' + LISTA.length + '</b><span>apresentações</span></div><div><b>' + slides + '</b><span>diapositivos</span></div></div></div>' +
        '<div class="ap-disciplinas">' + Object.keys(NOME_CURTO).filter(function (d) { return !soFlash || daDisc(d).some(function (a) { return a.flash; }); }).map(function (d) {
          var itens = daDisc(d), total = itens.reduce(function (t, a) { return t + a.total; }, 0);
          return '<button type="button" class="ap-disc ' + CLASSE[d] + '" data-d="' + d + '"><span class="ap-disc-n">' + itens.length + '</span>' +
            '<h2>' + texto(itens[0].disc) + '</h2><p>' + DESCRICAO[d] + '</p>' +
            '<span class="ap-meta"><span>' + itens.length + ' apresentações · ' + total + ' diapositivos</span><span class="ap-ver">Escolher →</span></span></button>';
        }).join('') + '</div>';
      main.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { disc = b.dataset.d; pesquisa = ''; lista(); scrollTo(0, 0); }; });
      return;
    }
    var itens = daDisc(disc);
    main.className = CLASSE[disc];
    main.innerHTML = '<div class="cabeca"><button class="btn voltar" id="voltar">← Disciplinas</button>' +
      '<div class="tit"><small>Disciplina</small><h1>' + texto(itens[0].disc) + '</h1></div>' +
      '<input class="ap-pesq" id="pesq" type="search" placeholder="Procurar apresentação…" aria-label="Procurar apresentação"></div>' +
      '<div class="ap-grelha" id="grupos"></div>';
    $('#voltar').onclick = function () { disc = null; lista(); scrollTo(0, 0); };
    $('#pesq').oninput = function () { pesquisa = this.value; grupos(); };
    grupos();
  }

  function grupos() {
    var q = pesquisa.trim().toLowerCase();
    var itens = daDisc(disc).filter(function (a) { if (soFlash && !a.flash) return false;
      return !q || (a.titulo + ' ' + a.num).toLowerCase().indexOf(q) >= 0; });
    var cartao = function (a) {
      return '<button type="button" class="ap-card" data-id="' + a.id + '"><span class="ap-n">' + a.num + '</span><h3>' + texto(a.titulo) + '</h3>' +
        '<span class="ap-meta"><span>' + a.total + ' diapositivos' + (a.flash ? ' · ' + a.flash + ' flashcards' : '') + (daAp(a.id).length ? ' · ' + daAp(a.id).length + ' perguntas' : '') + '</span><span class="ap-ver">Abrir →</span></span></button>';
    };
    var html = disc !== 'codigo' ? itens.map(cartao).join('') : MODULOS.map(function (m, k) {
      var dele = itens.filter(function (a) { return a.num >= m[1] && a.num <= m[2]; });
      if (!dele.length) return '';
      return '<details class="ap-mod"' + (q ? ' open' : '') + '><summary>' + (k + 1) + '. ' + texto(m[0]) + ' <small>(' + dele.length + ')</small></summary>' + dele.map(cartao).join('') + '</details>';
    }).join('');
    $('#grupos').innerHTML = html || '<p class="ap-vazio">Nenhuma apresentação encontrada.</p>';
    var primeiro = $('#grupos details');
    if (primeiro) primeiro.open = true;
    destaque(itens);
  }

  // Lista à esquerda, pré-visualização da apresentação escolhida à direita (desenho 3B).
  function destaque(itens) {
    var g = $('#grupos'), cartoes = g.querySelectorAll('[data-id]');
    if (!cartoes.length) return;
    var lado = document.createElement('div'), col = document.createElement('div');
    col.className = 'ap-col';
    Array.from(g.children).forEach(function (c) { col.appendChild(c); });
    lado.className = 'ap-previa';
    g.append(col, lado);
    function ver(a, c) {
      cartoes.forEach(function (x) { x.setAttribute('aria-pressed', x === c); });
      lado.innerHTML = '<div class="ap-img"><img alt=""></div><h2>' + texto(a.titulo) + '</h2>' + (a.desc ? '<p>' + texto(a.desc) + '</p>' : '') + '<p>' + a.total + ' diapositivos</p><button type="button" class="btn p">' + (soFlash ? 'Ver flashcards' : 'Ver apresentação') + '</button>';
      var img = lado.querySelector('img');
      window.DADOS.modulo('ap-' + a.id + '-01').then(function (d) { img.src = 'data:image/webp;base64,' + d.img; }, function () {});
      lado.querySelector('button').onclick = function () { abrir(a.id, 0); if (soFlash) flash(true); };
    }
    cartoes.forEach(function (c, i) { c.onclick = function () { ver(itens[i], c); }; });
    ver(itens[0], cartoes[0]);
  }

  function abrir(id, n) {
    ap = LISTA.find(function (a) { return a.id === id; });
    if (!ap) return lista();
    inicio = Date.now();
    main.className = CLASSE[prefixo(ap)];
    main.innerHTML = '<div class="cabeca so-orador"><button class="btn voltar" id="sair">← Apresentações</button>' +
      '<div class="tit"><small>' + texto(ap.disc) + ' · Apresentação ' + ap.num + '</small><h1>' + texto(ap.titulo) + '</h1></div></div>' +
      '<div class="visor"><div><div class="palco"><img alt=""></div><div class="progresso"><i id="prog"></i></div>' +
      '<div class="barra so-orador"><button class="btn" id="ant">← Anterior</button><button class="btn p" id="seg">Seguinte →</button>' +
      '<strong id="num"></strong><span id="tempo">0:00</span><span class="sep"></span>' +
      '<button class="btn" id="cheio">Ecrã inteiro</button><button class="btn" id="janela">Ecrã do público</button>' +
      '<button class="btn" id="paginas">Ver em páginas</button>' +
      (ap.flash ? '<button class="btn" id="flashbt">Flashcards</button>' : '') +
      (daAp(ap.id).length ? '<button class="btn" id="pratbt">Perguntas dos testes (' + daAp(ap.id).length + ')</button><button class="btn" id="slidebt">🎞️ Ver slide</button><button class="btn" id="mistbt">Baralhar</button>' : '') + '</div></div>' +
      '<aside class="lateral so-orador"><div class="painel"><h2>O que representa</h2><p class="guiao" id="guiao"></p><p class="onde" id="onde" hidden></p></div>' +
      '<div class="painel detalhe"><h2>A seguir</h2><img class="seguinte" id="prox" alt="Diapositivo seguinte"><div class="fim" id="fim" hidden>Último diapositivo.</div></div></aside></div>' +
      '<div class="vista" id="vista" hidden></div><div class="flash" id="flash" hidden></div><div class="pratica" id="pratica" hidden></div>';
    $('.palco').onclick = function () { ir(i + 1); };
    if (!publico) {
      $('#ant').onclick = function () { ir(i - 1); };
      $('#seg').onclick = function () { ir(i + 1); };
      $('#cheio').onclick = function () { $('.palco').requestFullscreen(); };
      $('#janela').onclick = function () { window.open('apresentacoes.html?publico=1&ap=' + ap.id + '&n=' + i, 'publico'); };
      $('#paginas').onclick = function () { paginas(!main.classList.contains('modo-paginas')); };
      if (ap.flash) $('#flashbt').onclick = function () { flash(!main.classList.contains('modo-flash')); };
      if ($('#pratbt')) $('#pratbt').onclick = function () { pratica(!main.classList.contains('modo-pratica')); };
      // Ver slide e Baralhar ficam na barra (só aparecem no modo das perguntas)
      if ($('#slidebt')) $('#slidebt').onclick = function () { var it = pr.lista[pr.i]; verSlide((it && pr.i < pr.lista.length && it.n) || pr.slide || 1); };
      if ($('#mistbt')) $('#mistbt').onclick = function () { recomecarPr(doFiltro(), true); };
      $('#sair').onclick = function () { disc = prefixo(ap); lista(); };
    }
    ir(n);
  }

  // ---------- Perguntas dos testes ligadas a esta apresentação ----------
  // As ligações vêm de js/apresentacoes-refs.js (VerManual.apRefs); as perguntas, de window.QS (Firestore).
  var porAp = null;
  var indice = function () {
    if (porAp) return porAp;
    porAp = {};
    var VM = window.VerManual, vistas = {};
    (window.QS || []).forEach(function (q) {
      if (!VM || q.a < 0) return;
      var k = VM.chave(q);
      VM.apRefs(q).forEach(function (r) {
        if (vistas[r[0] + k]) return; // a mesma pergunta em vários testes conta uma vez
        vistas[r[0] + k] = 1;
        (porAp[r[0]] = porAp[r[0]] || []).push({ q: q, n: r[1] });
      });
    });
    Object.keys(porAp).forEach(function (k) {
      porAp[k].sort(function (a, b) { return (a.n || 999) - (b.n || 999) || a.q.id - b.q.id; });
    });
    return porAp;
  };
  var daAp = function (id) { return indice()[id] || []; };

  // sel = opção marcada mas ainda não confirmada; resp = opção confirmada; apId = apresentação a que o teste pertence
  var pr = { apId: null, todas: [], lista: [], i: 0, sel: null, resp: null, certas: 0, erradas: [], so: 0, slide: 0 }; // so = só as do diapositivo nº so (0 = todas)
  var LETRA = function (k) { return String.fromCharCode(97 + k); };

  function pratica(ligar) {
    if (ligar && main.classList.contains('modo-flash')) flash(false);
    if (ligar && main.classList.contains('modo-paginas')) paginas(false);
    main.classList.toggle('modo-pratica', ligar);
    $('#pratbt').textContent = ligar ? '← Voltar à apresentação' : 'Perguntas dos testes (' + daAp(ap.id).length + ')';
    var p = $('#pratica');
    p.hidden = !ligar;
    if (!ligar) { guardar(); return fecharSlide(); } // o teste fica guardado: ao voltar às perguntas continuas onde estavas
    pr.slide = i + 1; // o diapositivo em que estava
    if (pr.apId === ap.id) mostrarPr(); // mesma apresentação: continua o teste
    else {
      pr.apId = ap.id;
      pr.todas = daAp(ap.id);
      pr.so = 0;
      recomecarPr(pr.todas, false);
    }
    guardar();
    p.scrollIntoView({ block: 'start' });
  }

  // ---------- Guardar o sítio onde estavas (para não perder o teste se a página recarregar) ----------
  // Fica no localStorage: apresentação aberta, diapositivo e, se estavas nas perguntas, o teste todo
  // (perguntas, ordem das opções, resposta marcada/confirmada, certas e erradas). Não se guarda no ecrã do público nem na janela embebida.
  var CHAVE = 'estado_apresentacao', SEM_ESTADO = publico || /[?&]embed=1/.test(location.search);
  function guardar() {
    if (SEM_ESTADO) return;
    try {
      if (!ap) return localStorage.removeItem(CHAVE);
      var s = { g: Date.now(), apId: ap.id, i: i, pratica: main.classList.contains('modo-pratica'), flash: main.classList.contains('modo-flash'), dec: Date.now() - inicio };
      if (fcApId === ap.id && baralho.length && todas.length) {
        var ix = function (l) { return l.map(function (c) { return todas.indexOf(c); }); };
        s.fc = { filtro: filtro, baralho: ix(baralho), pos: pos, virada: virada, certas: certas, falhadas: ix(falhadas) };
      }
      if (pr.apId === ap.id && pr.lista.length) {
        var ids = function (l) { return l.map(function (x) { return x.q.id; }); };
        s.pr = { lista: pr.lista.map(function (x) { return [x.q.id, x.ord]; }), i: pr.i, sel: pr.sel, resp: pr.resp, certas: pr.certas,
          erradas: ids(pr.erradas), so: pr.so };
      }
      localStorage.setItem(CHAVE, JSON.stringify(s));
    } catch (e) {}
  }
  function restaurar() {
    var s;
    try { s = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) {}
    if (SEM_ESTADO || !s || Date.now() - s.g > 12 * 3600 * 1000 || !LISTA.some(function (a) { return a.id === s.apId; })) return false;
    var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
    var recarga = nav.type === 'reload' || nav.type === 'back_forward';
    var aMeio = (s.pratica && s.pr && s.pr.i < s.pr.lista.length) || (s.flash && s.fc && s.fc.pos < s.fc.baralho.length); // teste das perguntas ou flashcards por acabar
    if (!recarga && !aMeio) return false; // ao entrar de novo pelo menu só se retoma um teste a meio
    if (s.flash && !recarga) return false; // entrar pelo menu abre as apresentações, nunca os flashcards
    abrir(s.apId, s.i || 0);
    if (s.dec > 0) inicio = Date.now() - s.dec; // o cronómetro continua de onde estava
    if (s.flash && s.fc && ap.flash) {
      carregarFlash().then(function () {
        todas = window.FLASHCARDS[ap.id];
        var de = function (l) { return l.map(function (k) { return todas[k]; }).filter(Boolean); };
        filtro = s.fc.filtro; baralho = de(s.fc.baralho); pos = s.fc.pos; virada = s.fc.virada; certas = s.fc.certas; falhadas = de(s.fc.falhadas);
        fcApId = ap.id;
        if (baralho.length) flash(true);
      }, function () {});
    }
    if (s.pratica && s.pr) {
      var todas = daAp(s.apId), porId = {};
      todas.forEach(function (x) { porId[x.q.id] = x; });
      var lista = s.pr.lista.map(function (x) { var it = porId[x[0]]; if (it) it.ord = x[1]; return it; });
      if (lista.indexOf(undefined) < 0) {
        pr.apId = s.apId; pr.todas = todas; pr.lista = lista; pr.i = s.pr.i; pr.sel = s.pr.sel; pr.resp = s.pr.resp;
        pr.certas = s.pr.certas; pr.so = s.pr.so || 0;
        pr.erradas = s.pr.erradas.map(function (id) { return porId[id]; }).filter(Boolean);
        pratica(true);
      }
    }
    return true;
  }

  // Ordem das opções de uma pergunta (it.ord[posição] = índice original). Baralha-se de cada vez que o teste recomeça.
  // Fica na ordem original quando as opções dependem da posição ("todas as anteriores", "a e b"...) ou a explicação cita letras.
  var DEPENDE = /anterior|todas as|todos os|nenhuma|nenhum d|ambas|ambos|acima|abaixo|\b[a-d]\)? e [a-d]\b/i;
  var ordem = function (it) {
    if (it.ord) return it.ord;
    var q = it.q, ord = q.o.map(function (o, k) { return k; });
    if (!q.o.some(function (o) { return DEPENDE.test(o); }) && !/\b[a-d]\)/i.test(q.e || '')) ord = baralhar(ord);
    return (it.ord = ord);
  };
  function recomecarPr(lista, misturar) {
    lista.forEach(function (x) { x.ord = null; });
    pr.lista = misturar ? baralhar(lista) : lista.slice();
    pr.i = 0; pr.sel = null; pr.resp = null; pr.certas = 0; pr.erradas = [];
    mostrarPr();
  }
  var doFiltro = function () { return pr.so ? pr.todas.filter(function (x) { return x.n === pr.so; }) : pr.todas; };

  function mostrarPr() {
    guardar();
    var el = $('#pratica'), T = window.TESTS || [];
    var nSlide = pr.slide ? pr.todas.filter(function (x) { return x.n === pr.slide; }).length : 0;
    var chip = function (v, txt) { return '<button type="button" class="chip" data-so="' + v + '" aria-pressed="' + (pr.so === v) + '">' + txt + '</button>'; };
    var nDe = function (s) { return pr.todas.filter(function (x) { return x.n === s; }).length; };
    var html = '<div class="fc-topo"><div class="ap-chips">' + chip(0, 'Todas · ' + pr.todas.length) +
      (nSlide ? chip(pr.slide, 'Diapositivo ' + pr.slide + ' · ' + nSlide) : '') +
      (pr.so && pr.so !== pr.slide ? chip(pr.so, 'Diapositivo ' + pr.so + ' · ' + nDe(pr.so)) : '') + '</div></div>';
    if (!pr.lista.length) {
      html += '<p class="fc-msg">Não há perguntas dos testes ligadas a este diapositivo.</p>';
    } else if (pr.i >= pr.lista.length) {
      html += '<div class="fc-fim"><h2>Terminaste!</h2><p>Acertaste <b>' + pr.certas + '</b> de <b>' + pr.lista.length + '</b> perguntas.</p><div class="fc-acoes">' +
        (pr.erradas.length ? '<button type="button" class="btn p" id="pr-erradas">Repetir as ' + pr.erradas.length + ' que errei</button>' : '') +
        '<button type="button" class="btn" id="pr-recomecar">Recomeçar</button></div></div>';
    } else {
      var it = pr.lista[pr.i], q = it.q, r = pr.resp, ultima = pr.i === pr.lista.length - 1;
      html += '<div class="fc-prog"><i style="width:' + (pr.i / pr.lista.length * 100) + '%"></i></div><div class="pr-carta"><small>Pergunta ' + (pr.i + 1) + ' / ' + pr.lista.length + ' · ' + texto(q.s) +
        (T[q.t[0]] ? ' · ' + texto(T[q.t[0]].n) : '') + (it.n ? ' · diapositivo ' + it.n : '') + '</small><p class="fc-q">' + texto(q.q) + '</p>' +
        ordem(it).map(function (k, j) {
          var o = q.o[k], cl = r == null ? (pr.sel === k ? ' sel' : '') : k === q.a ? ' ok' : k === r ? ' ko' : '';
          return '<button type="button" class="pr-opt' + cl + '" data-k="' + k + '"' + (r == null ? ' aria-pressed="' + (pr.sel === k) + '"' : ' disabled') + '><b>' + LETRA(j) + ')</b> ' + texto(o) + '</button>';
        }).join('');
      if (r == null) {
        html += '<div class="fc-acoes"><button type="button" class="btn p" id="pr-conf"' + (pr.sel == null ? ' disabled' : '') + '>Confirmar resposta</button></div>';
      } else {
        html += '<div class="pr-ex"><b>' + (r === q.a ? 'Certo!' : 'Errado.') + ' Resposta certa: ' + LETRA(ordem(it).indexOf(q.a)) + ')</b>' + (q.u ? ' <span class="pr-nc">resposta não confirmada</span>' : '') + (q.e || '') +
          '<div class="pr-lig">' + window.VerManual.btnManual(q) + (it.n ? ' <button type="button" class="vm-btn vm-ap-btn" data-sl="' + it.n + '">🎞️ Ver o diapositivo ' + it.n + '</button>' : '') + '</div></div>' +
          '<div class="fc-acoes"><button type="button" class="btn p" id="pr-seg">' + (ultima ? 'Ver resultado' : 'Seguinte →') + '</button></div>';
      }
      html += '</div>';
    }
    el.innerHTML = html;

    el.querySelectorAll('[data-so]').forEach(function (b) { b.onclick = function () { pr.so = Number(b.dataset.so); recomecarPr(doFiltro(), false); }; });
    // Clicar numa opção só a marca (pode mudar); a resposta conta quando carregas em "Confirmar resposta".
    el.querySelectorAll('.pr-opt').forEach(function (b) {
      b.onclick = function () {
        if (pr.resp != null) return;
        pr.sel = Number(b.dataset.k);
        mostrarPr();
      };
    });
    el.querySelectorAll('[data-sl]').forEach(function (b) { b.onclick = function () { verSlide(Number(b.dataset.sl)); }; });
    var clique = function (id, fn) { var b = el.querySelector(id); if (b) b.onclick = fn; };
    clique('#pr-conf', function () {
      if (pr.sel == null || pr.resp != null) return;
      var q = pr.lista[pr.i].q;
      pr.resp = pr.sel;
      if (pr.resp === q.a) pr.certas++; else pr.erradas.push(pr.lista[pr.i]);
      mostrarPr();
    });
    clique('#pr-seg', function () { pr.i++; pr.sel = null; pr.resp = null; mostrarPr(); el.scrollIntoView({ block: 'start' }); });
    clique('#pr-recomecar', function () { recomecarPr(doFiltro(), false); });
    clique('#pr-erradas', function () { recomecarPr(pr.erradas, true); });
  }

  // ---------- Janela com o diapositivo (por cima do teste, sem o interromper) ----------
  var pop = null, pn = 0; // pn = diapositivo mostrado (0 = o primeiro)
  function verSlide(n) { // n = nº do diapositivo (1, 2, ...)
    if (!pop) {
      pop = document.createElement('div');
      pop.className = 'slide-pop';
      pop.innerHTML = '<div class="sp-dlg" role="dialog" aria-modal="true" aria-label="Diapositivo">' +
        '<div class="sp-h"><b id="sp-tit"></b><button type="button" class="btn" id="sp-x">Fechar</button></div>' +
        '<div class="sp-img"><img id="sp-img" alt=""></div>' +
        '<div class="sp-bar"><button type="button" class="btn" id="sp-ant">← Anterior</button><strong id="sp-num"></strong><button type="button" class="btn" id="sp-seg">Seguinte →</button></div></div>';
      document.body.appendChild(pop);
      pop.onclick = function (e) { if (e.target === pop) fecharSlide(); };
      pop.querySelector('#sp-x').onclick = fecharSlide;
      pop.querySelector('#sp-ant').onclick = function () { mostrarSlide(pn - 1); };
      pop.querySelector('#sp-seg').onclick = function () { mostrarSlide(pn + 1); };
    }
    pop.hidden = false;
    document.body.classList.add('sp-aberto');
    mostrarSlide((Number(n) || 1) - 1);
    pop.querySelector('#sp-x').focus();
  }
  function mostrarSlide(k) {
    pn = Math.max(0, Math.min(ap.total - 1, k));
    var atual = pn, img = pop.querySelector('#sp-img');
    pop.querySelector('#sp-tit').textContent = ap.titulo;
    pop.querySelector('#sp-num').textContent = (pn + 1) + ' / ' + ap.total;
    pop.querySelector('#sp-ant').disabled = pn === 0;
    pop.querySelector('#sp-seg').disabled = pn === ap.total - 1;
    img.removeAttribute('src');
    img.alt = 'A carregar…';
    dados(pn).then(function (d) {
      if (atual !== pn) return;
      img.src = 'data:image/webp;base64,' + d.img;
      img.alt = 'Diapositivo ' + (pn + 1);
    }, function () { if (atual === pn) img.alt = 'Não foi possível carregar este diapositivo.'; });
  }
  function fecharSlide() {
    if (pop) pop.hidden = true;
    document.body.classList.remove('sp-aberto');
  }

  // ---------- Flashcards ----------
  // As cartas vêm do Firestore (carregadas só quando se abre os flashcards).
  // Cada carta é [pergunta, resposta, dificuldade]; a dificuldade é 0 (fácil), 1 (média), 2 (difícil) ou null.
  var NIVEIS = ['Fácil', 'Média', 'Difícil'];
  var todas = [], baralho = [], pos = 0, virada = false, certas = 0, falhadas = [], filtro = -1; // filtro -1 = todas
  var fcApId = null; // apresentação a que pertence o baralho atual (ao voltar aos flashcards da mesma, continuas onde estavas)

  // Vêm do Firestore (conteudo/fc-<id>) e ficam em window.FLASHCARDS[id] depois de pedidos.
  var carregarFlash = function () {
    window.FLASHCARDS = window.FLASHCARDS || {};
    var id = ap.id;
    if (window.FLASHCARDS[id]) return Promise.resolve();
    return window.DADOS.flashcards(id).then(function (cartas) { window.FLASHCARDS[id] = cartas; });
  };
  var cartaHtml = function (t) { return texto(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); };
  var baralhar = function (lista) {
    var a = lista.slice();
    for (var k = a.length - 1; k > 0; k--) {
      var j = Math.floor(Math.random() * (k + 1)), x = a[k];
      a[k] = a[j];
      a[j] = x;
    }
    return a;
  };
  var doNivel = function () { return todas.filter(function (c) { return filtro < 0 || c[2] === filtro; }); };
  var recomecar = function (cartas, misturar) {
    baralho = misturar ? baralhar(cartas) : cartas;
    pos = 0; virada = false; certas = 0; falhadas = [];
  };

  function flash(ligar) {
    main.classList.toggle('modo-flash', ligar);
    $('#flashbt').textContent = ligar ? 'Ver slides' : 'Flashcards';
    var f = $('#flash');
    f.hidden = !ligar;
    guardar();
    if (!ligar) return;
    f.innerHTML = '<p class="fc-msg">A carregar…</p>';
    carregarFlash().then(function () {
      todas = window.FLASHCARDS[ap.id];
      if (fcApId !== ap.id) {
        fcApId = ap.id;
        filtro = -1;
        recomecar(todas, false);
      }
      mostrarFlash();
    }, function () { f.innerHTML = '<p class="fc-msg">Não foi possível carregar os flashcards.</p>'; });
  }

  function mostrarFlash() {
    guardar();
    var f = $('#flash'), comNivel = todas[0][2] !== null, html = '<div class="fc-topo">';
    if (comNivel) {
      html += '<div class="ap-chips">' + [-1, 0, 1, 2].map(function (n) {
        var q = n < 0 ? todas.length : todas.filter(function (c) { return c[2] === n; }).length;
        return '<button type="button" class="chip" data-n="' + n + '" aria-pressed="' + (n === filtro) + '">' + (n < 0 ? 'Todas' : NIVEIS[n]) + ' · ' + q + '</button>';
      }).join('') + '</div>';
    }
    html += '<button type="button" class="btn" id="fc-mist">Baralhar</button></div>';

    if (pos >= baralho.length) {
      html += '<div class="fc-fim"><h2>Terminaste!</h2><p>Sabias <b>' + certas + '</b> de <b>' + baralho.length + '</b> flashcards.</p><div class="fc-acoes">' +
        (falhadas.length ? '<button type="button" class="btn p" id="fc-falhadas">Repetir as ' + falhadas.length + ' que falhei</button>' : '') +
        '<button type="button" class="btn" id="fc-recomecar">Recomeçar</button></div></div>';
    } else {
      var c = baralho[pos];
      html += '<div class="fc-prog"><i style="width:' + (pos / baralho.length * 100) + '%"></i></div>' +
        '<button type="button" class="fc-carta" id="fc-carta"><small>Pergunta ' + (pos + 1) + ' / ' + baralho.length + (c[2] === null ? '' : ' · ' + NIVEIS[c[2]]) + '</small>' +
        '<p class="fc-q">' + cartaHtml(c[0]) + '</p>' +
        (virada ? '<div class="fc-resp"><small>Resposta</small><p>' + cartaHtml(c[1]) + '</p></div>' : '<span class="fc-dica">Clica na carta para ver a resposta</span>') + '</button>' +
        '<div class="fc-acoes">' + (virada
          ? '<button type="button" class="btn" id="fc-nao">✗ Não sabia</button><button type="button" class="btn p" id="fc-sim">✓ Sabia</button>'
          : '<button type="button" class="btn p" id="fc-ver">Mostrar resposta</button>') + '</div>';
    }
    f.innerHTML = html;

    f.querySelectorAll('[data-n]').forEach(function (b) {
      b.onclick = function () { filtro = Number(b.dataset.n); recomecar(doNivel(), false); mostrarFlash(); };
    });
    var clique = function (id, fn) { var b = f.querySelector(id); if (b) b.onclick = fn; };
    clique('#fc-mist', function () { recomecar(doNivel(), true); mostrarFlash(); });
    clique('#fc-carta', virar);
    clique('#fc-ver', virar);
    clique('#fc-sim', function () { responder(true); });
    clique('#fc-nao', function () { responder(false); });
    clique('#fc-recomecar', function () { recomecar(doNivel(), false); mostrarFlash(); });
    clique('#fc-falhadas', function () { recomecar(falhadas, true); mostrarFlash(); });
  }

  function virar() { if (!virada) { virada = true; mostrarFlash(); } }
  function responder(soube) {
    if (soube) certas++; else falhadas.push(baralho[pos]);
    pos++; virada = false;
    mostrarFlash();
  }
  // Teclado nos flashcards: espaço vira a carta; ← não sabia; → sabia.
  function teclaFlash(e) {
    if (pos >= baralho.length) return;
    if (e.key === ' ') { e.preventDefault(); virar(); }
    if (virada && e.key === 'ArrowLeft') responder(false);
    if (virada && e.key === 'ArrowRight') responder(true);
  }

  // Vista em páginas: todos os diapositivos de cima para baixo, como num PDF (carregam à medida que se desce).
  function paginas(ligar) {
    main.classList.toggle('modo-paginas', ligar);
    $('#paginas').textContent = ligar ? 'Ver slides' : 'Ver em páginas';
    var v = $('#vista');
    v.hidden = !ligar;
    if (!ligar) return;
    if (!v.children.length) construirVista(v);
    v.children[i].scrollIntoView();
  }

  function construirVista(v) {
    var id = ap.id, total = ap.total;
    var vigia = new IntersectionObserver(function (itens) {
      itens.forEach(function (it) {
        if (!it.isIntersecting) return;
        vigia.unobserve(it.target);
        carregarPagina(id, it.target);
      });
    }, { rootMargin: '800px' });
    for (var n = 0; n < total; n++) {
      var f = document.createElement('figure');
      f.className = 'pagina';
      f.dataset.n = n;
      f.innerHTML = '<div class="pg-img"><span class="pg-num">' + (n + 1) + ' / ' + total + '</span></div><figcaption></figcaption>';
      f.querySelector('.pg-img').onclick = (function (k) { return function () { paginas(false); ir(k); }; })(n);
      v.appendChild(f);
      vigia.observe(f);
    }
  }

  function carregarPagina(id, f) {
    var n = Number(f.dataset.n);
    window.DADOS.modulo('ap-' + id + '-' + String(n + 1).padStart(2, '0')).then(function (d) {
      var img = new Image();
      img.alt = 'Diapositivo ' + (n + 1);
      img.src = 'data:image/webp;base64,' + d.img;
      f.querySelector('.pg-img').prepend(img);
      f.querySelector('figcaption').innerHTML = d.n ? formatar(d.n) + '<span class="onde">' + botaoManual(d.n) + '</span>' : '';
    }, function () { f.querySelector('figcaption').textContent = 'Não foi possível carregar este diapositivo.'; });
  }

  function ir(n, deFora) {
    if (!ap) return;
    i = Math.max(0, Math.min(ap.total - 1, n));
    guardar();
    var atual = i;
    if (!deFora) canal.postMessage({ id: ap.id, n: i });
    dados(i).then(function (d) {
      if (atual !== i || !ap) return;
      $('.palco img').src = 'data:image/webp;base64,' + d.img;
      $('.palco img').alt = 'Diapositivo ' + (i + 1);
      $('#guiao').innerHTML = formatar(d.n);
      $('#onde').innerHTML = botaoManual(d.n);
      $('#onde').hidden = !d.n;
      $('#guiao').parentNode.hidden = !d.n;
      $('#num').textContent = (i + 1) + ' / ' + ap.total;
      $('#prog').style.width = ((i + 1) / ap.total * 100) + '%';
    }, function () { $('#guiao').textContent = 'Não foi possível carregar este diapositivo. Confirma que a apresentação foi enviada para o Firebase.'; });
    if (i + 1 < ap.total) dados(i + 1).then(function (d) { if (atual === i && ap) $('#prox').src = 'data:image/webp;base64,' + d.img; }, function () {});
    else { $('#prox').removeAttribute('src'); }
    var fim = $('#fim'), nq = daAp(ap.id).length;
    fim.hidden = i + 1 < ap.total;
    if (!fim.hidden) {
      fim.innerHTML = 'Último diapositivo.' + (nq && !publico ? '<button type="button" class="btn p fim-pr" id="fimpr">Praticar com ' + nq + ' perguntas dos testes →</button>' +
        botaoJogo('Torre_das_Cartas.html', '🗼 Jogar a Torre das Cartas com as ' + nq + ' perguntas →', 1, nq) +
        botaoJogo('milionario.html', '🎯 Jogar Quem quer ser milionário com as ' + nq + ' perguntas →', 6, nq) : '');
      if ($('#fimpr')) $('#fimpr').onclick = function () { pratica(true); };
    }
  }

  // Botão que abre um dos jogos só com as perguntas desta apresentação (o jogo lê ?ap=<id>; ver js/temas.js).
  // Abre noutro separador para não perderes o sítio da apresentação. O milionário precisa de pelo menos 6 perguntas (1 fase).
  function botaoJogo(ficheiro, texto, minimo, nq) {
    if (nq < minimo) return '<button type="button" class="btn fim-pr" disabled title="São precisas pelo menos ' + minimo + ' perguntas">' + texto + '</button>';
    return '<a class="btn fim-pr" href="' + ficheiro + '?ap=' + encodeURIComponent(ap.id) + '" target="_blank" rel="noopener">' + texto + '</a>';
  }

  canal.onmessage = function (e) {
    if (ap && ap.id === e.data.id) ir(e.data.n, true);
  };
  document.addEventListener('keydown', function (e) {
    if (ap && pop && !pop.hidden) { // janela do diapositivo aberta: Esc fecha, setas mudam de diapositivo
      if (e.key === 'Escape') fecharSlide();
      if (e.key === 'ArrowLeft') mostrarSlide(pn - 1);
      if (e.key === 'ArrowRight') mostrarSlide(pn + 1);
      return;
    }
    if (!ap || main.classList.contains('modo-paginas')) return;
    if (main.classList.contains('modo-flash')) return teclaFlash(e);
    if (main.classList.contains('modo-pratica')) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); ir(i + 1); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); ir(i - 1); }
    if (e.key === 'f') $('.palco').requestFullscreen();
  });
  setInterval(function () {
    var t = ap && main.querySelector('#tempo');
    if (!t) return;
    var s = Math.floor((Date.now() - inicio) / 1000);
    t.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }, 1000);

  var q = new URLSearchParams(location.search);
  if (q.get('ap')) abrir(q.get('ap'), Number(q.get('n')) || 0);
  else if (soFlash || !restaurar()) lista();
  window.addEventListener('pagehide', guardar);
})();
