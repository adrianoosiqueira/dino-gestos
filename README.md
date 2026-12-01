# Dino 2D por gestos

Jogo inspirado no dinossauro do Chrome, com arte desenhada em Canvas 2D, cactos, pássaros, colisões, pontuação, recorde local e dificuldade progressiva.

## Executar

Requer Node.js 20.19+ ou 22.12+.

```powershell
npm.cmd install
npm.cmd run dev
```

Abra o endereço exibido pelo Vite. A webcam funciona em localhost ou HTTPS. É necessário acesso à internet para baixar os pesos da MobileNet.

## Jogar

1. Permita o acesso à câmera e aguarde o carregamento.
2. Escolha dois gestos diferentes, de sua preferência.
3. Mostre o primeiro gesto e segure **Meu gesto · Pular** por cerca de 1–2 segundos.
4. Mostre o segundo gesto e segure **Meu gesto · Agachar**. Colete pelo menos 12 exemplos de cada classe; o limite é 80 por classe. O status avisa quando ambas estiverem prontas.
5. Clique em Jogar / Reiniciar. Não é necessário treinar um gesto neutro.

- **Seu gesto de pular:** inicia um salto e repete ao aterrissar enquanto o gesto for reconhecido.
- **Seu gesto de agachar:** mantém o dinossauro agachado enquanto o gesto for reconhecido.
- **Cactos:** pule por cima.
- **Pássaros:** aparecem depois de oito segundos; agache para passar por baixo.
- **Teclado:** Espaço ou seta para cima pula; seta para baixo agacha. Funciona mesmo se a câmera não estiver disponível.

O classificador MobileNet + KNN compara a imagem inteira. Grave exemplos nas mesmas condições de fundo e iluminação em que vai jogar. O reconhecimento usa três vizinhos e tenta prever a cada quadro, mantendo apenas uma inferência em andamento. Resultados com pelo menos 85% de votos respondem imediatamente; os demais exigem duas previsões consecutivas, com limiar de 65%. A máscara de diagnóstico roda no máximo dez vezes por segundo e pausa durante o treino. A coleta tenta gravar um exemplo a cada 65 ms, dependendo do desempenho da máquina; varie um pouco a mão para não coletar somente imagens iguais. Exemplos ficam na memória e são perdidos ao atualizar a página. Treinar pausa a partida; clique em Jogar para começar uma nova.

## Arquivos

- `src/main.js`: webcam, treino, inferência, teclado e loop.
- `src/game.js`: física, geração de obstáculos, colisões e pontuação.
- `src/dino.js`: desenho do jogo em Canvas 2D.
- `src/capture.js`: captura espelhada de 320 × 240.
- `src/vision/model.js`: MobileNet e KNN com somente duas classes, pular e agachar.
- `src/vision/opencv.js`: suavização, HSV, limiarização, morfologia, contornos e momentos.
- `src/ui.js`: ajustes do PDI/IA e FPS.
- `src/scene/scene.js`: cena 3D original preservada como referência, fora da execução atual.

Nesta versão, a IA controla o jogo; o OpenCV exibe uma máscara de diagnóstico ajustável pelo painel. O objeto colorido não é necessário para jogar. A renderização usa Canvas 2D conforme solicitado. Para a entrega do enunciado N2, ainda seria necessário adaptar a renderização para cumprir o requisito de cena 3D e integrar a saída do PDI ao jogo.

## Verificações

```powershell
node --test src/game.test.js
npm.cmd run build
npm.cmd run preview
```

Os testes verificam repetição do salto sem neutro, troca para agachamento, passagem sob pássaros, colisão com cactos, reinício e geração de obstáculos. A precisão dos gestos depende de teste com a webcam e dos exemplos coletados.

## Créditos

Captura, PDI e classificador adaptados do **Tutorial — Nave 3D controlada pela webcam**, Daniel Corrêa Da Silva, 23/11/2026, fornecido em PDF. Referência acadêmica: **N2 — Processamento Digital de Imagens e Computação Gráfica**. Jogo inspirado no Dino do Chrome, com desenho próprio por primitivas. Código adaptado com auxílio do Codex (OpenAI).
