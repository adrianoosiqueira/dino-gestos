// Captura da webcam e preparação do quadro em resolução fixa.
export async function iniciarWebcam(video) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: 640, height: 480, facingMode: 'user' },
    audio: false,
  });
  video.srcObject = stream;
  await new Promise((resolve) => {
    video.onloadedmetadata = () => resolve();
  });
  await video.play();
  return video;
}
// Retorna uma função que, a cada chamada, desenha o quadro atual do vídeo
// em um canvas de tamanho fixo (largura x altura), espelhado horizontalmente.
// Trabalhar sempre na mesma resolução deixa o PDI e a IA mais rápidos e previsíveis.
export function criarCapturador(video, largura, altura) {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return function capturar() {
    ctx.save();
    ctx.translate(largura, 0);
    ctx.scale(-1, 1); // espelho
    ctx.drawImage(video, 0, 0, largura, altura);
    ctx.restore();
    return canvas;
  };
}
