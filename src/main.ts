import { createApp } from "./ui/app";
import { fakeEngine } from "./ui/dev/fakeEngine";
import "./ui/style.css";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Elemento #app não encontrado no index.html.");
}

// INTEGRAÇÃO: por enquanto a interface roda com o motor de mentira. Quando o
// motor do Luiz seguir o contrato (Engine, em src/sim/types.ts), troque
// `fakeEngine` por ele aqui. Nada mais na interface precisa mudar.
createApp(app, fakeEngine, {
  width: 960,
  height: 600,
  antCount: 200,
  seed: 42,
});
