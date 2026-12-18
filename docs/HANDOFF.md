# Passagem de bastão: estado atual e próximos passos

Nota para o Luiz e para o Claude dele. Escrita pelo Leo (com o Claude) em 17/12/2026, na branch `ui/first-version`. Apague ou atualize esta nota quando ela deixar de valer.

## O que foi feito (parte do Leo)

A primeira versão da interface está pronta e roda com um **motor de mentira**:

- `src/ui/app.ts`: monta a tela com ferramentas (Comida, Parede, Borracha), a caixa "Mostrar rastros", pausar/continuar, velocidade 1×/2×/4×, o botão da cena da demonstração e o de reiniciar.
- `src/ui/loop.ts`: loop com passo fixo de 60 passos/s em 1×. A interface chama `engine.step(world)` várias vezes por quadro, conforme a velocidade.
- `src/ui/renderer.ts`: desenha o chão, o feromônio (mapa de calor), as paredes, a comida, o ninho, as formigas (as que carregam comida têm outra cor e um ponto verde) e o pincel.
- `src/ui/scenes.ts`: a cena "parede com duas passagens", montada **só com as funções do contrato**. Funciona com qualquer motor.
- `src/ui/indicators.ts`: comida no ninho, formigas, quantas carregam comida, comida no mapa.
- `src/ui/dev/fakeEngine.ts`: o motor de mentira. **Não é a referência das regras.** Quem explora anda ao acaso, quem tem comida vai reto para o ninho (e fica presa em paredes), e ninguém segue feromônio. Existe só para a interface ter dados.

## O que o Luiz precisa fazer

### 1. Revisar a proposta de contrato (`src/sim/types.ts`)

O Leo propôs o formato completo. **Nada está fechado:** se algo não servir para o motor, mude e avise. A interface se ajusta. Resumo:

- O `World` tem `ants` (posição, `heading`, `carryingFood`), `food` (fontes com `amount`), `obstacles` e `pheromone` (grades com `cols`, `rows` e `cellSize`, em arrays planos `row * cols + col`), e `stats` (`foodInNest`, `tick`).
- O feromônio tem dois canais, `toHome` e `toFood`, com valores entre 0 e 1.
- O `Engine` é o que a interface chama: `createWorld(options)`, `step(world)`, `addFood(world, pos, amount)` e `setObstacle(world, pos, radius, blocked)`. Todas alteram o `world` recebido.
- `WorldOptions` tem `seed` (reprodutibilidade nos testes) e um `nestPosition` opcional (a cena põe o ninho à esquerda).

Perguntas do Leo:

1. Faz sentido `step` alterar o mundo (em vez de devolver um novo)? Foi escolhido por desempenho: são centenas de formigas, 60 vezes por segundo.
2. Uma célula de 8 unidades serve para obstáculos e feromônio? No mundo de 960×600 isso dá uma grade de 120×75.
3. O que acontece quando uma parede é pintada em cima de uma formiga ou de uma comida? O motor de mentira deixa a formiga sair andando, recusa comida em cima de parede e nunca transforma o ninho em parede.

### 2. Substituir o provisório em `src/sim/world.ts`

O Leo mexeu **só o mínimo** no `createWorld(width, height)`: preencheu os campos novos vazios para o projeto compilar. O motor de verdade deve passar a exportar algo que siga o tipo `Engine` (por exemplo, `export const engine: Engine = { createWorld, step, addFood, setObstacle }`), com `createWorld(options: WorldOptions)`.

### 3. Comportamento que a demonstração precisa

1. Clique em "Cena: parede com duas passagens". As formigas exploram, acham a comida e formam trilha por uma das passagens.
2. O usuário pinta uma parede na passagem mais usada.
3. Quem vinha pela trilha bloqueada se perde e volta a explorar. O feromônio antigo evapora, e uma nova trilha se forma pela passagem que ficou aberta.
4. Quando a comida acaba, a trilha some e elas voltam a explorar.

## Integração (os dois)

Em `src/main.ts`, troque `fakeEngine` pelo motor do Luiz. Se o contrato for respeitado, a interface não precisa de mais nenhuma mudança. A demonstração é conferida no navegador (`npm run dev`).

## Dicas de ambiente

- No Windows, se o `npm test` falhar com `Cannot read properties of undefined (reading 'config')`, o terminal está em `c:\...` com a letra minúscula. Abra o terminal em `C:\Estudos\colonia-formigas` (maiúsculo) e rode de novo. Não é erro no código.
