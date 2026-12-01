// Painel de parâmetros (lil-gui) e medidor de FPS (stats.js).
// Ambos vêm junto com o Three.js, em three/addons/libs.
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import Stats from 'three/addons/libs/stats.module.js';
// Faixas HSV no OpenCV: H vai de 0 a 179; S e V vão de 0 a 255
const PRESETS = {
  Azul: { hMin: 100, hMax: 130, sMin: 120, sMax: 255, vMin: 70, vMax: 255 },
  Verde: { hMin: 40, hMax: 80, sMin: 80, sMax: 255, vMin: 60, vMax: 255 },
  Vermelho: { hMin: 0, hMax: 10, sMin: 120, sMax: 255, vMin: 70, vMax: 255 },
  Amarelo: { hMin: 20, hMax: 35, sMin: 100, sMax: 255, vMin: 100, vMax: 255 },
};
export const params = {
  cor: 'Azul',
  ...PRESETS.Azul,
  blur: 5,
  kernel: 5,
  iteracoes: 1,
  areaMin: 300,
  k: 3,
  intervaloIA: 1,
};
export function criarUI() {
  const gui = new GUI({ title: 'Parâmetros' });
  const pdi = gui.addFolder('PDI (OpenCV.js)');
  pdi.add(params, 'cor', Object.keys(PRESETS)).name('Cor do objeto').onChange((nome) => {
    Object.assign(params, PRESETS[nome]);
    gui.controllersRecursive().forEach((c) => c.updateDisplay());
  });
  pdi.add(params, 'hMin', 0, 179, 1).name('H mín');
  pdi.add(params, 'hMax', 0, 179, 1).name('H máx');
  pdi.add(params, 'sMin', 0, 255, 1).name('S mín');
  pdi.add(params, 'sMax', 0, 255, 1).name('S máx');
  pdi.add(params, 'vMin', 0, 255, 1).name('V mín');
  pdi.add(params, 'vMax', 0, 255, 1).name('V máx');
  pdi.add(params, 'blur', 1, 15, 2).name('Blur (kernel)');
  pdi.add(params, 'kernel', 3, 15, 2).name('Morfologia (kernel)');
  pdi.add(params, 'iteracoes', 1, 5, 1).name('Iterações');
  pdi.add(params, 'areaMin', 50, 5000, 50).name('Área mínima (px)');
  const ia = gui.addFolder('IA (TensorFlow.js)');
  ia.add(params, 'k', 1, 15, 1).name('k (vizinhos)');
  ia.add(params, 'intervaloIA', 1, 10, 1).name('Inferir a cada N quadros');
  const stats = new Stats();
  stats.showPanel(0); // 0 = FPS
  stats.dom.style.left = 'auto';
  stats.dom.style.right = '260px';
  document.body.appendChild(stats.dom);
  return { gui, stats };
}
