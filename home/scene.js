import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// The Palms Poker chip scene (Leo, 22.12): the start page (home/) and the floor panel's
// Welcome screen both run it. chipScene(canvas) draws on that canvas (full screen) and
// returns { dive(), stop() }, or null without WebGL. The page must carry the importmap
// for "three" (three@0.170.0 on jsDelivr).
export function chipScene(canvas) {
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch {}
  if (!renderer || !renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.72;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 10);
  const key = new THREE.DirectionalLight(0xfff0d0, 1.1); key.position.set(4, 5, 6); scene.add(key);
  const rimL = new THREE.PointLight(0x5a6cff, 30, 12); rimL.position.set(-3.5, 2.5, -2); scene.add(rimL);
  const rimR = new THREE.PointLight(0xe9b44c, 26, 12); rimR.position.set(3.5, -2.5, -1.5); scene.add(rimR);

  // ── the chip (Leo, 22.12: not glass): our logo on both faces, gold/navy stripes on the edge ──
  const chip = new THREE.Group();
  const tex = new THREE.TextureLoader().load(new URL("chip.png", import.meta.url).href);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  // the cylinder's cap UVs lie a quarter turn off: turn the logo upright. The back cap's UVs
  // already read the right way round from behind, so it takes the same texture (22.12: it was upside down)
  tex.center.set(0.5, 0.5); tex.rotation = Math.PI / 2;
  const ec = document.createElement("canvas"); ec.width = 1024; ec.height = 64;
  const ex = ec.getContext("2d"); ex.fillStyle = "#e3a832"; ex.fillRect(0, 0, 1024, 64);
  for (let i = 0; i < 8; i++) { ex.fillStyle = "#25206b"; ex.fillRect(i * 128 + 40, 0, 48, 64); }
  ex.fillStyle = "rgba(0,0,0,.28)"; ex.fillRect(0, 0, 1024, 5); ex.fillRect(0, 59, 1024, 5);
  const edgeT = new THREE.CanvasTexture(ec); edgeT.colorSpace = THREE.SRGBColorSpace;
  // toned down (the colour multiplies the logo), so the letters in front stay the brightest thing
  const faceM = (map) => new THREE.MeshStandardMaterial({ map, color: 0x6a6a6a, metalness: 0.12, roughness: 0.34, envMapIntensity: 0.7 });
  chip.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.17, 160, 1).rotateX(Math.PI / 2), [
    new THREE.MeshStandardMaterial({ map: edgeT, color: 0x8a8a8a, metalness: 0.3, roughness: 0.4 }), faceM(tex), faceM(tex),
  ]));
  const lipM = new THREE.MeshStandardMaterial({ color: 0xcf9f43, metalness: 1, roughness: 0.25, envMapIntensity: 1.1 });
  for (const z of [0.086, -0.086]) { const lip = new THREE.Mesh(new THREE.TorusGeometry(1, 0.016, 12, 200), lipM); lip.position.z = z; chip.add(lip); }
  scene.add(chip);

  // a deep blue-gold halo behind it (the rim light of the reference)
  const hc = document.createElement("canvas"); hc.width = hc.height = 256;
  const hx = hc.getContext("2d"), hg = hx.createRadialGradient(128, 128, 40, 128, 128, 128);
  hg.addColorStop(0, "rgba(60,70,170,.0)"); hg.addColorStop(0.42, "rgba(60,72,180,.38)"); hg.addColorStop(0.55, "rgba(201,150,60,.16)"); hg.addColorStop(1, "rgba(0,0,0,0)");
  hx.fillStyle = hg; hx.fillRect(0, 0, 256, 256);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.z = -1.2; scene.add(halo);

  // dim gold dust far behind
  const N = 900, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 22; pos[i * 3 + 1] = (Math.random() - 0.5) * 14; pos[i * 3 + 2] = -2 - Math.random() * 8; seed[i] = Math.random(); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dc = document.createElement("canvas"); dc.width = dc.height = 32;
  const dx = dc.getContext("2d"), gr = dx.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, "rgba(255,236,190,1)"); gr.addColorStop(0.3, "rgba(233,199,118,.45)"); gr.addColorStop(1, "rgba(233,199,118,0)");
  dx.fillStyle = gr; dx.fillRect(0, 0, 32, 32);
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.06, map: new THREE.CanvasTexture(dc), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  let W = 1, H = 1, unit = 1;
  function size() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    // the chip's diameter: about 62% of the shorter side of the screen
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z, w = h * camera.aspect;
    unit = Math.min(w, h) * (w < h ? 0.4 : 0.31); // a phone: the chip fills more of the width
    chip.scale.setScalar(unit);
    chip.position.y = h * 0.04; // a little above the middle, like the letters
    halo.position.y = chip.position.y; halo.scale.set(unit * 4.4, unit * 4.4, 1);
  }
  addEventListener("resize", size); size();
  let mx = 0, my = 0, tx = 0, ty = 0;
  const onMove = (e) => { tx = e.clientX / W - 0.5; ty = e.clientY / H - 0.5; };
  addEventListener("pointermove", onMove);

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  let dive = 0, t0 = performance.now(), last = t0, raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    const k = reduce ? 1 : ease(t / 2.4);
    chip.rotation.y = reduce ? 0.3 : (1 - k) * Math.PI * 2 + Math.sin(t * 0.45) * 0.55 + mx * 0.6;
    const cyc = (t - 4) % 11;
    if (!reduce && t > 4 && cyc < 1.8) chip.rotation.y += ease(cyc / 1.8) * Math.PI * 2;
    chip.rotation.x = Math.sin(t * 0.37) * 0.18 + my * 0.4;
    chip.rotation.z = Math.sin(t * 0.21) * 0.06;
    let s = unit * (0.7 + 0.3 * k);
    if (dive) { const d = ease((now - dive) / 600); s *= 1 + d * 1.5; }
    chip.scale.setScalar(s);
    halo.material.opacity = (0.75 + 0.25 * Math.sin(t * 0.6)) * k;
    const p = dg.attributes.position.array;
    for (let i = 0; i < N; i++) { p[i * 3 + 1] += dt * (0.05 + seed[i] * 0.12); if (p[i * 3 + 1] > 7) p[i * 3 + 1] = -7; }
    dg.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  return {
    dive: () => { dive = performance.now(); },
    stop: () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", size); removeEventListener("pointermove", onMove);
      renderer.dispose(); pmrem.dispose();
    },
  };
}
