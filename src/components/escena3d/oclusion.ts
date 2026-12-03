// Oclusión ambiental: oscurece rincones, uniones y ranuras (donde la luz del entorno llega menos), como en una
// foto. Usa el GTAO que trae three.js (examples/jsm/postprocessing, misma licencia MIT que three) con la profundidad
// del render normal, sin volver a dibujar la escena para sacar normales: así cuesta poco más que un render.
// Lo transparente que no escribe profundidad (el vidrio aclarado de "ver a través", las zonas verdes) no tapa: la
// sombra se calcula sobre lo que está detrás.
import * as THREE from 'three';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export class Oclusion {
  /** La escena con su profundidad, en color lineal (el tono y el sRGB los pone `salida`). */
  private readonly escenaRT: THREE.WebGLRenderTarget;
  /** La escena ya multiplicada por la oclusión. */
  private readonly mezclaRT: THREE.WebGLRenderTarget;
  private readonly gtao: GTAOPass;
  private readonly salida = new OutputPass();
  private readonly tam = new THREE.Vector2();

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    escena: THREE.Scene,
    camara: THREE.PerspectiveCamera,
  ) {
    const profundidad = new THREE.DepthTexture(1, 1);
    this.escenaRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: profundidad });
    this.mezclaRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.gtao = new GTAOPass(escena, camara, 1, 1, { depthTexture: profundidad });
    this.gtao.blendIntensity = 0.9;
    this.salida.renderToScreen = true;
    this.radio(2);
  }

  /** Alcance de la oclusión en centímetros: poco en la placa (ranuras y componentes), más en el escritorio. */
  radio(cm: number) {
    this.gtao.updateGtaoMaterial({ radius: cm, thickness: cm, distanceExponent: 1.4, scale: 1.1, samples: 16 });
    this.gtao.updatePdMaterial({ radius: 6 });
  }

  /** Llamar después de `renderer.setSize`: toma el tamaño real del lienzo (con la densidad de píxeles). */
  ajustar() {
    const { x, y } = this.renderer.getDrawingBufferSize(this.tam);
    this.escenaRT.setSize(x, y);
    this.mezclaRT.setSize(x, y);
    this.gtao.setSize(x, y);
    this.salida.setSize(x, y);
  }

  dibujar(escena: THREE.Scene, camara: THREE.Camera) {
    this.renderer.setRenderTarget(this.escenaRT);
    this.renderer.render(escena, camara);
    this.gtao.render(this.renderer, this.mezclaRT, this.escenaRT, 0, false);
    // Con renderToScreen la salida va al lienzo; el primer búfer no se usa
    this.salida.render(this.renderer, this.escenaRT, this.mezclaRT, 0, false);
  }

  dispose() {
    this.gtao.dispose();
    this.salida.dispose();
    this.escenaRT.depthTexture?.dispose();
    this.escenaRT.dispose();
    this.mezclaRT.dispose();
  }
}
