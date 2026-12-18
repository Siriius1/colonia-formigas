# Colônia de formigas

Simulador interativo de uma colônia de formigas em tempo real. As formigas saem do ninho, exploram com um pouco de aleatoriedade, levam comida de volta e deixam feromônio pelo caminho. Trilhas usadas ficam mais fortes; trilhas abandonadas evaporam. Quem usa o simulador pode colocar comida e mudar obstáculos com a colônia funcionando.

Projeto de estudo e portfólio de **Leo** ([@Siriius1](https://github.com/Siriius1)) e **Luiz** ([@LuizFernando277](https://github.com/LuizFernando277)). Roda inteiro no navegador, sem servidor e sem serviços pagos.

## Como rodar

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm ci        # instala as dependências exatamente como estão no package-lock.json
npm run dev   # abre em http://localhost:5173 e atualiza a cada mudança
```

| Comando             | O que faz                                              |
| ------------------- | ------------------------------------------------------ |
| `npm run dev`       | Servidor de desenvolvimento                            |
| `npm test`          | Testes (Vitest)                                        |
| `npm run lint`      | ESLint, incluindo a regra que separa motor e interface |
| `npm run typecheck` | Checagem de tipos do TypeScript                        |
| `npm run build`     | Gera a versão final em `dist/`                         |
| `npm run format`    | Formata o código com o Prettier                        |

## Divisão do projeto

| Pasta              | Responsável                        | O que vai lá                                                                                                                     |
| ------------------ | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `src/sim/`         | **Luiz** — motor da simulação      | Comportamento das formigas, exploração, coleta, volta ao ninho, feromônio e reação quando a comida acaba ou uma rota é bloqueada |
| `src/ui/`          | **Leo** — interface e visualização | Mapa, animação das formigas, visualização dos rastros, controles de comida e obstáculos, indicadores da colônia                  |
| `src/sim/types.ts` | Os dois                            | O contrato entre motor e interface                                                                                               |
| `src/main.ts`      | Os dois                            | Junta o motor e a interface                                                                                                      |

**Regra de ouro:** o motor não conhece a tela. `src/sim` não pode importar nada de `src/ui` nem usar `document` ou `window`; o ESLint barra isso. Assim o motor pode ser testado sozinho e a interface pode mudar sem quebrar as formigas. A interface só lê o estado do mundo e pede mudanças pelas funções do motor.

## Tecnologias

- **TypeScript** com checagem estrita
- **Vite** para desenvolvimento e build
- **Canvas 2D** para desenhar o mundo
- **Vitest** para os testes
- **ESLint** e **Prettier** para padrão de código
- **GitHub Actions** rodando lint, tipos, testes e build em todo PR

## Como trabalhamos

Veja o [CONTRIBUTING.md](CONTRIBUTING.md).
