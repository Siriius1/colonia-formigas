# CLAUDE.md

Contexto para assistentes de IA (Claude e outros) que trabalham neste repositório. Vale para o Leo e para o Luiz. Setup e comandos estão no `README.md`; o fluxo de trabalho, no `CONTRIBUTING.md`.

## O projeto

Simulador interativo de colônia de formigas em tempo real, feito por **Leo** ([@Siriius1](https://github.com/Siriius1), dono do repositório) e **Luiz** ([@LuizFernando277](https://github.com/LuizFernando277)) para aprender e montar portfólio. Roda inteiro no navegador; a primeira versão não pode depender de serviços pagos.

- As formigas saem do ninho e exploram com um grau de aleatoriedade.
- Quem encontra comida leva uma porção de volta ao ninho e deixa feromônio pelo caminho.
- Um rastro aumenta a chance de outras formigas o seguirem, mas algumas continuam explorando.
- Cada formiga que volta com comida pelo mesmo caminho reforça a trilha.
- O feromônio evapora aos poucos: quando a comida acaba, a trilha some e as formigas voltam a explorar.
- O usuário coloca comida e adiciona ou remove obstáculos com a colônia ativa.

**Primeira demonstração:** comida do outro lado de uma parede com duas passagens. A colônia forma trilha por uma delas; o usuário bloqueia a mais usada; as formigas exploram de novo e formam trilha pela passagem que ficou aberta.

## Divisão (definida, não mudar)

| Parte                    | Quem     | Pasta              | Escopo                                                                                                                                                                        |
| ------------------------ | -------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Motor da simulação       | **Luiz** | `src/sim/`         | Comportamento das formigas, exploração, coleta, volta ao ninho, regras de feromônio, reação quando a comida acaba ou uma rota é bloqueada                                     |
| Interface e visualização | **Leo**  | `src/ui/`          | Mapa interativo, animação, formigas carregando comida diferenciadas, visualização dos rastros (liga/desliga), controles de comida e obstáculos, indicadores (comida no ninho) |
| Contrato                 | os dois  | `src/sim/types.ts` | Formato do mundo que o motor produz e a interface lê                                                                                                                          |
| Integração               | os dois  | `src/main.ts`      | Junta motor e interface                                                                                                                                                       |

Descubra com quem você está trabalhando (`git config user.name`, ou pergunte) e fique na parte dessa pessoa. Mudança na parte do outro só com pedido explícito, e avisando no PR.

## Arquitetura

- TypeScript strict + Vite + Canvas 2D + Vitest + ESLint + Prettier. CI (GitHub Actions) roda lint, typecheck, format:check, testes e build em todo PR.
- **O motor não conhece a tela.** `src/sim` não importa nada de `src/ui` nem usa `document`/`window` (o ESLint barra). A interface só lê o estado e chama funções do motor.
- O motor precisa ser testável sem tela. Aleatoriedade deve aceitar semente fixa, para os testes serem reproduzíveis.
- `src/sim/types.ts` traz uma proposta do Leo (mundo, formigas, comida, grades de obstáculos e feromônio, funções do motor), que ainda aguarda a revisão do Luiz. Mudanças nele afetam os dois lados: explique no PR e avise o outro.

## Estado atual

Se existir `docs/HANDOFF.md`, leia antes de começar: ele diz o que já foi feito e o que falta, e traz as perguntas pendentes entre o Leo e o Luiz.

## Fluxo

- Nada direto na `main`. Branch por entrega: `sim/nome-curto` (Luiz) ou `ui/nome-curto` (Leo).
- Commits pequenos, em inglês, Conventional Commits (`feat: add pheromone evaporation`).
- PR para a `main` preenchendo o modelo, principalmente **Decisões** (por que assim, o que foi descartado): cada um usa isso para explicar a própria parte no portfólio. Revisão: os PRs do Luiz são revisados e aprovados pelo Leo; os do Leo, pelo próprio Leo e, nas etapas importantes, pelo Sirius. Merge com Squash and merge.
- Antes do PR: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Idioma

- Código (nomes, tipos, funções), branches e commits: inglês.
- Comentários no código, textos da tela, README, descrições de PR e conversas: português do Brasil.

## Revisão do Sirius

O Sirius (no ChatGPT) revisa o código periodicamente. Ao concluir uma etapa importante, diga o que compartilhar com ele (PR, arquivos, branch) e resuma: o que foi entregue, como o comportamento foi verificado e quais pontos ainda precisam de atenção. O feedback dele volta para cá e é tratado como revisão de código.

## Como agir

- **Não faça nada sem autorização de quem está usando.** Explique e proponha primeiro. Só crie ou altere arquivos, rode comandos que mudem algo, faça commit, push, branch ou PR depois de um pedido explícito.
- Explicações curtas e diretas. Ao terminar algo, diga o que mudou, como foi verificado e o que falta.
