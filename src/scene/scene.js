// Cena 3D com Three.js: nave, escudo, campo de estrelas e um "monitor"
// que exibe, como textura, a imagem processada pelo OpenCV.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const NUM_ESTRELAS = 2000;
function criarNave() {
  const nave = new THREE.Group();
  const casco = new THREE.Mesh(
    new THREE.ConeGeometry(0.5, 2.2, 16),
    new THREE.MeshStandardMaterial({ color: 0xb0bec5, metalness: 0.7, roughness: 0.3 }),
  );
  casco.rotation.x = -Math.PI / 2; // ponta voltada para -Z (para frente)
  nave.add(casco);
  const asas = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.08, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x3949ab, metalness: 0.5, roughness: 0.4 }),
  );
  asas.position.z = 0.4;
  nave.add(asas);
  const cabine = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x80deea, emissive: 0x006064, roughness: 0.1 }),
  );
  cabine.position.set(0, 0.25, -0.2);
  nave.add(cabine);
  // Chama do motor: o brilho aumenta no modo turbo
  const chama = new THREE.Mesh(
    new THREE.ConeGeometry(0.3, 0.9, 12),
    new THREE.MeshBasicMaterial({ color: 0xff9100, transparent: true, opacity: 0.8 }),
  );
  chama.rotation.x = Math.PI / 2;
  chama.position.z = 1.5;
  nave.add(chama);
  const luzMotor = new THREE.PointLight(0xff9100, 2, 6);
  luzMotor.position.z = 1.6;
  nave.add(luzMotor);
  // Escudo: esfera translúcida que aparece com o gesto "punho"
  const escudo = new THREE.Mesh(
    new THREE.SphereGeometry(1.8, 32, 16),
    new THREE.MeshPhongMaterial({
      color: 0x40c4ff,
      emissive: 0x01579b,
      transparent: true,
      opacity: 0.35,
      shininess: 100,
      side: THREE.DoubleSide,
    }),
  );
  escudo.scale.setScalar(0.001);
  nave.add(escudo);
  return { nave, chama, luzMotor, escudo };
}
function criarEstrelas() {
  const posicoes = new Float32Array(NUM_ESTRELAS * 3);
  for (let i = 0; i < NUM_ESTRELAS; i++) {
    posicoes[i * 3] = THREE.MathUtils.randFloatSpread(60);
    posicoes[i * 3 + 1] = THREE.MathUtils.randFloatSpread(40);
    posicoes[i * 3 + 2] = THREE.MathUtils.randFloat(-80, 10);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.BufferAttribute(posicoes, 3));
  const material = new THREE.PointsMaterial({ color: 0xffffff, size: 0.12 });
  return new THREE.Points(geometria, material);
}
function criarMonitor(canvasMascara) {
  // CanvasTexture: a textura é lida do canvas onde o OpenCV.js desenha (cv.imshow)
  const textura = new THREE.CanvasTexture(canvasMascara);
  textura.colorSpace = THREE.SRGBColorSpace;
  const monitor = new THREE.Group();
  const tela = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 3),
    new THREE.MeshBasicMaterial({ map: textura }),
  );
  const moldura = new THREE.Mesh(
    new THREE.BoxGeometry(4.3, 3.3, 0.15),
    new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.6, roughness: 0.5 }),
  );
  moldura.position.z = -0.1;
  monitor.add(moldura, tela);
  monitor.position.set(-9, 6, -8);
  monitor.rotation.y = Math.PI / 8;
  return { monitor, textura };
}
export function criarCena(container, canvasMascara) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060f);
  scene.fog = new THREE.Fog(0x05060f, 25, 70);
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 5, 14);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 3, 0);
  // Iluminação: luz ambiente hemisférica + luz direcional (+ luz pontual do motor)
  scene.add(new THREE.HemisphereLight(0x8c9eff, 0x1a1a2e, 0.8));
  const sol = new THREE.DirectionalLight(0xffffff, 2);
  sol.position.set(5, 10, 7);
  scene.add(sol);
  const grade = new THREE.GridHelper(40, 40, 0x3949ab, 0x1a237e);
  grade.position.y = -1;
  scene.add(grade);
  const { nave, chama, luzMotor, escudo } = criarNave();
  scene.add(nave);
  const estrelas = criarEstrelas();
  scene.add(estrelas);
  const { monitor, textura } = criarMonitor(canvasMascara);
  scene.add(monitor);
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  const alvo = new THREE.Vector3();
  let tempo = 0;
  // Chamado a cada quadro com os dados vindos do PDI e da IA
  function atualizar(dt, estado) {
    tempo += dt;
    // Posição da nave a partir do centróide do objeto (coordenadas 0..1 da imagem)
    if (estado.encontrado) {
      alvo.x = (estado.x - 0.5) * 14; // esquerda/direita
      alvo.y = (1 - estado.y) * 7; // em cima/embaixo (y da imagem cresce para baixo)
      // Área do objeto ~ distância até a câmera: objeto maior -> nave mais perto
      const proximidade = THREE.MathUtils.clamp((estado.area - 0.005) / 0.06, 0, 1);
      alvo.z = THREE.MathUtils.lerp(-4, 5, proximidade);
    }
    const anteriorX = nave.position.x;
    nave.position.lerp(alvo, 1 - Math.exp(-6 * dt)); // suavização independente do FPS
    // Inclinação lateral proporcional à velocidade horizontal
    const vx = (nave.position.x - anteriorX) / Math.max(dt, 1e-3);
    nave.rotation.z = THREE.MathUtils.lerp(nave.rotation.z, -vx * 0.08, 0.1);
    nave.rotation.x = Math.sin(tempo * 2) * 0.05; // flutuação
    // Gestos reconhecidos pela IA
    const turbo = estado.gesto === 1;
    const comEscudo = estado.gesto === 2;
    const escalaChama = turbo ? 2.2 : 1 + Math.sin(tempo * 30) * 0.1;
    chama.scale.set(1, escalaChama, 1);
    chama.material.color.set(turbo ? 0x00e5ff : 0xff9100);
    luzMotor.color.copy(chama.material.color);
    luzMotor.intensity = turbo ? 8 : 2;
    const escalaEscudo = comEscudo ? 1 : 0.001;
    escudo.scale.lerp(new THREE.Vector3(escalaEscudo, escalaEscudo, escalaEscudo), 0.15);
    escudo.rotation.y += dt;
    // Estrelas vêm em direção à câmera; no turbo, 4x mais rápido
    const velocidade = (turbo ? 60 : 15) * dt;
    const pos = estrelas.geometry.attributes.position;
    for (let i = 0; i < NUM_ESTRELAS; i++) {
      let z = pos.getZ(i) + velocidade;
      if (z > 10) z = -80;
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;
    // Avisa o Three.js que o canvas do OpenCV mudou
    textura.needsUpdate = true;
    controls.update();
  }
  return { renderer, scene, camera, atualizar };
}
