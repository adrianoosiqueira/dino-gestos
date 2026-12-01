import './style.css';
import { iniciarWebcam, criarCapturador } from './capture.js';
import { carregarOpenCV, ProcessadorPDI } from './vision/opencv.js';
import { ClassificadorGestos, CLASSES } from './vision/model.js';
import { criarDino } from './dino.js';
import { params, criarUI } from './ui.js';

const status = document.getElementById('status');
const elGesto = document.getElementById('gesto');
const mascara = document.getElementById('canvas-mascara');
mascara.width = 320; mascara.height = 240;
const mundo = criarDino(document.getElementById('jogo'));
const { stats } = criarUI();
const treino = { classe: -1, versao: 0 };
const teclas = new Set();
let capturar, pdi, classificador;
let gesto = 0, ocupado = false, quadro = 0, ultimo = performance.now();
let candidato = 0, repeticoes = 0, ultimaPrevisao = 0;
let ultimaAmostra = -Infinity, ultimoPDI = -Infinity;
const MIN_EXEMPLOS = 12;
const MAX_EXEMPLOS = 80;
const mostrar = texto => { status.textContent = texto; };
function contagem() {
  classificador.contagem.forEach((n, i) => { document.getElementById(`n${i}`).textContent = n; });
  const faltam = CLASSES.filter((_, i) => classificador.contagem[i] < MIN_EXEMPLOS);
  mostrar(faltam.length
    ? `Treino rápido: colete ${MIN_EXEMPLOS} exemplos de ${faltam.join(', ')}. Varie um pouco a posição da mão.`
    : 'Treino pronto! Clique em Jogar. Você pode coletar mais exemplos para melhorar o reconhecimento.');
}
document.getElementById('jogar').addEventListener('click', () => {
  treino.classe = -1;
  mundo.jogo.iniciar();
  document.getElementById('jogar').blur();
});
window.addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && !['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(e.target.tagName)) {
    e.preventDefault(); teclas.add(e.code);
  }
});
window.addEventListener('keyup', e => teclas.delete(e.code));
window.addEventListener('blur', () => { teclas.clear(); treino.classe = -1; });

document.querySelectorAll('[data-classe]').forEach(botao => {
  botao.addEventListener('pointerdown', e => {
    botao.setPointerCapture(e.pointerId);
    treino.classe = Number(botao.dataset.classe);
    treino.versao++; gesto = 0;
    candidato = 0; repeticoes = 0; ultimaAmostra = -Infinity;
    mundo.jogo.fase = 'pronto';
  });
  for (const evento of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    botao.addEventListener(evento, () => { treino.classe = -1; });
  }
});
document.getElementById('limpar').addEventListener('click', () => {
  treino.versao++; treino.classe = -1; gesto = 0;
  candidato = 0; repeticoes = 0;
  classificador.limpar(); contagem(); elGesto.textContent = '—';
});

// O jogo inicia mesmo quando a câmera está indisponível; o teclado continua disponível.
async function iniciarCamera() {
  const video = await iniciarWebcam(document.getElementById('webcam'));
  capturar = criarCapturador(video, 320, 240);
  mostrar('Carregando OpenCV.js…');
  pdi = new ProcessadorPDI(await carregarOpenCV(), 320, 240);
  mostrar('Carregando MobileNet…');
  classificador = new ClassificadorGestos(); await classificador.carregar();
  // Aquece os shaders antes de liberar os botões para evitar atraso no primeiro gesto.
  const aquecimento = classificador.extrair(capturar());
  try { await aquecimento.data(); } finally { aquecimento.dispose(); }
  document.querySelectorAll('#treino button').forEach(b => { b.disabled = false; });
  contagem();
}
function animar(agora) {
  stats.begin();
  const dt = Math.min((agora - ultimo) / 1000, 0.1); ultimo = agora;
  if (capturar && pdi && classificador?.modelo) {
    try {
      const imagem = capturar();
      // A máscara é apenas diagnóstico; libera tempo para a IA e o jogo.
      if (treino.classe < 0 && !ocupado && agora - ultimoPDI >= 100) {
        pdi.processar(imagem, mascara, params); ultimoPDI = agora;
      }
      if (treino.classe >= 0) {
        if (!ocupado && agora - ultimaAmostra >= 65 && classificador.contagem[treino.classe] < MAX_EXEMPLOS) {
          ultimaAmostra = agora;
          classificador.adicionarExemplo(imagem, treino.classe); contagem();
        }
      } else if (classificador.contagem.every(n => n >= MIN_EXEMPLOS) && !ocupado && quadro % params.intervaloIA === 0) {
        ocupado = true;
        const versao = treino.versao;
        classificador.prever(imagem, params.k).then(p => {
          if (!p || versao !== treino.versao) return;
          ultimaPrevisao = performance.now();
          // As duas classes treinadas viram os comandos 1 (pular) e 2 (agachar).
          // Zero representa somente uma previsão incerta, sem classe de treino extra.
          const classe = p.confianca >= 0.65 ? p.classe + 1 : 0;
          repeticoes = classe === candidato ? repeticoes + 1 : 1; candidato = classe;
          // Consenso forte responde já; resultados menos firmes precisam de confirmação.
          if (p.confianca >= 0.85 || repeticoes >= 2) gesto = classe;
          elGesto.textContent = `${gesto ? CLASSES[gesto - 1] : 'Não reconhecido'} (${Math.round(p.confianca * 100)}%)`;
        }).catch(erro => { gesto = 0; mostrar(`Falha na IA: ${erro.message}`); })
          .finally(() => { ocupado = false; });
      }
    } catch (erro) {
      gesto = 0; mostrar(`Falha na captura/PDI: ${erro.message}`);
    }
  }
  if (agora - ultimaPrevisao > 1200) gesto = 0;
  const comando = teclas.has('ArrowDown') ? 2 : teclas.has('Space') || teclas.has('ArrowUp') ? 1 : gesto;
  mundo.atualizar(dt, treino.classe >= 0 ? 0 : comando);
  const fase = mundo.jogo.fase;
  document.getElementById('situacao').textContent = fase === 'fim' ? 'Colisão! Tente novamente.' : fase === 'jogando' ? 'Pule os cactos • agache sob os pássaros' : 'Treine os gestos ou jogue com o teclado';
  stats.end(); quadro++; requestAnimationFrame(animar);
}
requestAnimationFrame(animar);
iniciarCamera().catch(erro => {
  mostrar(`Câmera/IA indisponível: ${erro.message}. Você pode jogar com o teclado.`);
});
