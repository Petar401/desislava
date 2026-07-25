// ================================================================
//  Gift App — interactive 3D character on her disco stage
//  ---------------------------------------------------------------
//  EDIT ME: the personal message revealed after a full spin
//  (Bulgarian or any language is fine — it's just text.)
// ================================================================
const PERSONAL_MESSAGE = 'Добро утро на Десислава Банда Банда — и нека денят ѝ да започне с усмивка ✨';

import * as THREE from 'three';
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';

// ---------- Scene basics ----------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;   // keeps texture colors true to the video
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
camera.position.set(0, 1.05, 4.2);
camera.lookAt(0, 0.85, 0);

// ---------- Lighting tuned to the club ----------
scene.add(new THREE.AmbientLight(0xfff2f6, 2.6));

const keyLight = new THREE.DirectionalLight(0xfff6ee, 1.8);
keyLight.position.set(1.5, 3, 3);
scene.add(keyLight);

const pinkRim = new THREE.DirectionalLight(0xff5fd0, 0.35);
pinkRim.position.set(-2.5, 2, -2);
scene.add(pinkRim);

const blueRim = new THREE.DirectionalLight(0x6f8bff, 0.3);
blueRim.position.set(2.5, 1.5, -2.5);
scene.add(blueRim);

// ---------- Character pivot (rotation target) ----------
// anchor: positioned on the podium; pivot: rotates inside the anchor
const anchor = new THREE.Group();
scene.add(anchor);
const pivot = new THREE.Group();
anchor.add(pivot);

// Where the podium top sits inside background.jpg (relative coords),
// and how tall the character is relative to the image height in the video.
const BG_AR = 2720 / 1536;              // background image aspect ratio
const PODIUM_REL = { x: 0.5066, y: 0.898 };
const CHAR_REL_HEIGHT = 0.80;

// Places the anchor so her feet stand on the podium and her on-screen size
// matches the video framing, for ANY viewport (CSS cover math mirrored here).
function layoutCharacter() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const iw = BG_AR, ih = 1;                       // normalized image dims
  const s = Math.max(vw / iw, vh / ih);           // cover scale
  const dispW = iw * s, dispH = ih * s;
  const offX = (vw - dispW) / 2;                  // center horizontally
  const offY = vh - dispH;                        // bottom-aligned
  const px = offX + PODIUM_REL.x * dispW;         // podium top, screen px
  const py = offY + PODIUM_REL.y * dispH;

  // unproject that screen point onto the z=0 plane
  camera.updateMatrixWorld(true);
  const ndc = new THREE.Vector2((px / vw) * 2 - 1, -(py / vh) * 2 + 1);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, camera);
  const hit = new THREE.Vector3();
  ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit);
  if (hit) anchor.position.set(hit.x, hit.y, 0);

  // scale so her pixel height tracks the background scale
  const dist = camera.position.z;                 // anchor plane is z=0
  const worldPerPx = (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / vh;
  const targetWorldH = CHAR_REL_HEIGHT * dispH * worldPerPx;
  anchor.scale.setScalar(targetWorldH / CHARACTER_HEIGHT);
}

// soft contact shadow under her feet
const shadowTex = makeRadialShadow();
const shadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1.4, 0.5),
  new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.005;
anchor.add(shadow);

function makeRadialShadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0, 'rgba(20,0,30,0.85)');
  grad.addColorStop(1, 'rgba(20,0,30,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  return t;
}

// ---------- Load the model (GLB) or fall back to placeholder ----------
const CHARACTER_HEIGHT = 1.7; // world units, tuned to camera framing

new GLTFLoader().load(
  'assets/character.glb',
  (gltf) => addCharacter(gltf.scene),
  undefined,
  () => addPlaceholder()      // GLB missing -> 2D placeholder so app still runs
);

function normalizeAndAdd(obj) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const scale = CHARACTER_HEIGHT / size.y;
  obj.scale.setScalar(scale);
  box.setFromObject(obj);
  const center = box.getCenter(new THREE.Vector3());
  obj.position.x -= center.x;
  obj.position.z -= center.z;
  obj.position.y -= box.min.y;    // feet on the floor
  pivot.add(obj);
}

function addCharacter(model) {
  model.traverse((n) => {
    if (n.isMesh && n.material) {
      n.material.side = THREE.FrontSide;
      if ('metalness' in n.material) { n.material.metalness = 0; n.material.roughness = 0.85; }
    }
  });
  normalizeAndAdd(model);
}

// ---------- Front-fidelity overlay ----------
// When she rests facing the viewer, we crossfade to the exact video image,
// so the front view is pixel-identical to the original clip.
let frontOverlay = null;
new THREE.TextureLoader().load('assets/character_placeholder.png', (t) => {
  t.colorSpace = THREE.SRGBColorSpace;
  const aspect = t.image.width / t.image.height;
  const mat = new THREE.MeshBasicMaterial({
    map: t, transparent: true, opacity: 0, depthTest: false, depthWrite: false
  });
  frontOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(CHARACTER_HEIGHT * aspect, CHARACTER_HEIGHT), mat
  );
  frontOverlay.position.y = CHARACTER_HEIGHT / 2;
  frontOverlay.renderOrder = 10;
  anchor.add(frontOverlay);   // in anchor, so it never rotates with the pivot
});

function addPlaceholder() {
  const tex = new THREE.TextureLoader().load('assets/character_placeholder.png', (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    const aspect = t.image.width / t.image.height;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(CHARACTER_HEIGHT * aspect, CHARACTER_HEIGHT),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide })
    );
    plane.position.y = CHARACTER_HEIGHT / 2;
    pivot.add(plane);
  });
}

// ---------- Interaction: drag / scroll / tap ----------
let velocity = 0;               // rotation velocity (rad/frame-ish)
let dragging = false;
let lastX = 0;
let lastMoveTime = 0;
let idleTimer = 0;
let totalRotation = 0;          // cumulative user-driven rotation for the reveal
let messageShown = false;
let lastTap = 0;

const DRAG_SENSITIVITY = 0.012;
const WHEEL_SENSITIVITY = 0.0025;
const FRICTION = 0.94;
const IDLE_DELAY = 9.0;         // seconds resting (as the exact video image) before auto-rotate resumes
const AUTO_SPEED = 0.004;

canvas.style.pointerEvents = 'none';        // gestures captured on stage
const stage = document.getElementById('stage');

stage.addEventListener('pointerdown', (e) => {
  dragging = true;
  lastX = e.clientX;
  lastMoveTime = performance.now();
  idleTimer = 0;
  hideHint();

  // double-tap reveals the message too
  const now = performance.now();
  if (now - lastTap < 320) revealMessage();
  lastTap = now;
});

stage.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  lastX = e.clientX;
  lastMoveTime = performance.now();
  const delta = dx * DRAG_SENSITIVITY;
  pivot.rotation.y += delta;
  totalRotation += Math.abs(delta);
  velocity = delta;
  idleTimer = 0;
});

['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
  stage.addEventListener(ev, (e) => {
    if (!dragging) return;
    dragging = false;
    // quick tap (no real drag) -> playful spin impulse
    if (performance.now() - lastMoveTime > 250 || Math.abs(velocity) < 0.002) {
      if (Math.abs(velocity) < 0.002) velocity = 0.12;
    }
  })
);

stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  const delta = e.deltaY * WHEEL_SENSITIVITY;
  pivot.rotation.y += delta;
  totalRotation += Math.abs(delta);
  velocity = delta * 0.6;
  idleTimer = 0;
  hideHint();
}, { passive: false });

let hintHidden = false;
function hideHint() {
  if (hintHidden) return;
  hintHidden = true;
  document.getElementById('hint').classList.add('gone');
}

// ---------- Hidden message ----------
const messageEl = document.getElementById('message');
document.getElementById('message-text').textContent = PERSONAL_MESSAGE;

function revealMessage() {
  if (messageShown) return;
  messageShown = true;
  messageEl.classList.remove('hidden');
  setTimeout(() => messageEl.classList.add('hidden'), 6000);
}
messageEl.addEventListener('pointerdown', () => messageEl.classList.add('hidden'));

// ---------- Music: generative soft club pad (no audio file needed) ----------
const musicBtn = document.getElementById('music-btn');
let audioCtx = null;
let musicOn = false;
let musicNodes = [];

musicBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  musicOn ? stopMusic() : startMusic();
});
musicBtn.addEventListener('pointerdown', (e) => e.stopPropagation());

function startMusic() {
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  audioCtx.resume();
  const master = audioCtx.createGain();
  master.gain.value = 0.16;
  master.connect(audioCtx.destination);

  // dreamy chord pad: Am - F - C - G loop
  const chords = [
    [220.0, 261.63, 329.63],
    [174.61, 220.0, 261.63],
    [196.0, 261.63, 329.63],
    [196.0, 246.94, 293.66],
  ];
  const chordDur = 4;
  chords.forEach((chord, ci) => {
    chord.forEach((freq) => {
      const osc = audioCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = audioCtx.createGain();
      g.gain.value = 0;
      osc.connect(g).connect(master);
      osc.start();
      scheduleChordGain(g, ci, chords.length, chordDur);
      musicNodes.push(osc, g);
    });
  });

  // soft off-beat sparkle
  const sparkle = audioCtx.createOscillator();
  sparkle.type = 'triangle';
  sparkle.frequency.value = 880;
  const sg = audioCtx.createGain();
  sg.gain.value = 0;
  sparkle.connect(sg).connect(master);
  sparkle.start();
  sparkleLoop(sg);
  musicNodes.push(sparkle, sg, master);

  musicOn = true;
  musicBtn.classList.add('playing');
}

function scheduleChordGain(gainNode, index, count, dur) {
  const cycle = count * dur;
  const loop = () => {
    if (!musicOn) return;
    const t = audioCtx.currentTime;
    const phase = (t % cycle) / dur;
    const active = Math.floor(phase) === index;
    gainNode.gain.setTargetAtTime(active ? 0.25 : 0.0, t, 0.8);
    setTimeout(loop, 500);
  };
  loop();
}

function sparkleLoop(sg) {
  const notes = [1318.5, 1567.98, 1760, 2093];
  const tick = () => {
    if (!musicOn) return;
    const t = audioCtx.currentTime;
    sg.gain.cancelScheduledValues(t);
    sg.gain.setValueAtTime(0.05, t);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    musicNodes[musicNodes.length - 2].frequency.value =
      notes[Math.floor(Math.random() * notes.length)];
    setTimeout(tick, 2400 + Math.random() * 1800);
  };
  tick();
}

function stopMusic() {
  musicOn = false;
  musicNodes.forEach((n) => { try { n.stop ? n.stop() : n.disconnect(); } catch (_) {} });
  musicNodes = [];
  musicBtn.classList.remove('playing');
}

// ---------- Resize ----------
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  layoutCharacter();
}
window.addEventListener('resize', resize);
resize();

// debug handle (used during development, harmless in production)
window.__gift = {
  pivot, camera, scene, renderer, THREE,
  setRot: (r) => { pivot.rotation.y = r; velocity = 0; idleTimer = -1e9; },
  snap: (w = 640) => {
    renderer.render(scene, camera);
    const c = document.createElement('canvas');
    c.width = w; c.height = Math.round(w * canvas.height / canvas.width);
    c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  }
};

// ---------- Main loop ----------
const clock = new THREE.Clock();

let lastW = 0, lastH = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  const t = clock.elapsedTime;

  // mobile browsers sometimes skip resize events (URL bar collapse etc.)
  if (window.innerWidth !== lastW || window.innerHeight !== lastH) {
    lastW = window.innerWidth; lastH = window.innerHeight;
    resize();
  }

  if (!dragging) {
    // inertia
    pivot.rotation.y += velocity;
    totalRotation += Math.abs(velocity);
    velocity *= FRICTION;

    idleTimer += dt;
    const settled = Math.abs(velocity) < 0.002;

    if (settled && idleTimer < IDLE_DELAY) {
      // ease her back to face the viewer (nearest full turn)
      const target = Math.round(pivot.rotation.y / (Math.PI * 2)) * Math.PI * 2;
      pivot.rotation.y += (target - pivot.rotation.y) * Math.min(1, dt * 4);
    }

    if (idleTimer > IDLE_DELAY) {
      // idle -> slow auto rotate + gentle sway
      pivot.rotation.y += AUTO_SPEED;
      pivot.position.y = Math.sin(t * 1.4) * 0.012;          // breathing bob
      pivot.rotation.z = Math.sin(t * 0.9) * 0.012;          // gentle sway
    } else {
      pivot.position.y *= 0.9;
      pivot.rotation.z *= 0.9;
    }
  }

  // crossfade to the exact video image when resting front-facing
  if (frontOverlay) {
    const yaw = Math.atan2(Math.sin(pivot.rotation.y), Math.cos(pivot.rotation.y));
    const facingFront = Math.abs(yaw) < 0.06 && !dragging &&
                        Math.abs(velocity) < 0.0025 && idleTimer < IDLE_DELAY;
    const targetOp = facingFront ? 1 : 0;
    const mat = frontOverlay.material;
    mat.opacity += (targetOp - mat.opacity) * Math.min(1, dt * (targetOp ? 2.2 : 6));
    frontOverlay.visible = mat.opacity > 0.01;
    // hide the 3D model only when the photo has fully taken over
    pivot.visible = mat.opacity < 0.985;
  }

  // reveal after one full user-driven spin
  if (!messageShown && totalRotation > Math.PI * 2) revealMessage();

  renderer.render(scene, camera);
}
animate();
