import type * as ThreeNS from "three";
import { type Cutout, findCutout } from "@/components/pen/cutouts";
import {
  analyzeHardware,
  type ClipPlan,
  type PenPlan,
  type Pixels,
  supportsPenCutout,
} from "./pen-spec";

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

const PX = 1 / 400; // logical cutout pixel -> world unit (pen is ~3.4 units long)
const FOV = 24;
const FILL = 0.9; // share of the stage width the pen occupies
const GRAIN_SPAN = 705; // logical px: blank length in the SVG pen (keeps end wood off the barrel)
const RAD_PER_PX = 0.0175; // drag sensitivity around the long axis

type GrainMaps = {
  map: ThreeNS.Texture;
  bump: ThreeNS.Texture;
  rough: ThreeNS.Texture;
};

type WoodEntry = {
  mesh: ThreeNS.Mesh;
  mat: ThreeNS.MeshPhysicalMaterial;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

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
// hardware that has no single-row cutout (fountain pens, razors, spoons...).
export function supportsWebGLPen(hardware: PenHardwareLike) {
  return supportsPenCutout(findCutout(hardware));
}

export async function createPenScene(
  container: HTMLElement,
  options: PenSceneOptions,
): Promise<PenController | null> {
  const cutout: Cutout | null = findCutout(options.hardware);
  if (!supportsPenCutout(cutout) || !cutout) return null;

  let disposed = false;
  const THREE = await import("three");
  const { RoomEnvironment } = await import(
    "three/examples/jsm/environments/RoomEnvironment.js"
  );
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.outline = "none";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.4, 60);
  camera.position.set(0, 0.02, 4);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // Studio environment for realistic metal and lacquer reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.78;
  room.dispose();
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xfff1dc, 1.45);
  key.position.set(-2.2, 3.2, 3.8);
  const rim = new THREE.DirectionalLight(0xffe2b8, 0.7);
  rim.position.set(2.6, 1.8, -2.6);
  const fillLight = new THREE.DirectionalLight(0xe6eeff, 0.32);
  fillLight.position.set(1.6, -2.2, 2.8);
  scene.add(key, rim, fillLight);

  // Frees everything created for the renderer if the setup below bails out
  function abortSetup() {
    scene.clear();
    envTarget.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  // --- Grain texture --------------------------------------------------------
  // The strip is stacked twice, the second row flipped, so it tiles seamlessly
  // around the barrel (same trick as the SVG pen: two 144px rows around).
  function makeGrainMaps(img: HTMLImageElement): GrainMaps {
    const W = 1600;
    const ROW = 277;
    const H = ROW * 2;
    const tile = document.createElement("canvas");
    tile.width = W;
    tile.height = H;
    const ctx = tile.getContext("2d");
    if (ctx) {
      ctx.drawImage(img, 0, 0, W, ROW);
      ctx.save();
      ctx.translate(0, ROW * 2);
      ctx.scale(1, -1);
      ctx.drawImage(img, 0, 0, W, ROW);
      ctx.restore();
    }
    const map = new THREE.CanvasTexture(tile);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.ClampToEdgeWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = maxAniso;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;

    const w = 800;
    const rh = Math.round(ROW / 2);
    const h = rh * 2;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = rh;
    const c2 = cv.getContext("2d", { willReadFrequently: true });
    const bumpData = new Uint8Array(w * h * 4);
    const roughData = new Uint8Array(w * h * 4);
    if (c2) {
      c2.drawImage(img, 0, 0, w, rh);
      const px = c2.getImageData(0, 0, w, rh).data;
      for (let y = 0; y < rh; y++) {
        const ys = y;
        const yf = h - 1 - y;
        for (let x = 0; x < w; x++) {
          const o = (ys * w + x) * 4;
          const lum = (0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]) / 255;
          const b = Math.round(clamp(0.5 + (lum - 0.5) * 1.25, 0, 1) * 255);
          const r = Math.round(clamp(0.16 + (1 - lum) * 0.52, 0, 1) * 255);
          for (const yy of [ys, yf]) {
            const d = (yy * w + x) * 4;
            bumpData[d] = b;
            bumpData[d + 1] = b;
            bumpData[d + 2] = b;
            bumpData[d + 3] = 255;
            roughData[d] = r;
            roughData[d + 1] = r;
            roughData[d + 2] = r;
            roughData[d + 3] = 255;
          }
        }
      }
    }
    const makeData = (data: Uint8Array) => {
      const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      return tex;
    };
    return { map, bump: makeData(bumpData), rough: makeData(roughData) };
  }

  const disposeMaps = (maps: GrainMaps | null) => {
    if (!maps) return;
    maps.map.dispose();
    maps.bump.dispose();
    maps.rough.dispose();
  };

  function makeClipTexture(clip: ClipPlan, pixels: Pixels) {
    const cv = document.createElement("canvas");
    cv.width = clip.width;
    cv.height = clip.height;
    const ctx = cv.getContext("2d");
    if (!ctx) return null;
    const out = ctx.createImageData(clip.width, clip.height);
    for (let y = 0; y < clip.height; y++) {
      const sy = clip.y0 + y;
      for (let x = 0; x < clip.width; x++) {
        if (!clip.mask[y * clip.width + x]) continue;
        const sx = clip.x0 + x;
        if (sx < 0 || sy < 0 || sx >= pixels.width || sy >= pixels.height) {
          continue;
        }
        const si = (sy * pixels.width + sx) * 4;
        const di = (y * clip.width + x) * 4;
        out.data[di] = pixels.data[si];
        out.data[di + 1] = pixels.data[si + 1];
        out.data[di + 2] = pixels.data[si + 2];
        out.data[di + 3] = pixels.data[si + 3];
      }
    }
    ctx.putImageData(out, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    return tex;
  }

  // --- Geometry helpers -----------------------------------------------------
  // Lathe along +X, axis at y = 0, z = 0. `profile` is sampled at cell centers.
  function buildLathe(
    profile: number[],
    x0: number,
    x1: number,
    centerX: number,
    o: {
      segments: number;
      closeLeft: boolean;
      closeRight: boolean;
      uv: "wood" | "metal";
      flip?: boolean;
    },
  ) {
    const n = profile.length;
    const pts: ThreeNS.Vector2[] = [];
    const length = x1 - x0;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      let r: number;
      if (i === 0) r = o.closeLeft ? profile[0] : 0;
      else if (i === n) r = o.closeRight ? profile[n - 1] : 0;
      else {
        const pos = t * n - 0.5;
        const lo = clamp(Math.floor(pos), 0, n - 1);
        const hi = Math.min(n - 1, lo + 1);
        const f = pos - Math.floor(pos);
        r = profile[lo] * (1 - f) + profile[hi] * f;
      }
      pts.push(new THREE.Vector2(Math.max(r, 0.0001) * PX, t * length * PX));
    }
    const geo = new THREE.LatheGeometry(pts, o.segments, 0, Math.PI * 2);
    const uv = geo.getAttribute("uv") as ThreeNS.BufferAttribute;
    const count = uv.count;
    const midX = (x0 + x1) / 2 - centerX;
    const dir = o.flip ? -1 : 1;
    if (o.uv === "wood") {
      // The grain tile is two stacked rows of the strip (second one flipped).
      // The visible front half of the barrel maps onto the first row only, so
      // the grain is continuous across the front; the mirrored row and the
      // wrap seam sit on the back of the barrel, out of sight.
      const partCenter = (x0 + x1) / 2 - centerX;
      for (let i = 0; i < count; i++) {
        const around = uv.getX(i);
        const along = uv.getY(i);
        const lx = x0 + along * (x1 - x0) - centerX - partCenter;
        uv.setXY(i, 0.5 + (dir * lx) / GRAIN_SPAN, around - 0.75);
      }
    } else {
      for (let i = 0; i < count; i++) {
        uv.setXY(i, uv.getX(i), uv.getY(i));
      }
    }
    uv.needsUpdate = true;
    geo.rotateZ(-Math.PI / 2);
    // The lathe runs from 0 to `length` on X after rotation: shift its start
    // onto x0, relative to the pen center
    geo.translate((midX - length / 2) * PX, 0, 0);
    geo.computeBoundingSphere();
    return geo;
  }

  // Metal lathes: u runs along the axis (tint strip), v around the barrel
  function remapMetalUV(geo: ThreeNS.BufferGeometry) {
    const uv = geo.getAttribute("uv") as ThreeNS.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getY(i), uv.getX(i));
    }
    uv.needsUpdate = true;
  }

  function buildClipGeometry(
    plan: PenPlan,
    clip: ClipPlan,
    centerX: number,
  ): ThreeNS.BufferGeometry {
    const cols = clamp(Math.round(clip.width / 3), 20, 130);
    const rows = clamp(Math.round(clip.height / 1.5), 8, 40);
    const R = clip.radius;
    const lift = 1.4;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      const ly = clip.y0 + v * clip.height;
      const up = plan.cy - ly;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const lx = clip.x0 + u * clip.width;
        const X = (lx - centerX) * PX;
        let Y: number;
        let Z: number;
        if (up <= R) {
          const theta = Math.acos(clamp(up / R, -1, 1));
          Y = (R + lift) * Math.cos(theta) * PX;
          Z = (R + lift) * Math.sin(theta) * PX;
        } else {
          Y = (R + lift + (up - R) * 0.92) * PX;
          Z = 0;
        }
        positions.push(X, Y, Z);
        uvs.push(u, 1 - v);
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c;
        const b = a + cols + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }

  // --- Pen group (rebuilt when the hardware changes) ------------------------
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);
  scene.add(root);

  let penGroup: ThreeNS.Group | null = null;
  let woodEntries: WoodEntry[] = [];
  let penTextures: { dispose: () => void }[] = [];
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
    for (const t of penTextures) t.dispose();
    penTextures = [];
    woodEntries = [];
  }

  function buildPen(nextPlan: PenPlan, pixels: Pixels, maps: GrainMaps) {
    const group = new THREE.Group();
    const cX = (nextPlan.spanX0 + nextPlan.spanX1) / 2;

    for (const w of nextPlan.woods) {
      const mat = new THREE.MeshPhysicalMaterial({
        map: maps.map,
        bumpMap: maps.bump,
        bumpScale: 1.4,
        roughnessMap: maps.rough,
        roughness: 1,
        metalness: 0,
        clearcoat: 0.34,
        clearcoatRoughness: 0.34,
        ior: 1.5,
        specularIntensity: 0.4,
        envMapIntensity: 0.45,
        color: 0xffffff,
        sheen: 0.05,
        sheenColor: new THREE.Color(0xffe6c4),
        sheenRoughness: 0.6,
      });
      const geo = buildLathe(w.profile, w.x0, w.x1, cX, {
        segments: 96,
        closeLeft: false,
        closeRight: false,
        uv: "wood",
        flip: w.flip,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = "wood";
      group.add(mesh);
      woodEntries.push({ mesh, mat });
    }

    // Metal hardware: lathed from the photo's own silhouette + tint strip
    for (const m of nextPlan.metals) {
      const tintTex = new THREE.DataTexture(
        m.tint,
        m.tintHeight,
        1,
        THREE.RGBAFormat,
      );
      tintTex.colorSpace = THREE.SRGBColorSpace;
      tintTex.wrapS = THREE.ClampToEdgeWrapping;
      tintTex.wrapT = THREE.RepeatWrapping;
      tintTex.minFilter = THREE.LinearFilter;
      tintTex.magFilter = THREE.LinearFilter;
      tintTex.generateMipmaps = false;
      tintTex.needsUpdate = true;
      penTextures.push(tintTex);
      let lum = 0;
      for (let i = 0; i < m.tintHeight; i++) {
        const o = i * 4;
        lum +=
          (0.299 * m.tint[o] + 0.587 * m.tint[o + 1] + 0.114 * m.tint[o + 2]) / 255;
      }
      lum /= m.tintHeight;
      const dark = lum < 0.36;
      const mat = new THREE.MeshPhysicalMaterial({
        map: tintTex,
        color: 0xffffff,
        metalness: dark ? 0.35 : 0.82,
        roughness: dark ? 0.28 : 0.3,
        clearcoat: dark ? 0.8 : 0.35,
        clearcoatRoughness: 0.18,
        envMapIntensity: dark ? 0.85 : 1.0,
      });
      const geo = buildLathe(m.profile, m.x0, m.x1, cX, {
        segments: 72,
        closeLeft: true,
        closeRight: true,
        uv: "metal",
      });
      remapMetalUV(geo);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = "metal";
      group.add(mesh);
    }

    // Clip: curved patch of the hardware photo hugging the cap
    if (nextPlan.clip) {
      const clipTex = makeClipTexture(nextPlan.clip, pixels);
      if (clipTex) {
        penTextures.push(clipTex);
        const mat = new THREE.MeshStandardMaterial({
          map: clipTex,
          alphaTest: 0.38,
          side: THREE.DoubleSide,
          metalness: 0.35,
          roughness: 0.42,
          envMapIntensity: 0.75,
        });
        const geo = buildClipGeometry(nextPlan, nextPlan.clip, cX);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.name = "clip";
        group.add(mesh);
      }
    }

    return group;
  }

  // --- Wood shavings drifting behind the pen --------------------------------
  const SHAVINGS = 12;
  const shavingsGeo = new THREE.TorusGeometry(0.024, 0.0052, 5, 14, Math.PI * 1.35);
  const shavingsMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0,
    envMapIntensity: 0.7,
  });
  const shavings = new THREE.InstancedMesh(shavingsGeo, shavingsMat, SHAVINGS);
  shavings.frustumCulled = false;
  const shavingSeeds = Array.from({ length: SHAVINGS }, (_, i) => {
    const r = (n: number) => {
      const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    return {
      x0: (r(1) * 2 - 1) * 2.1,
      y: (r(2) * 2 - 1) * 0.3,
      z: -0.25 - r(3) * 0.45,
      speed: 0.025 + r(4) * 0.04,
      phase: r(5) * Math.PI * 2,
      rx: r(6) * Math.PI,
      ry: r(7) * Math.PI,
      rz: r(8) * Math.PI,
      vr: 0.25 + r(9) * 0.5,
      scale: 0.65 + r(10) * 0.85,
    };
  });
  const shavingPalette = [
    new THREE.Color(0xf1d5a3),
    new THREE.Color(0xe6b878),
    new THREE.Color(0xf8ead0),
    new THREE.Color(0xd39a58),
  ];
  shavingSeeds.forEach((_, i) => {
    shavings.setColorAt(i, shavingPalette[i % shavingPalette.length]);
  });
  if (shavings.instanceColor) shavings.instanceColor.needsUpdate = true;
  scene.add(shavings);
  const shavingDummy = new THREE.Object3D();

  // --- State ----------------------------------------------------------------
  let currentGrainUrl: string = options.grain;
  let grainMaps: GrainMaps | null = null;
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
  let baseDist = 4;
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
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const dW = halfWidth / (FILL * tan * camera.aspect);
    const dH = 0.25 / tan;
    baseDist = Math.max(dW, dH, 1.2);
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
    const t = now / 1000;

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
    const driftX = idle ? Math.sin(time * 0.32) * 0.07 : 0;
    const driftY = idle ? Math.cos(time * 0.27) * 0.04 : 0;

    // Idle float and micro sway
    const sway = idle ? Math.sin(time * 0.55) * 0.04 : 0;
    const float = idle ? Math.sin(time * 0.85) * 0.012 : 0;

    pivot.rotation.x = spin + turnOffset + sway;
    root.position.y = float;
    root.position.z = turnPop;
    root.rotation.z = wobbleZ;
    root.rotation.y = wobbleY;

    // Shavings
    const showShavings = !reduced;
    shavings.visible = showShavings;
    if (showShavings) {
      for (let i = 0; i < SHAVINGS; i++) {
        const s = shavingSeeds[i];
        const span = 4.4;
        let x = s.x0 + t * s.speed;
        x = ((((x + span / 2) % span) + span) % span) - span / 2;
        const y = s.y + Math.sin(t * 0.3 + s.phase) * 0.06;
        shavingDummy.position.set(x, y, s.z);
        shavingDummy.rotation.set(
          s.rx + t * s.vr * 0.4,
          s.ry + t * s.vr,
          s.rz + t * s.vr * 0.6,
        );
        const breathe = 0.85 + 0.15 * Math.sin(t * 0.5 + s.phase);
        shavingDummy.scale.setScalar(s.scale * breathe);
        shavingDummy.updateMatrix();
        shavings.setMatrixAt(i, shavingDummy.matrix);
      }
      shavings.instanceMatrix.needsUpdate = true;
    }

    camera.position.set(px * 0.3 + driftX, -py * 0.18 + 0.02 + driftY, baseDist);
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
  function applyGrain(maps: GrainMaps, url: string, animate: boolean) {
    const old = grainMaps;
    const canFade = animate && old !== null && ghosts.length === 0;
    grainMaps = maps;
    currentGrainUrl = url;
    if (canFade && old) {
      const now = performance.now();
      for (const { mesh, mat } of woodEntries) {
        // Ghost of the previous grain dissolving over the new one
        const ghostMat = mat.clone();
        ghostMat.map = old.map;
        ghostMat.bumpMap = old.bump;
        ghostMat.roughnessMap = old.rough;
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
        if (!disposed) disposeMaps(old);
      }, 460);
      grainTimers.add(timer);
    } else {
      disposeMaps(old);
    }
    for (const { mat } of woodEntries) {
      mat.map = maps.map;
      mat.bumpMap = maps.bump;
      mat.roughnessMap = maps.rough;
      mat.needsUpdate = true;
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
      const maps = makeGrainMaps(img);
      if (disposed) {
        disposeMaps(maps);
        return;
      }
      applyGrain(maps, url, true);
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
    const [hardwareImg, grainImg] = await Promise.all([
      loadImage(cutout.src),
      loadImage(options.grain),
    ]);
    if (disposed || options.signal?.aborted) {
      abortSetup();
      return null;
    }

    const lw = Math.max(1, Math.round(cutout.width));
    const lh = Math.max(1, Math.round(cutout.height));
    const cv = document.createElement("canvas");
    cv.width = lw;
    cv.height = lh;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      abortSetup();
      return null;
    }
    ctx.drawImage(hardwareImg, 0, 0, lw, lh);
    const imageData = ctx.getImageData(0, 0, lw, lh);
    const pixels: Pixels = { data: imageData.data, width: lw, height: lh };
    const nextPlan = analyzeHardware(cutout, pixels);
    if (!nextPlan) {
      abortSetup();
      return null;
    }

    grainMaps = makeGrainMaps(grainImg);
    penGroup = buildPen(nextPlan, pixels, grainMaps);
    pivot.add(penGroup);
    halfWidth = ((nextPlan.spanX1 - nextPlan.spanX0) / 2) * PX + 0.03;

    // Paint the first frame before showing the canvas, so it never flashes empty
    fit();
    camera.position.set(0, 0.02, baseDist);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    container.appendChild(canvas);
  } catch {
    for (const { mat } of woodEntries) mat.dispose();
    disposeMaps(grainMaps);
    grainMaps = null;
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
    disposeMaps(grainMaps);
    grainMaps = null;
    shavingsGeo.dispose();
    shavingsMat.dispose();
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
