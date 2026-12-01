import { CHAO, DINO_X, criarJogo } from './game.js';
export function criarDino(canvas) {
  canvas.width = 960; canvas.height = 360;
  const ctx = canvas.getContext('2d');
  const jogo = criarJogo();
  let recorde = 0;
  try { recorde = Number(localStorage.getItem('dino-recorde')) || 0; } catch { /* opcional */ }
  const bloco = (x, y, w, h, cor = '#535956') => { ctx.fillStyle = cor; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  function desenhar() {
    ctx.fillStyle = '#fafbf7'; ctx.fillRect(0, 0, 960, 360);
    for (let i = 0; i < 5; i++) {
      const x = ((i * 240 - jogo.tempo * 18) % 1200 + 1200) % 1200 - 100;
      bloco(x, 75 + (i % 2) * 32, 58, 2, '#d5dad0');
      bloco(x + 14, 65 + (i % 2) * 32, 27, 10, '#e9ece3');
    }
    bloco(0, CHAO, 960, 2, '#9ca394');
    for (let i = 0; i < 40; i++) {
      const x = ((i * 37 - jogo.tempo * jogo.velocidade) % 1200 + 1200) % 1200;
      bloco(x, CHAO + 8 + (i % 3) * 6, 5 + i % 9, 2, '#c9cfbf');
    }
    const x = DINO_X, y = CHAO - jogo.y;
    const perna = jogo.fase === 'jogando' && jogo.y === 0 ? Math.floor(jogo.tempo * 13) % 2 : 0;
    if (jogo.agachado) {
      bloco(x + 8, y - 26, 40, 18); bloco(x + 39, y - 30, 28, 18);
      bloco(x, y - 32, 15, 14); bloco(x + 13, y - 10, 9, 10);
      bloco(x + 39, y - 10, 9, 10); bloco(x + 58, y - 27, 4, 4, '#fafbf7');
    } else {
      bloco(x + 19, y - 60, 29, 23); bloco(x + 20, y - 40, 17, 25);
      bloco(x + 9, y - 31, 25, 19); bloco(x + 3, y - 36, 11, 13);
      bloco(x - 2, y - 44, 7, 15); bloco(x + 33, y - 30, 13, 5);
      bloco(x + 43, y - 27, 4, 7); bloco(x + 38, y - 55, 4, 4, '#fafbf7');
      bloco(x + 37, y - 42, 12, 3, '#fafbf7');
      bloco(x + 12, y - 14, 7, perna ? 8 : 14); bloco(x + 27, y - 14, 7, perna ? 14 : 8);
      bloco(x + (perna ? 27 : 12), y - 4, 13, 4);
    }
    for (const o of jogo.obstaculos) {
      if (o.tipo === 'cacto') {
        bloco(o.x + o.w / 2 - 5, o.y, 10, o.h);
        bloco(o.x, o.y + 12, 7, 20); bloco(o.x, o.y + 26, o.w / 2, 6);
        bloco(o.x + o.w - 7, o.y + 7, 7, 20); bloco(o.x + o.w / 2, o.y + 21, o.w / 2, 6);
      } else {
        bloco(o.x + 10, o.y + 10, 31, 11); bloco(o.x, o.y + 7, 18, 8);
        bloco(o.x + 23, o.y + (Math.sin(jogo.tempo * 18) > 0 ? -6 : 17), 12, 18);
      }
    }
    ctx.font = 'bold 18px monospace'; ctx.textAlign = 'right'; ctx.fillStyle = '#535956';
    ctx.fillText(`HI ${String(Math.floor(recorde)).padStart(5, '0')}   ${String(Math.floor(jogo.pontos)).padStart(5, '0')}`, 930, 32);
    if (jogo.fase !== 'jogando') {
      ctx.textAlign = 'center'; ctx.font = 'bold 25px monospace';
      ctx.fillText(jogo.fase === 'fim' ? 'FIM DE JOGO' : 'DINO • CONTROLE POR GESTOS', 480, 142);
      ctx.font = '15px monospace';
      ctx.fillText(jogo.fase === 'fim' ? 'Clique em Jogar novamente' : 'Treine os gestos e clique em Jogar', 480, 174);
    }
  }
  return { jogo, atualizar(dt, gesto) {
    let restante = Math.min(dt, 0.1);
    while (restante > 0) { const passo = Math.min(restante, 1 / 120); jogo.atualizar(passo, gesto); restante -= passo; }
    if (jogo.pontos > recorde) {
      recorde = jogo.pontos;
      if (jogo.fase === 'fim') { try { localStorage.setItem('dino-recorde', String(Math.floor(recorde))); } catch { /* opcional */ } }
    }
    desenhar();
  } };
}
