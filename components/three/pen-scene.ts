import type * as ThreeNS from "three";
import { type Finish, findKit, type Kit, type Metal } from "./kits";

// Three.js scene for the pen stage. Loaded lazily from PenStage (client only):
// `three` itself is imported dynamically inside createPenScene so the initial
// bundle stays untouched.

export type PenHardwareLike = { name: string; color: string; image: string };

export type PenSceneOptions = {
  grain: string;
  hardware: PenHardwareLike;
  getAutoRotate: () => boolean;
  getReducedMotion: () => boolean;
  onFail: () => void;
  signal?: AbortSignal;
};

export type PenController = {
  setGrain: (url: string) => void;
  spin: () => void;
  dragStart: () => void;
  dragBy: (dx: number) => void;
  dragEnd: () => void;
  parallax: (nx: number, ny: number) => void;
  rotateBy: (radians: number) => void;
  resetView: () => void;
  dispose: () => void;
};

const PX = 1 / 400; // cutout pixel -> world unit (pen is ~3.4 units long)
// Far from the pen with a narrow view, like a product photo: wide stages would
// otherwise stretch the ends of the pen
const DISTANCE = 11;
const FILL = 0.88; // share of the stage width the pen occupies
const RAD_PER_PX = 0.0175; // drag sensitivity around the long axis
// Shape of the grain tile, see lib/grain.ts. It goes around the pen exactly once.
const GRAIN_RATIO = 960 / 288;
// Seen a little from above and from the side of the tip
const CAMERA_HEIGHT = 1;
const REST_TURN = -0.16;
const WOOD_TINT = 0xd6d6d6;

type WoodEntry = {
  mesh: ThreeNS.Mesh;
  mat: ThreeNS.MeshPhysicalMaterial;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smoothstep = (v: number, lo: number, hi: number) => {
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`image failed: ${url}`));
    img.src = url;
  });
}

// Cheap synchronous pre-check so PenStage can skip loading Three.js for
// hardware that has no 3D model (fountain pens, razors, spoons...).
export function supportsWebGLPen(hardware: PenHardwareLike) {
  return findKit(hardware) !== null;
}

export async function createPenScene(
  container: HTMLElement,
  options: PenSceneOptions,
): Promise<PenController | null> {
  const model = findKit(options.hardware);
  if (!model) return null;

  let disposed = false;
  const [THREE, shapes] = await Promise.all([import("three"), import("./geometry")]);
  if (options.signal?.aborted) return null;

  // --- Renderer -------------------------------------------------------------
  let renderer: ThreeNS.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    throw new Error("webgl context creation failed");
  }
  renderer.setClearColor(0x000000, 0);
  // Keeps the colors of the photos, where a filmic curve would shift them
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.outline = "none";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(10, 1, 1, 30);
  camera.position.set(0, CAMERA_HEIGHT, DISTANCE);
  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());

  // Photo studio around the pen, seen in the metal and the lacquer: a wide softbox
  // above, a lower one in front, and dark gaps that draw the edges of the chrome
  function createStudio() {
    const width = 1024;
    const height = 512;
    const data = new Uint16Array(width * height * 4);
    const one = THREE.DataUtils.toHalfFloat(1);
    for (let y = 0; y < height; y++) {
      const up = ((y + 0.5) / height - 0.5) * 180;
      const band = (from: number, to: number, soft: number) =>
        smoothstep(up, from - soft, from + soft) *
        (1 - smoothstep(up, to - soft, to + soft));
      for (let x = 0; x < width; x++) {
        // 0 toward the camera, 180 behind the pen
        const azimuth = ((x + 0.5) / width) * 360 - 180;
        const aside = Math.abs(((azimuth - 90 + 540) % 360) - 180);
        const front = 1 - smoothstep(aside, 62, 82);
        const back = smoothstep(aside, 100, 130);
        const room = 0.5 + 0.22 * smoothstep(up, -60, 80);
        const light =
          room * (1 - 0.93 * band(6, 24, 4) * (1 - back * 0.6)) +
          3.1 * front * band(31, 66, 3) +
          0.75 * front * band(-34, -9, 5) +
          1.1 * back * band(10, 70, 10);
        const warm = smoothstep(up, 30, -50);
        const i = (y * width + x) * 4;
        data[i] = THREE.DataUtils.toHalfFloat(light);
        data[i + 1] = THREE.DataUtils.toHalfFloat(light * (0.985 - 0.05 * warm));
        data[i + 2] = THREE.DataUtils.toHalfFloat(light * (0.96 - 0.14 * warm));
        data[i + 3] = one;
      }
    }
    const texture = new THREE.DataTexture(
      data,
      width,
      height,
      THREE.RGBAFormat,
      THREE.HalfFloatType,
    );
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = createStudio();
  const envTarget = pmrem.fromEquirectangular(studio);
  scene.environment = envTarget.texture;
  studio.dispose();
  pmrem.dispose();

  // The softbox again, as a light that casts the shadow of the clip on the wood
  const key = new THREE.DirectionalLight(0xfff4e6, 1.5);
  key.position.set(-1.2, 3.4, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 1024);
  Object.assign(key.shadow.camera, {
    left: -2,
    right: 2,
    top: 0.5,
    bottom: -0.5,
    near: 1,
    far: 8,
  });
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.004;
  key.shadow.bias = -0.0004;
  scene.add(key);

  // Frees everything created for the renderer if the setup below bails out
  function abortSetup() {
    scene.clear();
    envTarget.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  // --- Grain texture --------------------------------------------------------
  function makeGrain(img: HTMLImageElement) {
    const map = new THREE.Texture(img);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.MirroredRepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = maxAniso;
    map.needsUpdate = true;
    return map;
  }

  // --- Pen group ------------------------------------------------------------
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);
  scene.add(root);

  let penGroup: ThreeNS.Group | null = null;
  let woodEntries: WoodEntry[] = [];
  let halfWidth = 1.7;
  const ghosts: {
    mesh: ThreeNS.Mesh;
    mat: ThreeNS.MeshPhysicalMaterial;
    t0: number;
  }[] = [];

  function disposePen() {
    for (const g of ghosts) {
      g.mesh.parent?.remove(g.mesh);
      g.mat.dispose();
    }
    ghosts.length = 0;
    if (penGroup) {
      pivot.remove(penGroup);
      penGroup.traverse((obj) => {
        const mesh = obj as ThreeNS.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) m.dispose();
      });
      penGroup = null;
    }
    woodEntries = [];
  }

  function makeMaterial(finish: Finish, metal: Metal) {
    switch (finish) {
      case "metal":
      case "satin":
        return new THREE.MeshStandardMaterial({
          color: metal.color,
          metalness: 1,
          roughness: finish === "satin" ? 0.35 : metal.roughness,
        });
      case "steel":
        return new THREE.MeshStandardMaterial({
          color: 0xd9d2c4,
          metalness: 1,
          roughness: 0.22,
        });
      case "black":
        return new THREE.MeshPhysicalMaterial({
          color: 0x0d0c0c,
          roughness: 0.35,
          clearcoat: 1,
          clearcoatRoughness: 0.06,
        });
      case "rubber":
        return new THREE.MeshStandardMaterial({ color: 0x17171a, roughness: 0.55 });
      case "lead":
        return new THREE.MeshStandardMaterial({
          color: 0x4a4747,
          metalness: 0.4,
          roughness: 0.45,
        });
      case "groove":
        return new THREE.MeshStandardMaterial({
          color: 0x0b0a09,
          roughness: 0.7,
          envMapIntensity: 0.35,
          side: THREE.DoubleSide,
        });
    }
  }

  function buildPen(kit: Kit, metal: Metal, map: ThreeNS.Texture) {
    const group = new THREE.Group();
    const materials = new Map<Finish, ThreeNS.Material>();
    const add = (geometry: ThreeNS.BufferGeometry, finish: Finish) => {
      let material = materials.get(finish);
      if (!material) {
        material = makeMaterial(finish, metal);
        materials.set(finish, material);
      }
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = finish !== "groove";
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };

    // Both barrels are cut from the same blank: the grain runs through them, at the
    // same scale along and around the pen
    const wood = kit.woods.flatMap(({ points }) => points);
    const middle = (wood[0][0] + wood[wood.length - 1][0]) / 2;
    const radius = Math.max(...wood.map(([, r]) => r));
    const length = 2 * Math.PI * radius * GRAIN_RATIO;
    const front = Math.PI / 2 - shapes.REST_ANGLE;
    for (const { points } of kit.woods) {
      const geometry = shapes.turnedGeometry(
        { points, smooth: true },
        (x, angle) => [
          0.5 + (x - middle) / length,
          0.25 + (angle - front) / (Math.PI * 2),
        ],
      );
      // Polished wood under a hard, glossy finish
      const mat = new THREE.MeshPhysicalMaterial({
        map,
        // The photos already show the wood lit
        color: WOOD_TINT,
        roughness: 0.6,
        envMapIntensity: 0.8,
        clearcoat: 0.85,
        clearcoatRoughness: 0.13,
      });
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      woodEntries.push({ mesh, mat });
    }

    for (const part of kit.turned) add(shapes.turnedGeometry(part), part.finish);
    if (kit.clip) add(shapes.clipGeometry(kit.clip), "metal");
    for (const inlay of kit.inlays ?? [])
      add(shapes.inlayGeometry(inlay), inlay.finish);
    for (const block of kit.blocks ?? [])
      add(shapes.blockGeometry(block), block.finish).rotation.x =
        THREE.MathUtils.degToRad(block.angle);
    for (const ball of kit.balls ?? []) {
      const angle = THREE.MathUtils.degToRad(ball.angle);
      const geometry = new THREE.SphereGeometry(ball.radius, 48, 32);
      geometry.scale(1, ball.flatten ?? 1, 1);
      geometry.translate(ball.x, ball.r, 0);
      add(geometry, ball.finish).rotation.x = angle;
      if (ball.stem) {
        const stem = new THREE.CylinderGeometry(ball.stem, ball.stem, ball.r, 32);
        stem.translate(ball.x, ball.r / 2, 0);
        add(stem, ball.finish).rotation.x = angle;
      }
    }

    const bounds = new THREE.Box3().setFromObject(group);
    halfWidth = ((bounds.max.x - bounds.min.x) / 2) * PX + 0.03;
    group.position.x = (-(bounds.min.x + bounds.max.x) / 2) * PX;
    group.scale.setScalar(PX);
    return group;
  }

  // --- Soft shadow under the pen --------------------------------------------
  function makeShadow() {
    const size = 256;
    const cv = document.createElement("canvas");
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext("2d");
    if (ctx) {
      const r = size / 2;
      const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        gradient.addColorStop(t, `rgba(46,30,16,${0.36 * (1 - t * t) ** 2.2})`);
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    }
    const material = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(cv),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  }
  const shadow = makeShadow();
  shadow.position.set(0, -0.215, -0.15);
  shadow.renderOrder = -1;
  scene.add(shadow);

  // --- State ----------------------------------------------------------------
  let currentGrainUrl: string = options.grain;
  let grainMap: ThreeNS.Texture | null = null;
  let pendingGrain: string | null = null;
  let grainBusy = false;
  let grainTimer: ReturnType<typeof setTimeout> | undefined;
  const grainTimers = new Set<ReturnType<typeof setTimeout>>();

  let spin = 0; // accumulated rotation around the long axis (radians)
  let vel = 0; // inertia (rad/s)
  let dragging = false;
  let lastDragT = 0;
  let turn: { t0: number; dur: number; delta: number } | null = null;
  const spinTweens: {
    t0: number;
    dur: number;
    delta: number;
    prevE: number;
  }[] = [];
  let wobbleZ = 0;
  let wobbleY = 0;
  let px = 0;
  let py = 0;
  let tx = 0;
  let ty = 0;
  let time = 0;

  // --- Camera fit -----------------------------------------------------------
  let raf = 0;
  let lastFrame = 0;
  let onScreen = true;
  let pageVisible = !document.hidden;

  function fit() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.max(halfWidth / (FILL * camera.aspect), 0.3);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(half / DISTANCE));
    camera.updateProjectionMatrix();
    invalidate();
  }

  // --- Render loop ----------------------------------------------------------
  function invalidate() {
    if (disposed || raf) return;
    if (!onScreen || !pageVisible) return;
    raf = requestAnimationFrame(tick);
  }

  function tick(now: number) {
    raf = 0;
    if (disposed) return;
    const reduced = options.getReducedMotion();
    const dt = clamp((now - (lastFrame || now)) / 1000, 0.001, 0.05);
    lastFrame = now;

    // Inertia
    if (!dragging && Math.abs(vel) > 0.002) {
      spin += vel * dt;
      vel *= Math.exp(-dt / 0.55);
      if (Math.abs(vel) < 0.01) vel = 0;
    }

    // Short tweens (keyboard step, reset)
    for (let i = spinTweens.length - 1; i >= 0; i--) {
      const tw = spinTweens[i];
      const p = clamp((now - tw.t0) / tw.dur, 0, 1);
      const e = 1 - (1 - p) ** 3;
      spin += tw.delta * (e - tw.prevE);
      tw.prevE = e;
      if (p >= 1) spinTweens.splice(i, 1);
    }

    // Turning animation when the wood changes
    let turnOffset = 0;
    let turnPop = 0;
    if (turn) {
      if (reduced) {
        spin += turn.delta;
        turn = null;
        wobbleZ = 0;
        wobbleY = 0;
      } else {
        const p = clamp((now - turn.t0) / turn.dur, 0, 1);
        const e = 1 - (1 - p) ** 3;
        turnOffset = turn.delta * e;
        // A slight tilt and forward arc: you see the barrel genuinely rolling
        wobbleZ = Math.sin(p * Math.PI * 2.4) * 0.075 * (1 - p);
        wobbleY = Math.sin(p * Math.PI) * 0.16 * (1 - p);
        turnPop = Math.sin(p * Math.PI) * 0.55 * (1 - p);
        if (p >= 1) {
          spin += turn.delta;
          turn = null;
          wobbleZ = 0;
          wobbleY = 0;
        }
      }
    }

    // Ghost cross-fade of the previous grain
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const g = ghosts[i];
      const p = clamp((now - g.t0) / 380, 0, 1);
      g.mat.opacity = 1 - p;
      if (p >= 1) {
        g.mesh.parent?.remove(g.mesh);
        g.mat.dispose();
        ghosts.splice(i, 1);
      }
    }

    // Camera parallax + gentle idle drift
    const k = Math.min(1, dt * 6.5);
    px += (tx - px) * k;
    py += (ty - py) * k;
    const idle = options.getAutoRotate() && !reduced && !dragging;
    time += dt;
    const driftX = idle ? Math.sin(time * 0.32) * 0.2 : 0;
    const driftY = idle ? Math.cos(time * 0.27) * 0.12 : 0;

    // Idle float and micro sway
    const sway = idle ? Math.sin(time * 0.55) * 0.04 : 0;
    const float = idle ? Math.sin(time * 0.85) * 0.012 : 0;

    pivot.rotation.x = shapes.REST_ANGLE + spin + turnOffset + sway;
    root.position.y = float;
    root.position.z = turnPop;
    root.rotation.z = wobbleZ;
    root.rotation.y = REST_TURN + wobbleY;

    camera.position.set(
      px * 0.9 + driftX,
      -py * 0.5 + CAMERA_HEIGHT + driftY,
      DISTANCE,
    );
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);

    const animating =
      turn !== null ||
      spinTweens.length > 0 ||
      ghosts.length > 0 ||
      Math.abs(vel) > 0.002 ||
      Math.abs(tx - px) > 0.001 ||
      Math.abs(ty - py) > 0.001;
    if (!reduced || animating) {
      raf = requestAnimationFrame(tick);
    } else {
      lastFrame = 0;
    }
  }

  function playTurn(dir = 1) {
    if (options.getReducedMotion()) return;
    // Two full turns: the pen lands back with the clip on top
    turn = { t0: performance.now(), dur: 1150, delta: dir * Math.PI * 4 };
    vel = 0;
    invalidate();
  }

  // --- Grain swapping (debounced, queued) -----------------------------------
  function applyGrain(map: ThreeNS.Texture, url: string, animate: boolean) {
    const old = grainMap;
    const canFade = animate && old !== null && ghosts.length === 0;
    grainMap = map;
    currentGrainUrl = url;
    if (canFade && old) {
      const now = performance.now();
      for (const { mesh, mat } of woodEntries) {
        // Ghost of the previous grain dissolving over the new one
        const ghostMat = mat.clone();
        ghostMat.map = old;
        ghostMat.transparent = true;
        ghostMat.depthWrite = false;
        ghostMat.opacity = 1;
        ghostMat.needsUpdate = true;
        const ghost = new THREE.Mesh(mesh.geometry, ghostMat);
        ghost.renderOrder = 2;
        penGroup?.add(ghost);
        ghosts.push({ mesh: ghost, mat: ghostMat, t0: now });
      }
      const timer = setTimeout(() => {
        grainTimers.delete(timer);
        old.dispose();
      }, 460);
      grainTimers.add(timer);
    } else {
      old?.dispose();
    }
    for (const { mat } of woodEntries) {
      mat.map = map;
    }
    if (animate) playTurn(1);
    invalidate();
  }

  async function pumpGrain() {
    if (grainBusy || disposed) return;
    const url = pendingGrain;
    pendingGrain = null;
    if (!url || url === currentGrainUrl) return;
    grainBusy = true;
    try {
      const img = await loadImage(url);
      if (disposed) return;
      applyGrain(makeGrain(img), url, true);
    } catch {
      // Keep the previous grain on a failed load
    } finally {
      grainBusy = false;
      if (pendingGrain && pendingGrain !== currentGrainUrl) {
        void pumpGrain();
      }
    }
  }

  function setGrain(url: string) {
    if (url === currentGrainUrl && !pendingGrain) return;
    pendingGrain = url;
    if (grainTimer !== undefined) clearTimeout(grainTimer);
    grainTimer = setTimeout(() => {
      grainTimer = undefined;
      void pumpGrain();
    }, 80);
  }

  // --- Initial load ---------------------------------------------------------
  try {
    const grainImg = await loadImage(options.grain);
    if (disposed || options.signal?.aborted) {
      abortSetup();
      return null;
    }
    grainMap = makeGrain(grainImg);
    penGroup = buildPen(model.kit, model.metal, grainMap);
    pivot.add(penGroup);
    pivot.rotation.x = shapes.REST_ANGLE;
    root.rotation.y = REST_TURN;
    // The end turned toward the camera looks longer: center the pen again
    root.position.x = -halfWidth * 0.012;
    shadow.scale.set(halfWidth * 2.1, 0.15, 1);

    // Paint the first frame before showing the canvas, so it never flashes empty
    fit();
    camera.position.set(0, CAMERA_HEIGHT, DISTANCE);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    container.appendChild(canvas);
  } catch {
    for (const { mat } of woodEntries) mat.dispose();
    grainMap?.dispose();
    grainMap = null;
    abortSetup();
    return null;
  }

  // --- Observers & listeners ------------------------------------------------
  const resizeObs = new ResizeObserver(() => {
    if (!disposed) fit();
  });
  resizeObs.observe(container);

  const interObs = new IntersectionObserver(
    (entries) => {
      onScreen = entries[0]?.isIntersecting ?? true;
      if (!onScreen && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        lastFrame = 0;
      } else if (onScreen) {
        invalidate();
      }
    },
    { threshold: 0.01 },
  );
  interObs.observe(container);

  const onVisibility = () => {
    pageVisible = !document.hidden;
    if (!pageVisible && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
      lastFrame = 0;
    } else if (pageVisible) {
      invalidate();
    }
  };
  document.addEventListener("visibilitychange", onVisibility);

  const onContextLost = (event: Event) => {
    event.preventDefault();
    if (disposed) return;
    cleanup();
    options.onFail();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  invalidate();

  function cleanup() {
    if (disposed) return;
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (grainTimer !== undefined) clearTimeout(grainTimer);
    for (const timer of grainTimers) clearTimeout(timer);
    grainTimers.clear();
    resizeObs.disconnect();
    interObs.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    disposePen();
    grainMap?.dispose();
    grainMap = null;
    shadow.geometry.dispose();
    shadow.material.map?.dispose();
    shadow.material.dispose();
    key.shadow.dispose();
    envTarget.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  return {
    setGrain,
    spin: () => playTurn(1),
    dragStart() {
      dragging = true;
      vel = 0;
      lastDragT = performance.now();
    },
    dragBy(dx: number) {
      if (!dragging) return;
      const now = performance.now();
      const dSpin = dx * RAD_PER_PX;
      spin += dSpin;
      const dt = Math.max(0.004, (now - lastDragT) / 1000);
      lastDragT = now;
      const inst = dSpin / dt;
      vel = clamp(vel * 0.7 + inst * 0.3, -16, 16);
      invalidate();
    },
    dragEnd() {
      dragging = false;
      invalidate();
    },
    parallax(nx: number, ny: number) {
      tx = clamp(nx, -1, 1);
      ty = clamp(ny, -1, 1);
      invalidate();
    },
    rotateBy(radians: number) {
      spinTweens.push({
        t0: performance.now(),
        dur: 260,
        delta: radians,
        prevE: 0,
      });
      vel = 0;
      invalidate();
    },
    resetView() {
      vel = 0;
      turn = null;
      tx = 0;
      ty = 0;
      const target = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
      spinTweens.push({
        t0: performance.now(),
        dur: 680,
        delta: target - spin,
        prevE: 0,
      });
      invalidate();
    },
    dispose() {
      cleanup();
    },
  };
}
