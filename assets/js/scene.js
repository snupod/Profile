/* ==========================================================================
   Snupod Portfolio — scene.js
   Objek 3D monokrom di hero. Jika WebGL tidak tersedia, orb CSS tampil
   sebagai fallback. Animasi dijeda saat tidak terlihat / tab tidak aktif.
   ========================================================================== */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const visual = document.querySelector(".hero-visual");
const canvas = document.querySelector("#scene");
const isSmallScreen = window.matchMedia("(max-width: 980px)").matches;

if (visual && canvas && !isSmallScreen) {
  init();
}

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch (error) {
    return; // fallback: orb CSS tetap tampil
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 8);

  // Refleksi lembut untuk material metalik.
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  } catch (error) {
    // abaikan — lampu di bawah masih cukup untuk membentuk objek
  }

  const group = new THREE.Group();
  group.scale.setScalar(0.92);
  scene.add(group);

  // Inti: ikosahedron metalik dengan facet datar.
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.5, 1),
    new THREE.MeshStandardMaterial({
      color: 0xe8ecf4,
      metalness: 0.9,
      roughness: 0.22,
      flatShading: true,
    })
  );
  group.add(core);

  // Cangkang wireframe tipis.
  const shell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.92, 1),
    new THREE.MeshBasicMaterial({
      color: 0x94a1c4,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    })
  );
  group.add(shell);

  // Cincin orbit.
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.007, 6, 240),
    new THREE.MeshBasicMaterial({ color: 0xaebaff, transparent: true, opacity: 0.4 })
  );
  ring.rotation.set(Math.PI * 0.42, Math.PI * 0.1, 0);
  group.add(ring);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(2.9, 0.005, 6, 240),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14 })
  );
  ring2.rotation.set(Math.PI * 0.58, -Math.PI * 0.2, Math.PI * 0.2);
  group.add(ring2);

  // Debu partikel di sekitar objek.
  const COUNT = 280;
  const positions = new Float32Array(COUNT * 3);

  for (let i = 0; i < COUNT; i += 1) {
    const radius = 3.2 + Math.random() * 4.2;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.8;
    positions[i * 3 + 2] = radius * Math.cos(phi);
  }

  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const particles = new THREE.Points(
    particleGeometry,
    new THREE.PointsMaterial({
      color: 0xdfe6ff,
      size: 0.03,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  scene.add(particles);

  // Pencahayaan.
  scene.add(new THREE.AmbientLight(0x3a4152, 1.4));

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(4, 6, 5);
  scene.add(key);

  const rim = new THREE.PointLight(0x8fa0ff, 50, 30);
  rim.position.set(-6, -2, 4);
  scene.add(rim);

  const fill = new THREE.PointLight(0xffffff, 16, 25);
  fill.position.set(2, -6, -2);
  scene.add(fill);

  // Ukuran canvas mengikuti kontainer.
  function resize() {
    const width = visual.clientWidth;
    const height = visual.clientHeight;
    if (!width || !height) return;

    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  resize();
  new ResizeObserver(resize).observe(visual);

  // Parallax mengikuti pointer.
  const pointer = { x: 0, y: 0 };
  window.addEventListener(
    "pointermove",
    (event) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true }
  );

  const clock = new THREE.Clock();
  const offset = { x: 0, y: 0 };
  let rafId = null;
  let heroVisible = true;

  function tick() {
    rafId = requestAnimationFrame(tick);

    const time = clock.getElapsedTime();

    offset.x += (pointer.y * 0.25 - offset.x) * 0.045;
    offset.y += (pointer.x * 0.45 - offset.y) * 0.045;

    group.rotation.x = offset.x + Math.sin(time * 0.22) * 0.07;
    group.rotation.y = offset.y + time * 0.14;

    shell.rotation.z = -time * 0.08;
    shell.rotation.y = time * 0.05;
    ring.rotation.z = time * 0.06;
    ring2.rotation.z = -time * 0.04;
    particles.rotation.y = time * 0.02;

    renderer.render(scene, camera);
  }

  function start() {
    if (rafId === null) {
      clock.start();
      tick();
    }
  }

  function stop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
      clock.stop();
    }
  }

  if (prefersReducedMotion) {
    group.rotation.set(0.18, 0.6, 0);
    ring.rotation.z = 0.4;
    ring2.rotation.z = -0.3;
    renderer.render(scene, camera);
  } else {
    const io = new IntersectionObserver(
      ([entry]) => {
        heroVisible = entry.isIntersecting;
        if (heroVisible && !document.hidden) start();
        else stop();
      },
      { threshold: 0 }
    );
    io.observe(visual);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else if (heroVisible) start();
    });
  }

  visual.classList.add("is-3d");
}
