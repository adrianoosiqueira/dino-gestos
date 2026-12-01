export const CHAO = 290;
export const DINO_X = 115;
export function criarJogo(aleatorio = Math.random) {
  const jogo = { fase: 'pronto', y: 0, vy: 0, agachado: false, pontos: 0, velocidade: 300, obstaculos: [], tempo: 0, proximo: 1.8 };
  jogo.iniciar = () => {
    Object.assign(jogo, { fase: 'jogando', y: 0, vy: 0, agachado: false, pontos: 0, velocidade: 300, obstaculos: [], tempo: 0, proximo: 1.8 });
  };
  jogo.caixaDino = () => ({ x: DINO_X + 7, y: CHAO - jogo.y - (jogo.agachado ? 27 : 56), w: jogo.agachado ? 57 : 33, h: jogo.agachado ? 25 : 53 });
  jogo.atualizar = (dt, gesto = 0) => {
    const pedirPulo = gesto === 1;
    if (jogo.fase !== 'jogando') return;
    jogo.agachado = gesto === 2 && jogo.y === 0;
    if (pedirPulo && jogo.y === 0) { jogo.vy = 680; jogo.agachado = false; }
    jogo.vy -= 1850 * dt;
    jogo.y = Math.max(0, jogo.y + jogo.vy * dt);
    if (jogo.y === 0) jogo.vy = 0;
    jogo.tempo += dt;
    jogo.pontos += dt * 10;
    jogo.velocidade = Math.min(540, 300 + jogo.tempo * 4);
    jogo.proximo -= dt;
    if (jogo.proximo <= 0) {
      const passaro = jogo.tempo > 8 && aleatorio() > 0.55;
      const w = passaro ? 52 : 26 + Math.floor(aleatorio() * 18);
      const h = passaro ? 24 : 40 + Math.floor(aleatorio() * 18);
      jogo.obstaculos.push({ x: 960, y: passaro ? CHAO - 57 : CHAO - h, w, h, tipo: passaro ? 'passaro' : 'cacto' });
      jogo.proximo = 1.5 + aleatorio() * 0.8;
    }
    const d = jogo.caixaDino();
    for (const o of jogo.obstaculos) {
      o.x -= jogo.velocidade * dt;
      if (d.x < o.x + o.w && d.x + d.w > o.x && d.y < o.y + o.h && d.y + d.h > o.y) jogo.fase = 'fim';
    }
    jogo.obstaculos = jogo.obstaculos.filter(o => o.x + o.w > 0);
  };
  return jogo;
}
