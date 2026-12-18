import { createWorld } from "./sim/world";
import { drawWorld } from "./ui/renderer";
import "./ui/style.css";

const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 600;

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Elemento #app não encontrado no index.html.");
}

app.className = "app";
app.innerHTML = `
  <h1>Colônia de formigas</h1>
  <p>Base do projeto: o motor e a interface entram nas próximas etapas.</p>
  <canvas class="world" width="${WORLD_WIDTH}" height="${WORLD_HEIGHT}"></canvas>
`;

const canvas = app.querySelector<HTMLCanvasElement>("canvas");
const ctx = canvas?.getContext("2d");
if (!ctx) {
  throw new Error("O navegador não conseguiu criar o canvas 2D.");
}

const world = createWorld(WORLD_WIDTH, WORLD_HEIGHT);
drawWorld(ctx, world);
