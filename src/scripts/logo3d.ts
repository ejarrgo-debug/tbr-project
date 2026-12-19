/**
 * The TBR crown logo as real 3D chrome.
 *
 * Geometry is extruded from contours traced off the official artwork
 * (scripts/trace-logo.mjs → src/data/logo3d.json), so the silhouette is the
 * logo itself, not a re-drawing. The chrome reflects a procedural "arena"
 * environment (floodlight strips + one red courtside board) that slowly turns,
 * so light travels across the metal. On scroll the logo bursts into sparks
 * sampled from the same artwork; scrolling back reassembles it.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import data from '../data/logo3d.json';

type Shape = { outer: number[][]; holes: number[][][] };
interface Opts { anchor: HTMLElement; reduced: boolean }

export function initLogo3D(canvas: HTMLCanvasElement, { anchor, reduced }: Opts) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 10, 9000);
  camera.position.set(0, 0, 2600);

  /* ---------- Arena environment for the chrome to reflect ---------- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.MeshBasicMaterial({ color: 0x040406, side: THREE.BackSide })));
  const strip = (w: number, h: number, color: number, power: number, pos: [number, number, number], rot: [number, number, number]) => {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    m.color.multiplyScalar(power);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    s.position.set(...pos); s.rotation.set(...rot); s.lookAt(0, 0, 0);
    env.add(s);
  };
  // a soft studio gradient so the metal never reads as black
  const dome = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y * 0.5 + 0.5; vec3 c = mix(vec3(0.02,0.02,0.025), vec3(0.55,0.56,0.6), pow(h, 1.6)); c += vec3(0.9,0.1,0.15) * pow(max(0.0, -vP.y), 6.0) * 0.6; gl_FragColor = vec4(c, 1.0); }',
  }));
  env.add(dome);
  // overhead floodlight banks
  strip(150, 16, 0xffffff, 9, [0, 70, 30], [0, 0, 0]);
  strip(26, 110, 0xffffff, 5, [-70, 10, 40], [0, 0, 0]);
  strip(26, 110, 0xdfe6ff, 4, [74, 0, 40], [0, 0, 0]);
  strip(120, 10, 0xfff3e0, 4, [0, -15, 90], [0, 0, 0]);
  strip(80, 40, 0xffffff, 2.5, [0, 25, -85], [0, 0, 0]);
  strip(30, 30, 0xffffff, 6, [35, 40, 70], [0, 0, 0]);
  // the courtside LED board, in blade red
  strip(140, 10, 0xe3182c, 7, [10, -55, 50], [0, 0, 0]);
  strip(14, 70, 0xe3182c, 3, [-60, -30, -60], [0, 0, 0]);
  const envMap = pmrem.fromScene(env, 0.02).texture;
  scene.environment = envMap;

  /* ---------- Brushed-metal micro detail (procedural normal map) ---------- */
  const brushed = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d')!;
    g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      const y = Math.random() * 512; const v = 128 + (Math.random() - 0.5) * 34;
      g.fillStyle = `rgba(128,${v | 0},255,0.35)`; g.fillRect(0, y, 512, 0.5 + Math.random() * 1.5);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.004, 0.004);
    return t;
  })();

  /* ---------- Geometry from the traced artwork ---------- */
  const W = data.w, H = data.h;
  const toShape = (s: Shape) => {
    const pt = ([x, y]: number[]) => new THREE.Vector2(x - W / 2, H / 2 - y);
    const shape = new THREE.Shape(s.outer.map(pt));
    s.holes.forEach((h) => shape.holes.push(new THREE.Path(h.map(pt))));
    return shape;
  };
  const DEPTH = 30;
  const extrude = { depth: DEPTH, bevelEnabled: true, bevelThickness: 5, bevelSize: 1.8, bevelSegments: 5, curveSegments: 1 };
  const chromeGeo = new THREE.ExtrudeGeometry((data.chrome as Shape[]).map(toShape), extrude);
  const redGeo = new THREE.ExtrudeGeometry((data.red as Shape[]).map(toShape), { ...extrude, depth: DEPTH + 14 });
  chromeGeo.translate(0, 0, -DEPTH / 2); redGeo.translate(0, 0, -DEPTH / 2 - 2);
  // ExtrudeGeometry UVs are in shape units; that suits the tiny brushed repeat.

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f1f4, metalness: 1, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08,
    normalMap: brushed, normalScale: new THREE.Vector2(0.18, 0.18), envMapIntensity: 1.35, transparent: true,
  });
  const redMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4101f, metalness: 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05,
    emissive: 0x4a0007, envMapIntensity: 1.2, transparent: true,
  });
  const logo = new THREE.Group();
  logo.add(new THREE.Mesh(chromeGeo, chromeMat), new THREE.Mesh(redGeo, redMat));
  scene.add(logo);

  // a red rim light that sweeps behind the logo
  const rim = new THREE.PointLight(0xff2236, 0, 1600, 1.4);
  rim.position.set(300, -120, -260);
  scene.add(rim);

  /* ---------- Sparks sampled from the same artwork ---------- */
  const pts: number[] = []; const dirs: number[] = []; const seeds: number[] = []; const hot: number[] = [];
  const addSparks = (arr: number[], isRed: number) => {
    for (let i = 0; i < arr.length; i += 2) {
      const x = arr[i] - W / 2, y = H / 2 - arr[i + 1];
      pts.push(x, y, DEPTH / 2 + 4);
      // burst outward from the blade's crossing point, toward the viewer, with spread
      const ox = x - 120, oy = y + 20;
      const len = Math.hypot(ox, oy) || 1;
      const sp = 0.55 + Math.random() * 0.9;
      dirs.push((ox / len) * sp + (Math.random() - 0.5) * 0.9, (oy / len) * sp + (Math.random() - 0.2) * 0.9, 0.4 + Math.random() * 1.6);
      seeds.push(Math.random());
      hot.push(isRed);
    }
  };
  addSparks(data.sparks.chrome, 0);
  addSparks(data.sparks.red, 1);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  sparkGeo.setAttribute('aDir', new THREE.Float32BufferAttribute(dirs, 3));
  sparkGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
  sparkGeo.setAttribute('aRed', new THREE.Float32BufferAttribute(hot, 1));
  const sparkMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uP: { value: 0 }, uTime: { value: 0 }, uScale: { value: 1 }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader: /* glsl */ `
      uniform float uP; uniform float uTime; uniform float uScale; uniform float uPR;
      attribute vec3 aDir; attribute float aSeed; attribute float aRed;
      varying float vLife; varying float vRed; varying float vSeed;
      void main() {
        float p = clamp(uP * (0.75 + aSeed * 0.5), 0.0, 1.0);
        float e = 1.0 - pow(1.0 - p, 2.2);              // fast out, slow drift
        vec3 pos = position + aDir * e * (120.0 + aSeed * 560.0);
        pos.y -= p * p * 420.0;                           // gravity
        pos.x += sin(uTime * 2.0 + aSeed * 40.0) * 14.0 * p;  // flutter
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        vLife = p; vRed = aRed; vSeed = aSeed;
        float size = (2.6 + aSeed * 5.5) * (1.0 - p * 0.55);
        gl_PointSize = size * uPR * uScale * (2600.0 / -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uP;
      varying float vLife; varying float vRed; varying float vSeed;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float core = smoothstep(0.5, 0.0, d);
        vec3 white = vec3(1.0, 0.97, 0.9);
        vec3 amber = vec3(1.0, 0.55, 0.18);
        vec3 red = vec3(0.89, 0.09, 0.17);
        vec3 c = mix(white, amber, smoothstep(0.05, 0.45, vLife));
        c = mix(c, red, max(vRed, smoothstep(0.35, 0.9, vLife)));
        float a = core * smoothstep(0.0, 0.05, uP) * (1.0 - smoothstep(0.55, 1.0, vLife));
        a *= 0.65 + 0.35 * sin(vSeed * 90.0 + vLife * 40.0);  // twinkle
        gl_FragColor = vec4(c * (1.2 + core), a);
      }`,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  logo.add(sparks);

  /* ---------- Fit the logo to its anchor box in the page ---------- */
  let cw = 1, ch = 1;
  const fit = () => {
    const r = canvas.getBoundingClientRect();
    cw = Math.max(1, r.width); ch = Math.max(1, r.height);
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch; camera.updateProjectionMatrix();
    const a = anchor.getBoundingClientRect();
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const k = visH / ch; // world units per CSS pixel at z=0
    const s = (a.width * k) / W;
    logo.scale.setScalar(s);
    base.x = (a.left + a.width / 2 - r.left - cw / 2) * k;
    base.y = (ch / 2 - (a.top + a.height / 2 - r.top)) * k;
    sparkMat.uniforms.uScale.value = Math.max(0.6, s);
  };
  const base = { x: 0, y: 0 };
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);

  /* ---------- Interaction & loop ---------- */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => { ptr.tx = (e.clientX / innerWidth) * 2 - 1; ptr.ty = (e.clientY / innerHeight) * 2 - 1; };
  addEventListener('pointermove', onMove, { passive: true });

  let progress = 0; let visible = true; let entered = reduced ? 1 : 0;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(canvas);
  const clock = new THREE.Clock();

  const render = () => {
    const t = clock.getElapsedTime();
    ptr.x += (ptr.tx - ptr.x) * 0.05; ptr.y += (ptr.ty - ptr.y) * 0.05;
    if (!reduced) entered = 1 - Math.pow(1 - Math.min(1, t / 2.4), 3);
    const p = progress;
    // assemble-in: rises out of the dark, turning to face the court
    logo.position.set(base.x, base.y - (1 - entered) * 60, (1 - entered) * -300 + p * 220);
    const face = Math.atan2(base.x, camera.position.z) * 0.85;
    logo.rotation.y = face + (1 - entered) * -0.9 + ptr.x * 0.22 + Math.sin(t * 0.45) * 0.08 + p * 0.5;
    logo.rotation.x = -Math.atan2(base.y, camera.position.z) * 0.85 + ptr.y * 0.16 + Math.sin(t * 0.33) * 0.03 - p * 0.25;
    logo.rotation.z = Math.sin(t * 0.25) * 0.012;
    scene.environmentRotation.set(0.2 + ptr.y * 0.3, t * 0.18 + ptr.x * 0.9, 0);
    rim.intensity = (2.2 + Math.sin(t * 1.3) * 1.2) * 1e5 * entered;
    rim.position.x = Math.sin(t * 0.6) * 420;
    const fade = 1 - THREE.MathUtils.smoothstep(p, 0.03, 0.16);
    chromeMat.opacity = fade; redMat.opacity = fade;
    logo.children[0].visible = logo.children[1].visible = fade > 0.01;
    sparkMat.uniforms.uP.value = p;
    sparkMat.uniforms.uTime.value = t;
    sparks.visible = p > 0.005;
    renderer.render(scene, camera);
  };
  // driven by the GSAP ticker so it stays in step with scroll and the rest of the motion
  const loop = () => { if (visible) render(); };
  fit();
  gsap.ticker.add(loop);

  return {
    /** 0 = whole logo, 1 = fully burst into sparks. */
    setProgress(p: number) { progress = p; if (reduced) render(); },
    destroy() {
      gsap.ticker.remove(loop); ro.disconnect(); io.disconnect();
      removeEventListener('pointermove', onMove);
      chromeGeo.dispose(); redGeo.dispose(); sparkGeo.dispose();
      chromeMat.dispose(); redMat.dispose(); sparkMat.dispose(); brushed.dispose();
      envMap.dispose(); pmrem.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
