// Processamento Digital de Imagens com OpenCV.js.
// Pipeline: suavização -> espaço de cor HSV -> limiarização por faixa ->
// morfologia (abertura + fechamento) -> contornos -> momentos (centróide).
import cvModule from '@techstark/opencv-js';
// O OpenCV.js é compilado em WebAssembly e precisa terminar de inicializar
// antes do primeiro uso. Esta função cobre as diferentes formas de exportação.
export async function carregarOpenCV() {
  if (cvModule instanceof Promise) {
    return await cvModule;
  }
  if (cvModule.Mat) {
    return cvModule;
  }
  await new Promise((resolve) => {
    cvModule.onRuntimeInitialized = () => resolve();
  });
  return cvModule;
}
export class ProcessadorPDI {
  constructor(cv, largura, altura) {
    this.cv = cv;
    this.largura = largura;
    this.altura = altura;
    // Matrizes reutilizadas a cada quadro (evita alocar memória o tempo todo)
    this.borrada = new cv.Mat();
    this.rgb = new cv.Mat();
    this.hsv = new cv.Mat();
    this.mascara = new cv.Mat();
    this.saida = new cv.Mat();
    this.tamanhoKernel = 0;
    this.kernel = null;
  }
  // Recria o elemento estruturante só quando o tamanho muda no painel
  atualizarKernel(tamanho) {
    if (tamanho === this.tamanhoKernel) return;
    if (this.kernel) this.kernel.delete();
    this.kernel = this.cv.getStructuringElement(
      this.cv.MORPH_ELLIPSE,
      new this.cv.Size(tamanho, tamanho),
    );
    this.tamanhoKernel = tamanho;
  }
  // entrada: canvas com o quadro da webcam
  // canvasSaida: canvas onde a máscara processada será desenhada
  // p: parâmetros do painel (ui.js)
  processar(entrada, canvasSaida, p) {
    const cv = this.cv;
    const src = cv.imread(entrada); // RGBA, 8 bits
    // 1) Suavização (filtro Gaussiano) — reduz ruído antes da segmentação
    const k = p.blur % 2 === 0 ? p.blur + 1 : p.blur; // tamanho precisa ser ímpar
    cv.GaussianBlur(src, this.borrada, new cv.Size(k, k), 0, 0, cv.BORDER_DEFAULT);
    // 2) Conversão de espaço de cor: RGBA -> RGB -> HSV
    cv.cvtColor(this.borrada, this.rgb, cv.COLOR_RGBA2RGB);
    cv.cvtColor(this.rgb, this.hsv, cv.COLOR_RGB2HSV);
    // 3) Limiarização por faixa de cor (H: 0–179, S e V: 0–255 no OpenCV)
    const baixo = new cv.Mat(this.hsv.rows, this.hsv.cols, this.hsv.type(), [p.hMin, p.sMin, p.vMin, 
0]);
    const alto = new cv.Mat(this.hsv.rows, this.hsv.cols, this.hsv.type(), [p.hMax, p.sMax, p.vMax, 
255]);
    cv.inRange(this.hsv, baixo, alto, this.mascara);
    // 4) Morfologia: abertura remove pontos soltos, fechamento preenche buracos
    this.atualizarKernel(p.kernel);
    const ancora = new cv.Point(-1, -1);
    cv.morphologyEx(this.mascara, this.mascara, cv.MORPH_OPEN, this.kernel, ancora, p.iteracoes,
      cv.BORDER_CONSTANT, cv.morphologyDefaultBorderValue());
    cv.morphologyEx(this.mascara, this.mascara, cv.MORPH_CLOSE, this.kernel, ancora, p.iteracoes,
      cv.BORDER_CONSTANT, cv.morphologyDefaultBorderValue());
    // 5) Contornos: procura a maior região segmentada
    const contornos = new cv.MatVector();
    const hierarquia = new cv.Mat();
    cv.findContours(this.mascara, contornos, hierarquia, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
    let indiceMaior = -1;
    let areaMaior = 0;
    for (let i = 0; i < contornos.size(); i++) {
      const c = contornos.get(i);
      const area = cv.contourArea(c);
      if (area > areaMaior) {
        areaMaior = area;
        indiceMaior = i;
      }
      c.delete();
    }
    // Visualização: máscara em tons de cinza convertida para RGBA
    cv.cvtColor(this.mascara, this.saida, cv.COLOR_GRAY2RGBA);
    const resultado = { encontrado: false, x: 0.5, y: 0.5, area: 0 };
    if (indiceMaior >= 0 && areaMaior >= p.areaMin) {
      // 6) Momentos da imagem: centróide = (m10/m00, m01/m00)
      const contorno = contornos.get(indiceMaior);
      const m = cv.moments(contorno, false);
      contorno.delete();
      if (m.m00 > 0) {
        const cx = m.m10 / m.m00;
        const cy = m.m01 / m.m00;
        resultado.encontrado = true;
        resultado.x = cx / this.largura; // normalizado 0..1
        resultado.y = cy / this.altura; // normalizado 0..1
        resultado.area = areaMaior / (this.largura * this.altura); // fração da imagem
        cv.drawContours(this.saida, contornos, indiceMaior, new cv.Scalar(0, 255, 0, 255), 2,
          cv.LINE_8, hierarquia, 0);
        cv.circle(this.saida, new cv.Point(cx, cy), 6, new cv.Scalar(255, 64, 64, 255), -1);
      }
    }
    cv.imshow(canvasSaida, this.saida);
    // Toda Mat criada neste quadro precisa ser liberada
    src.delete();
    baixo.delete();
    alto.delete();
    contornos.delete();
    hierarquia.delete();
    return resultado;
  }
}
