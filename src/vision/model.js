// Classificador de gestos treinado no navegador (transfer learning).
// A MobileNet pré-treinada extrai um vetor de características (embedding)
// de cada quadro; um KNN compara esse vetor com os exemplos gravados pelo usuário.
import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';
export const CLASSES = ['Pular', 'Agachar'];
export class ClassificadorGestos {
  constructor() {
    this.modelo = null;
    this.embeddings = []; // tf.Tensor1D normalizados
    this.rotulos = []; // índice da classe de cada exemplo
    this.matriz = null; // todos os embeddings empilhados [n, d]
    this.contagem = CLASSES.map(() => 0);
    this.matrizDesatualizada = true;
  }
  async carregar() {
    await tf.setBackend('webgl');
    await tf.ready();
    // alpha 0.5 = versão menor e mais rápida da MobileNet v2
    this.modelo = await mobilenet.load({ version: 2, alpha: 0.5 });
  }
  get total() {
    return this.embeddings.length;
  }
  // Extrai o embedding do quadro e normaliza (norma L2 = 1),
  // assim o produto escalar entre dois vetores é a similaridade do cosseno.
  extrair(canvas) {
    return tf.tidy(() => {
      const e = this.modelo.infer(canvas, true).squeeze();
      return e.div(e.norm().maximum(1e-8));
    });
  }
  adicionarExemplo(canvas, classe) {
    this.embeddings.push(this.extrair(canvas));
    this.rotulos.push(classe);
    this.contagem[classe]++;
    // Empilha apenas ao prever: evita reconstruir a matriz a cada amostra de treino.
    this.matrizDesatualizada = true;
  }
  limpar() {
    this.embeddings.forEach((t) => t.dispose());
    if (this.matriz) this.matriz.dispose();
    this.embeddings = [];
    this.rotulos = [];
    this.matriz = null;
    this.matrizDesatualizada = true;
    this.contagem = CLASSES.map(() => 0);
  }
  // KNN: pega os k exemplos mais parecidos e faz votação
  async prever(canvas, k = 3) {
    if (this.total === 0) return null;
    if (this.matrizDesatualizada) {
      if (this.matriz) this.matriz.dispose();
      this.matriz = tf.stack(this.embeddings);
      this.matrizDesatualizada = false;
    }
    const similaridades = tf.tidy(() => {
      const q = this.extrair(canvas); // [d]
      return this.matriz.matMul(q.expandDims(1)).squeeze([1]); // [n]
    });
    // Preserva os rótulos se o usuário limpar ou treinar durante a leitura da GPU.
    const rotulos = [...this.rotulos];
    const sims = await similaridades.data(); // leitura assíncrona da GPU
    similaridades.dispose();
    const kReal = Math.min(k, sims.length);
    const indices = Array.from(sims.keys())
      .sort((a, b) => sims[b] - sims[a])
      .slice(0, kReal);
    const votos = CLASSES.map(() => 0);
    indices.forEach((i) => votos[rotulos[i]]++);
    const classe = votos.indexOf(Math.max(...votos));
    return { classe, confianca: votos[classe] / kReal };
  }
}
