/* Portafolio v2 · cisterna 3D (Three.js). La cámara rodea la cisterna con el scroll. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const lienzo = document.getElementById('lienzo-cisterna');
const seccion = document.getElementById('perfil');
const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function iniciar() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    seccion.classList.add('sin-3d');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog(0x06121a, 14, 34);
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.85;

  const camara = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

  /* ---------- Cisterna (modelo GLB) ---------- */
  // Tracto + semirremolque cisterna preparados en Blender; créditos en assets/modelos/CREDITOS.md
  const camion = new THREE.Group();
  const BRILLO = { White_Light: [0xfff0cc, 3.2], Yellow_Loght_Black: [0xffc46b, 2.4], Red_Light_Back: [0xd83a2a, 2.2], Rear_Light: [0xd83a2a, 2.2] };
  new GLTFLoader().load('assets/modelos/cisterna-ligero.glb', (gltf) => {
    const modelo = gltf.scene;
    modelo.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material, luz = BRILLO[m.name];
      if (luz) { m.emissive = new THREE.Color(luz[0]); m.emissiveIntensity = luz[1]; }
      if (m.name === 'Main_Tank') { m.envMapIntensity = 1.35; }
    });
    modelo.rotation.y = Math.PI / 2;
    modelo.scale.setScalar(0.8);
    modelo.position.set(5.3, 0, 0);
    camion.add(modelo);
    seccion.classList.add('con-modelo');
    pedir();
  }, undefined, () => { seccion.classList.add('sin-3d'); });
  camion.position.set(-0.5, 0, 0);
  escena.add(camion);

  // Sombra de contacto bajo el camión
  const cs = document.createElement('canvas'); cs.width = 256; cs.height = 64;
  const xs = cs.getContext('2d'); const gs = xs.createRadialGradient(128, 32, 0, 128, 32, 128);
  gs.addColorStop(0, 'rgba(0,0,0,.85)'); gs.addColorStop(0.6, 'rgba(0,0,0,.45)'); gs.addColorStop(1, 'rgba(0,0,0,0)');
  xs.fillStyle = gs; xs.save(); xs.translate(128, 32); xs.scale(1, 0.25); xs.translate(-128, -32); xs.fillRect(0, -200, 256, 464); xs.restore();
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 4.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cs), transparent: true, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.set(-0.5, 0.014, 0); escena.add(sombra);

  /* ---------- Suelo y ruta ---------- */
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x0a1720, roughness: 1, metalness: 0, envMapIntensity: 0 }));
  suelo.rotation.x = -Math.PI / 2; escena.add(suelo);
  const trazos = new THREE.Group();
  const trazoMat = new THREE.MeshBasicMaterial({ color: 0x2ec4b6 });
  for (let i = 0; i < 26; i++) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.09), trazoMat);
    t.rotation.x = -Math.PI / 2; t.position.set(-39 + i * 3, 0.012, 2.6); trazos.add(t);
  }
  escena.add(trazos);
  const borde = new THREE.Mesh(new THREE.PlaneGeometry(120, 0.05), new THREE.MeshBasicMaterial({ color: 0x8fe3b0, transparent: true, opacity: 0.5 }));
  borde.rotation.x = -Math.PI / 2; borde.position.set(0, 0.012, -2.6); escena.add(borde);

  // Charco de luz bajo la cisterna
  const cl = document.createElement('canvas'); cl.width = cl.height = 256;
  const cx = cl.getContext('2d'); const gr = cx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(143,227,176,.34)'); gr.addColorStop(0.45, 'rgba(46,196,182,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
  const charco = new THREE.Mesh(new THREE.PlaneGeometry(22, 9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cl), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  charco.rotation.x = -Math.PI / 2; charco.position.set(0, 0.008, 0); escena.add(charco);

  /* ---------- Luces ---------- */
  const clave = new THREE.DirectionalLight(0xffc98a, 2.6); clave.position.set(6, 8, 7); escena.add(clave);
  const contra = new THREE.DirectionalLight(0x2ec4b6, 1.5); contra.position.set(-8, 4, -7); escena.add(contra);
  const relleno = new THREE.HemisphereLight(0x35566b, 0x060d12, 0.9); escena.add(relleno);
  const luzFaro = new THREE.SpotLight(0xffe6b8, 60, 22, 0.5, 0.6, 1.4);
  luzFaro.position.set(5.3, 1.2, 0); luzFaro.target.position.set(14, 0, 0); escena.add(luzFaro, luzFaro.target);

  /* ---------- Cámara guiada por el scroll ---------- */
  // Tres vistas: frente 3/4 (seguridad), lateral (ambiente y calidad), trasera con el panel (datos)
  const VISTAS = [
    { ang: 0.72, radio: 17, alto: 3.4, mira: [0.2, 1.45, 0] },
    { ang: 1.5, radio: 19.5, alto: 2.4, mira: [0, 1.45, 0] },
    { ang: 2.5, radio: 15.5, alto: 3.0, mira: [-1.0, 1.45, 0] }
  ];
  const mezcla = (a, b, t) => a + (b - a) * t;
  const suave = (t) => t * t * (3 - 2 * t);
  const estado = { p: 0 };
  const mira = new THREE.Vector3();

  function colocar(p, tiempo) {
    const f = Math.min(0.9999, Math.max(0, p)) * (VISTAS.length - 1);
    const i = Math.floor(f), t = suave(f - i), a = VISTAS[i], b = VISTAS[i + 1];
    const ang = mezcla(a.ang, b.ang, t) + Math.sin(tiempo * 0.25) * 0.035;
    const radio = mezcla(a.radio, b.radio, t) * (angosto ? 1.75 : ajuste);
    const alto = mezcla(a.alto, b.alto, t) + Math.sin(tiempo * 0.4) * 0.06;
    camara.position.set(Math.cos(ang) * radio, alto, Math.sin(ang) * radio);
    mira.set(mezcla(a.mira[0], b.mira[0], t), mezcla(a.mira[1], b.mira[1], t), 0);
    camara.lookAt(mira);
  }

  let angosto = false, visible = true, pendiente = true, ajuste = 1;
  function medir() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h) return;
    angosto = w / h < 1.15;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    // En pantallas anchas la cisterna se corre a la izquierda para dejar sitio al texto
    const col = document.querySelector('.perfil__columna');
    const libre = col ? col.getBoundingClientRect().left - lienzo.getBoundingClientRect().left : w * 0.58;
    if (angosto || libre < w * 0.3) { camara.clearViewOffset(); ajuste = 1; }
    else { camara.setViewOffset(w, h, Math.max(0, (w - libre) / 2), 0, w, h); ajuste = Math.max(1, (h / libre) * 1.14); }
    camara.updateProjectionMatrix();
    pendiente = true;
  }
  function pedir() { pendiente = true; }
  new ResizeObserver(medir).observe(lienzo);
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; pendiente = true; }, { rootMargin: '20% 0px' }).observe(seccion);
  medir();

  const reloj = new THREE.Clock();
  function cuadro() {
    requestAnimationFrame(cuadro);
    if (!visible) return;
    const meta = (window.__perfil && window.__perfil.progreso) || 0;
    const dif = meta - estado.p;
    if (quieto) {
      if (Math.abs(dif) < 0.0005 && !pendiente) return;
      estado.p = meta;
    } else {
      estado.p += dif * 0.08;
    }
    const tiempo = quieto ? 0 : reloj.getElapsedTime();
    colocar(estado.p, tiempo);
    trazos.position.x = -((estado.p * 40 + tiempo * 1.4) % 3);
    renderer.render(escena, camara);
    pendiente = false;
    if (!lienzo.dataset.listo) { lienzo.dataset.listo = '1'; }
  }
  cuadro();
}

if (lienzo && seccion) iniciar();
