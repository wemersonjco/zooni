# ZOONI — Notas de Regras, Ambiguidades e Decisões de Design

Este documento existe porque a instrução do projeto foi explícita: **nenhuma regra deve ser alterada silenciosamente**; toda ambiguidade deve ser implementada de forma explícita e documentada. Durante o desenvolvimento foram encontradas **duas fontes de regras diferentes**, e este arquivo registra como cada conflito foi resolvido.

## 1. As duas fontes de regras

1. **O prompt de especificação** (texto escrito diretamente pelo usuário no pedido do projeto) — uma descrição funcional de alto nível do jogo (turno em 7 passos, combate coluna-a-coluna, etc.).
2. **Os assets da pasta `cars`** — que não são apenas artes de carta. Entre as 71 imagens estão:
   - 12 Animais únicos (cada um com nome, atributos, custo, habilidade e texto de regra impressos na própria carta);
   - 4 Estações do Ano, 18 Ameaças Globais, 18 Eventos Globais, 5 tipos de carta de Recurso;
   - 1 imagem do **tabuleiro oficial**;
   - 1 imagem de um **"Livro Oficial de Regras — ZOONI Alpha 1.1, Versão Oficial Congelada"**, com 20 seções numeradas de regras completas (fases de turno, Pontos de Ação, sistema de Recursos, Defesa, entrada de animais, ataques, Construções, Deck Global, glossário, condição de vitória).

Como o livro de regras está explicitamente rotulado **"oficial"** e **"congelada"**, e é muito mais preciso e numérico que o resumo em prosa do prompt, ele foi tratado como **fonte primária de verdade mecânica**. O texto do prompt foi tratado como o *briefing* funcional/de escopo (categorias de carta, tipos de tela, requisitos técnicos, etc.), que nunca é contradito pelo livro nesses pontos. Onde os dois descrevem a mesma mecânica de forma diferente, a decisão e a justificativa estão documentadas abaixo.

## 2. Conflito principal: sistema de ataque

- **Prompt:** "O animal ataca sempre a coluna correspondente. Caso exista um animal adversário naquela coluna: luta entre animais. Caso contrário: o ataque vai para a Reserva."
- **Livro Oficial (seção 14 — ATAQUES):** "Os Animais podem atacar apenas a Vida da Reserva adversária. **Não podem atacar outros Animais ou Ameaças Globais.** Cada Animal pode atacar apenas uma vez por turno. Cada ataque custa 1 PA."

Isso é uma contradição direta, não uma questão de detalhe. **Decisão: foi implementado o modelo do Livro Oficial** — não existe combate animal‑contra‑animal em ZOONI; todo ataque é sempre contra a Reserva adversária (Defesa, depois Vida). O motivo: o livro é o documento de regras "congelado" encontrado nos próprios assets que o usuário pediu para seguir "exatamente", é numericamente preciso, e é corroborado por várias cartas de habilidade (ex.: Rinoceronte‑negro "Quebra‑Muralhas", Leopardo‑das‑neves "Passos Silenciosos") cujo texto só faz sentido dentro de um modelo de ataque-contra-reserva.

Se a intenção original era realmente ter combate animal-contra-animal por coluna, é necessário decidir explicitamente entre os dois modelos — o motor foi escrito com o combate desacoplado da UI exatamente para tornar essa troca simples no futuro (ver `packages/engine/src/rules/combat.ts`).

## 3. Defesa da Reserva: como os ataques a atingem

- Prompt: "Quando a Defesa da Reserva chega a zero, os ataques passam a causar dano direto."
- Livro §9: "A Defesa protege a Vida da Reserva."
- Livro §14 (texto literal): "atacam apenas a Vida da Reserva" — sem menção a Defesa nesse parágrafo específico.
- Carta Rinoceronte‑negro ("Quebra‑Muralhas"): tem uma habilidade *nomeada* que a força a atacar a Defesa enquanto ela existir, e só atacar a Vida quando Defesa = 0 — isso só faz sentido como uma habilidade *especial* se o comportamento **padrão** de todo animal for diferente.

**Decisão:** foi adotado o modelo descrito no prompt e no §9 como regra padrão para **todos** os animais: todo ataque reduz primeiro a Defesa da Reserva adversária; somente quando Defesa = 0 o dano passa a ser aplicado à Vida. A habilidade do Rinoceronte-negro foi implementada literalmente mesmo assim (reforça esse comportamento para ele especificamente); isso a torna cosmética/redundante no motor atual, o que é aceitável e foi preferido a inventar uma regra alternativa não descrita em nenhuma fonte.

## 4. Sequência de turno e Pontos de Ação (PA)

- Prompt: 7 passos nomeados — Compra, Ações Livres, Invocar animais, Jogar ações, Construções, Ataques, Encerrar turno. Sem limite explícito de quantas ações podem ser feitas por turno.
- Livro §10/§11: 5 fases — Global, Compra, Produção, Fase de Ações, Encerramento — com **2 Pontos de Ação (PA) por turno**. Colocar Animal, Colocar Construção, Atacar, Mover, Recuperar Defesa e Ativar habilidade de Construção custam 1 PA cada; Comprar carta, Produzir Recursos e resolver efeitos automáticos/passivos/do Deck Global não custam PA.

**Decisão:** o motor implementa as 5 fases oficiais como a máquina de estados canônica (`packages/engine/src/rules/turn.ts`), com um orçamento de 2 PA controlando tudo que o prompt chamava de "Ações Livres / Invocar animais / Jogar ações / Construções / Ataques" — todas essas ações do prompt são, na prática, ações de 1 PA dentro da única "Fase de Ações" oficial. Os rótulos do prompt foram preservados apenas como categorias de UI/log (para exibir "Invocar", "Atacar" etc. no histórico), sem alterar a contabilidade de PA.

## 5. Categorias de carta: "Ações" e "Construções" sem conteúdo

- O prompt pede que o Deck do Jogador contenha **Animais, Construções e Ações**, e que o tabuleiro tenha uma "Linha de Ação" (zona) *e* cartas do tipo "Ação" (categoria de carta) — dois conceitos com nomes parecidos, mas diferentes.
- Nenhuma das 71 imagens fornecidas é uma carta de Construção ou uma carta de Ação (categoria). O Livro Oficial (§6) lista explicitamente apenas **4 tipos de carta: Animais, Construções, Recursos, Deck Global** — e nem ele cita "Ações" como tipo de carta.
- O Livro §3 também esclarece que o **Deck Principal (40 cartas)** de cada jogador é composto só por **Animais + Construções**; os **Recursos** formam um deck separado de 20 cartas; o **Deck Global** (40 cartas: 18 Eventos + 18 Ameaças + 4 Estações) é compartilhado.

**Decisão:** o schema de cartas e o motor suportam plenamente os tipos `Animal`, `Construcao`, `Acao`, `Recurso` e as 3 subcategorias do Deck Global — a arquitetura é 100% orientada a dados (JSON) e não exige alteração de código para receber novas cartas dessas categorias. No entanto, **nenhuma arte de Construção ou Ação foi fornecida**, então `data/cards/construcoes.json` e `data/cards/acoes.json` foram deixados como arrays vazios em vez de inventar cartas ou artes que não existiam nos assets originais (isso respeitaria mal a instrução de não modificar/inventar as imagens). A Coleção e o Deck Builder mostram essas categorias vazias e prontas para receber cartas reais assim que forem fornecidas.

## 6. O sistema de Recursos (inferência necessária)

O Livro Oficial menciona Recursos em várias seções, mas o trecho legível não expõe explicitamente *como* uma carta de Recurso chega à mão do jogador. As evidências disponíveis foram cruzadas para chegar a uma regra única e consistente:

- §7/§8: Animais de Porte Pequeno e Médio "produzem 1 Recurso por turno" automaticamente, na etapa de Produção, sem custar PA.
- Ameaça "Incêndio Florestal": "Cada jogador descarta **2 cartas de Recursos da mão**" — ou seja, Recurso é uma carta física que pode estar na mão.
- Ameaça "Crise de Recursos": "cada jogador descarta 1 Recurso armazenado".
- Evento "Superfloração": "animais geradores produzem imediatamente 2 Recursos".
- O Deck de Recursos tem exatamente 20 cartas = 5 tipos (Água, Habitat, Pesquisa, Financiamento, Alimento) × 4 cópias — os números batem exatamente.

**Decisão (inferência documentada):** "produzir 1 Recurso" = comprar 1 carta do próprio Deck de Recursos (baralho separado de 20 cartas, com seu próprio descarte que é reembaralhado quando esgota) e colocá-la na mão. Isso torna consistente tanto a produção automática quanto as cartas de Ameaça que descartam "Recursos da mão". Gastar Recursos (ex.: 2 Recursos → +1 Defesa, custando 1 PA) descarta cartas de Recurso da mão do jogador. Esta é uma extrapolação razoável, não um trecho literal do livro — está isolada em `packages/engine/src/rules/resources.ts` para fácil ajuste caso a regra real seja diferente.

## 7. Nomenclatura duplicada de habilidades

A seção 18 do livro ("Catálogo") lista nomes de habilidade genéricos (ex.: Rinoceronte‑negro → "Quebra‑Muralhas" ok, mas Tartaruga → "Casco Ancestral", Leopardo‑das‑neves → "Camuflagem Alpina", Lobo‑guará → "Guardião do Cerrado", Arara‑azul → "Mensageira da Floresta", Boto‑cor‑de‑rosa → "Encanto dos Rios", Axolote → "Regeneração Extraordinária", Mico‑leão‑dourado → "Trabalho em Equipe", Rã‑dourada → "Pele Tóxica") que **divergem dos nomes impressos na própria carta individual** (ex.: a carta da Tartaruga‑verde diz "Retorno ao Mar", não "Casco Ancestral"). **Decisão:** o texto e o nome impressos em cada carta individual (fonte mais específica e a que efetivamente rege o efeito) foram usados como canônicos; a tabela‑resumo do livro foi tratada como apelido/flavor, não como regra.

## 8. Valores numéricos confirmados (sem ambiguidade)

- Vida inicial da Reserva: 20 (marcador de 1 a 20 no tabuleiro oficial).
- Defesa inicial da Reserva: 0; Defesa máxima: 8 (confirmado pela trilha do tabuleiro 0–8 e pelo evento "Programa Mundial de Conservação": "recupera 4 Defesa, até o máximo de 8").
- Mão inicial: 5 cartas. Na primeira rodada, nenhum jogador compra carta.
- Linha de Campo e Linha de Ação: 5 espaços cada, por jogador. 2 espaços de Construção por jogador.
- Custo de entrada por Porte: Pequeno = 0 sacrifícios, Médio = 1 sacrifício, Grande = 2 sacrifícios (idêntico no prompt e no livro).
- Deck Principal: 40 cartas (Animais + Construções). Deck de Recursos: 20 cartas. Deck Global (compartilhado): 40 cartas = 18 Eventos + 18 Ameaças + 4 Estações.
- Estações do Ano: sempre existe exatamente uma vigente; a nova substitui a anterior imediatamente; nunca são descartadas (idêntico no prompt e no livro, sem conflito).

## 9. Onde alterar caso a decisão mude

Todas as decisões acima estão isoladas em módulos únicos do motor de regras, propositalmente, para que qualquer uma possa ser revertida sem reescrever o resto do sistema:

- Combate: `packages/engine/src/rules/combat.ts`
- Turno / PA: `packages/engine/src/rules/turn.ts`
- Recursos: `packages/engine/src/rules/resources.ts`
- Entrada/custo de animais: `packages/engine/src/rules/entry.ts`
- Efeitos de carta (Deck Global, habilidades): `packages/engine/src/effects/*`
