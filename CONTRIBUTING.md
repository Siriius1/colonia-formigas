# Como trabalhamos

## Fluxo

1. Nada vai direto para a `main`. Cada entrega tem a sua branch: `sim/nome-curto` (Luiz) ou `ui/nome-curto` (Leo).
2. Commits pequenos, no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/) e em inglês: `feat: add pheromone evaporation`, `fix: keep ants inside the map`.
3. Abra um PR preenchendo o modelo. O outro revisa antes do merge.
4. Antes de abrir o PR, rode `npm run lint`, `npm run typecheck`, `npm test` e `npm run build`. O CI roda os mesmos comandos.
5. Merge com **Squash and merge**, depois apague a branch.

## Mudando o contrato

`src/sim/types.ts` é usado pelos dois lados. Mudou alguma coisa nele? Avise o outro e explique no PR, porque a outra parte pode precisar se ajustar.

## Idioma

- Código (nomes de variáveis, funções, tipos), nomes de branch e mensagens de commit: **inglês**.
- Textos da tela, comentários no código, README e descrições de PR: **português**.

## Decisões

Toda decisão importante (por que uma regra de feromônio, por que um formato de dados) vai explicada na descrição do PR. É isso que cada um vai usar para apresentar a própria parte no portfólio.
