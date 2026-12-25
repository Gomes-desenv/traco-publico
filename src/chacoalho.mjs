// Detects a "shake the can" gesture: quick back-and-forth pointer movement.
const janela = 450;
const minimoPasso = 5;
const viradasNecessarias = 3;

export function criarDetector() {
  return { x: null, direcao: 0, viradas: [] };
}

export function registrarMovimento(detector, x, tempo) {
  if (detector.x == null) {
    detector.x = x;
    return false;
  }
  const delta = x - detector.x;
  if (Math.abs(delta) < minimoPasso) return false;
  detector.x = x;
  const direcao = Math.sign(delta);
  if (detector.direcao && direcao !== detector.direcao) detector.viradas.push(tempo);
  detector.direcao = direcao;
  detector.viradas = detector.viradas.filter((momento) => tempo - momento <= janela);
  if (detector.viradas.length < viradasNecessarias) return false;
  detector.viradas = [];
  return true;
}
