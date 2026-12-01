import test from 'node:test';
import assert from 'node:assert/strict';
import { criarJogo, CHAO, DINO_X } from './game.js';

function avancar(jogo, segundos, gesto = 0) {
  for (let i = 0; i < Math.round(segundos * 120); i++) jogo.atualizar(1 / 120, gesto);
}
test('gesto de pular repete ao aterrissar sem exigir neutro', () => {
  const jogo = criarJogo(); jogo.iniciar();
  jogo.proximo = 100;
  avancar(jogo, 0.1, 1); assert.ok(jogo.y > 0);
  avancar(jogo, 0.7, 1); assert.ok(jogo.y > 0);
  avancar(jogo, 0.9, 2); assert.equal(jogo.y, 0); assert.equal(jogo.agachado, true);
  avancar(jogo, 0.1, 1); assert.ok(jogo.y > 0); assert.equal(jogo.agachado, false);
});
test('gesto de agachar permite passar sob pássaro, em pé colide', () => {
  for (const gesto of [0, 2]) {
    const jogo = criarJogo(); jogo.iniciar();
    jogo.obstaculos.push({ x: DINO_X + 10, y: CHAO - 57, w: 52, h: 24, tipo: 'passaro' });
    avancar(jogo, 0.01, gesto);
    assert.equal(jogo.fase, gesto === 2 ? 'jogando' : 'fim');
  }
});
test('cacto colide no chão, salto evita e reinício limpa estado', () => {
  const jogo = criarJogo(); jogo.iniciar();
  jogo.obstaculos.push({ x: DINO_X + 20, y: CHAO - 48, w: 30, h: 48, tipo: 'cacto' });
  avancar(jogo, 0.01); assert.equal(jogo.fase, 'fim');
  jogo.iniciar(); assert.equal(jogo.pontos, 0); assert.equal(jogo.obstaculos.length, 0);
  avancar(jogo, 0.15, 1);
  jogo.obstaculos.push({ x: DINO_X + 20, y: CHAO - 48, w: 30, h: 48, tipo: 'cacto' });
  avancar(jogo, 0.1, 1); assert.equal(jogo.fase, 'jogando');
});
test('gera obstáculos e aumenta a dificuldade', () => {
  const jogo = criarJogo(() => 0.8); jogo.iniciar();
  avancar(jogo, 1.9); assert.equal(jogo.obstaculos[0].tipo, 'cacto');
  jogo.obstaculos = []; jogo.tempo = 10; jogo.proximo = 0;
  avancar(jogo, 0.01); assert.equal(jogo.obstaculos[0].tipo, 'passaro');
  assert.ok(jogo.velocidade > 300);
});
