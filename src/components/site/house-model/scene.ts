/**
 * The three.js side of the Fairfield House tour. Only HouseTour.tsx loads
 * this module, with a dynamic import(), so three stays out of the page bundle.
 *
 * Units are metres, y is up. The road front of the house faces +z and the
 * garden side faces -z. Frames are drawn on demand: while the camera moves or
 * something loads, and not at all when the picture is still, off-screen or in
 * a hidden tab.
 */
import {
  BackSide,
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  LinearSRGBColorSpace,
  Loader,
  DoubleSide,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SphereGeometry,
  Spherical,
  SRGBColorSpace,
  Texture,
  TOUCH,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader, type GLTFLoaderPlugin, type GLTFParser } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createCut, createLab, CUT_CLEAR, ROOM } from "./lab";
import type { LabItemId, StopId } from "./tour";

export interface HouseSceneOptions {
  canvas: HTMLCanvasElement;
  houseUrl: string;
  siteUrl: string;
  /** The landscape beyond the site; leave it out to spare the download. */
  surroundUrl?: string;
  /** Aborting stops the downloads; the promise then rejects. */
  signal: AbortSignal;
  /** Read at each camera move, so a changed system setting applies at once. */
  reducedMotion: () => boolean;
  /** House download, 0 to 1. */
  onProgress: (fraction: number) => void;
  onContextLost: () => void;
  /** A tap on a piece of lab equipment, or on nothing (null). */
  onPick: (item: LabItemId | null) => void;
}

export interface HouseScene {
  /** Settles when the grounds are in place; rejects if they fail to load. */
  siteLoaded: Promise<void>;
  /** Settles when the landscape is in place; rejects if there is none to show. */
  surroundLoaded: Promise<void>;
  /** Turn the view by an angle in degrees; positive turns the house to the left. */
  rotate: (degrees: number) => void;
  /** Multiply the viewing distance: below 1 moves closer. */
  zoom: (factor: number) => void;
  /** Travel to a stop, or back to its opening view. */
  goTo: (stop: StopId) => void;
  highlight: (item: LabItemId | null) => void;
  dispose: () => void;
}

const FOV = 32;
const MOVE_MS = 700;
const TRAVEL_MS = 1900;
const INTRO_MS = 3200;
const INTRO_TURN = MathUtils.degToRad(38);
const TAP_PX = 6;

/** The ground is lost in the page colour between these distances from the house, in metres. */
const SITE_FADE = new Vector2(27, 45);
/** The same once the landscape is in place. Its own rim is at 220 m. */
const SURROUND_FADE = new Vector2(95, 205);
const REVEAL_MS = 1400;

interface View {
  /** Camera bearing (0 looks from the road, 180 from the garden) and height, in degrees. */
  bearing: number;
  elevation: number;
  target: Vector3;
  /** What the frame must hold, relative to the target. */
  outline: Vector3[];
  /** Share of the frame it may fill. */
  fill: number;
  /** Lowest and highest camera, in degrees above the ground. */
  range: [number, number];
  /** How far the view may turn from its bearing; none means all the way round. */
  swing?: number;
  /** Closest distance to the target, in metres. */
  closest: number;
  /** Furthest distance, as a multiple of the opening one. */
  reach: number;
}

const easeInOut = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

const isMesh = (o: Object3D): o is Mesh => (o as Mesh).isMesh === true;
const materialsOf = (mesh: Mesh): Material[] =>
  Array.isArray(mesh.material) ? mesh.material : [mesh.material];

async function download(url: string, signal: AbortSignal, onProgress?: (fraction: number) => void) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const total = Number(response.headers.get("Content-Length"));
  if (!onProgress || !response.body || !total) return response.arrayBuffer();

  const reader = response.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress(Math.min(1, received / total));
  }
  return new Blob(chunks).arrayBuffer();
}

/**
 * Decodes the embedded WebP images straight from memory. GLTFLoader would go
 * through blob: URLs, which the site's Content-Security-Policy refuses. The
 * policy refuses WebAssembly too, so the models must not use meshopt or Draco.
 */
const webpFromMemory = (parser: GLTFParser): GLTFLoaderPlugin => ({
  name: "EXT_texture_webp", // replaces the loader's own handler
  loadTexture(index: number) {
    const source: number | undefined = parser.json.textures[index].extensions?.EXT_texture_webp?.source;
    if (source === undefined) return null;
    const loader = Object.assign(new Loader(), {
      isKTX2Loader: true, // the flag that makes GLTFLoader hand over the bytes
      parse(bytes: ArrayBuffer, resolve: (texture: Texture) => void, reject: (error: unknown) => void) {
        createImageBitmap(new Blob([bytes], { type: "image/webp" }), {
          premultiplyAlpha: "none",
          colorSpaceConversion: "none",
        }).then((bitmap) => {
          const texture = new Texture(bitmap);
          texture.needsUpdate = true;
          resolve(texture);
        }, reject);
      },
    });
    return parser.loadTextureImage(index, source, loader);
  },
});

async function loadGlb(url: string, signal: AbortSignal, onProgress?: (fraction: number) => void) {
  const data = await download(url, signal, onProgress);
  const { scene } = await new GLTFLoader().register(webpFromMemory).parseAsync(data, "");
  if (signal.aborted) {
    disposeTree(scene);
    signal.throwIfAborted();
  }
  return scene;
}

function disposeTree(root: Object3D) {
  root.traverse((o) => {
    if (!isMesh(o)) return;
    o.geometry.dispose();
    for (const material of materialsOf(o)) {
      for (const value of Object.values(material)) {
        if (!(value instanceof Texture)) continue;
        value.dispose();
        if (value.image instanceof ImageBitmap) value.image.close();
      }
      material.dispose();
    }
  });
}

/** An overcast sky as image-based light: cool above, dim and warm from the ground. */
function skyLight(renderer: WebGLRenderer) {
  const geometry = new SphereGeometry(10, 32, 24);
  const position = geometry.getAttribute("position");
  const colours = new Float32Array(position.count * 3);
  const zenith = new Color(0.62, 0.74, 0.92);
  const horizon = new Color(0.86, 0.9, 0.95);
  const ground = new Color(0.13, 0.13, 0.11);
  const colour = new Color();
  for (let i = 0; i < position.count; i++) {
    const height = position.getY(i) / 10;
    if (height >= 0) colour.lerpColors(horizon, zenith, Math.sqrt(height));
    else colour.lerpColors(horizon, ground, Math.min(1, -height * 8));
    colour.toArray(colours, i * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  const material = new MeshBasicMaterial({ vertexColors: true, side: BackSide });
  const sky = new Scene();
  sky.add(new Mesh(geometry, material));
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(sky, 0.02);
  generator.dispose();
  geometry.dispose();
  material.dispose();
  return target;
}

/**
 * The lawn stops in a stepped line about 34 m out, where a plain strip in one
 * colour (#6b6b40, 0.147 0.147 0.051 in linear light) takes over. Reaching that
 * colour first hides the line. Both are turned from brown to the green of the
 * fields beyond.
 */
const GREENER = [0.62, 0.92, 1.1];
const GROUND_COLOUR = {
  asIs: "",
  strip: `diffuseColor.rgb *= vec3( ${GREENER.map((c) => c.toFixed(3)).join(", ")} );`,
  lawn: `diffuseColor.rgb = mix( diffuseColor.rgb, vec3( ${[0.147, 0.147, 0.051].map((c, i) => (c * GREENER[i]).toFixed(4)).join(", ")} ),
          smoothstep( 25.0, 33.0, distance( vGround, vec2( -2.0, -6.0 ) ) ) );`,
};
type GroundColour = keyof typeof GROUND_COLOUR;

/**
 * Settle the grounds behind the house: mute the grass and trees, and let
 * everything dissolve into the page colour with distance. It mixes towards the
 * final screen colour, after tone mapping, so the match is exact.
 */
function settle(material: Material, page: Color, fade: Vector2, saturation: number, brightness: number, colour: GroundColour = "asIs") {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPage = { value: page };
    shader.uniforms.uFade = { value: fade }; // shared, so that one change moves every rim
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vGround;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvGround = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vGround;\nuniform vec3 uPage;\nuniform vec2 uFade;")
      .replace(
        "#include <color_fragment>", // after the map and any vertex colours
        `#include <color_fragment>
        ${GROUND_COLOUR[colour]}
        diffuseColor.rgb = ${brightness.toFixed(3)} * mix(
          vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), diffuseColor.rgb, ${saturation.toFixed(3)} );`,
      )
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
        gl_FragColor.rgb = mix( gl_FragColor.rgb, uPage,
          smoothstep( uFade.x, uFade.y, distance( vGround, vec2( -1.7, -5.3 ) ) ) );`,
      );
  };
  material.customProgramCacheKey = () => `settle ${saturation} ${brightness} ${colour}`;
}

/** The colour behind the canvas, as the screen values the shader works in. */
function pageColour(canvas: HTMLCanvasElement) {
  const behind = canvas.parentElement ? getComputedStyle(canvas.parentElement).backgroundColor : "";
  const [r = 11, g = 11, b = 14] = (behind.match(/[\d.]+/g) ?? []).map(Number);
  return new Color().setRGB(r / 255, g / 255, b / 255, LinearSRGBColorSpace);
}

/**
 * One mesh per material instead of one per part: about 20 draw calls for the
 * house, not 200. The files store packed integers, scaled part by part, so the
 * vertices are unpacked into the shared frame first.
 */
function mergeByMaterial(root: Object3D, groupOf: (mesh: Mesh) => string) {
  root.updateMatrixWorld(true);
  const batches = new Map<string, { first: Mesh; geometries: BufferGeometry[] }>();
  root.traverse((o) => {
    if (!isMesh(o) || Array.isArray(o.material)) return;
    const flat = new BufferGeometry();
    for (const name of ["position", "normal", "uv", "uv1"]) {
      const source = o.geometry.getAttribute(name);
      if (!source) continue;
      const values = new Float32Array(source.count * source.itemSize);
      for (let i = 0; i < source.count; i++)
        for (let k = 0; k < source.itemSize; k++) values[i * source.itemSize + k] = source.getComponent(i, k);
      flat.setAttribute(name, new BufferAttribute(values, source.itemSize));
    }
    const count = flat.getAttribute("position").count;
    const index = o.geometry.getIndex();
    flat.setIndex(index ? Array.from(index.array) : Array.from({ length: count }, (_, i) => i));
    flat.applyMatrix4(o.matrixWorld);
    const key = [groupOf(o), o.material.uuid, ...Object.keys(flat.attributes)].join();
    const batch = batches.get(key);
    if (batch) batch.geometries.push(flat);
    else batches.set(key, { first: o, geometries: [flat] });
  });
  const merged = new Group();
  for (const { first, geometries } of batches.values()) {
    const mesh = new Mesh(mergeGeometries(geometries), first.material);
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    merged.add(mesh);
  }
  return merged;
}

/** Load the house and start the viewer. The grounds follow (see `siteLoaded`). */
export async function createHouseScene(options: HouseSceneOptions): Promise<HouseScene> {
  const { canvas, signal, reducedMotion } = options;

  const house = await loadGlb(options.houseUrl, signal, options.onProgress);

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (error) {
    disposeTree(house);
    throw error;
  }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearAlpha(0); // the page surface shows through
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // nothing moves but the camera

  renderer.localClippingEnabled = true; // for the cut through the wing

  const page = pageColour(canvas);
  const fade = SITE_FADE.clone();
  const scene = new Scene();
  const sky = skyLight(renderer);
  scene.environment = sky.texture;
  scene.environmentIntensity = 0.62;

  // ── The house ────────────────────────────────────────────────────────────
  const cut = createCut();
  const lab = createLab();
  lab.group.visible = false;
  scene.add(lab.group);

  // The model has no rooms behind its windows: dark glass hides the empty shell.
  const glass = new MeshStandardMaterial({
    color: 0x1a2329,
    roughness: 0.08,
    envMapIntensity: 1.4,
    transparent: true,
    opacity: 0.9,
    side: DoubleSide,
  });
  glass.forceSinglePass = true;
  const labWindows = glass.clone(); // these two clear as the lab opens
  house.traverse((o) => {
    if (!isMesh(o)) return;
    const pane = o.name.startsWith("glass_");
    o.castShadow = !pane;
    o.receiveShadow = !pane;
    if (/^glass_window_02[01]/.test(o.name)) o.material = labWindows;
    else if (pane) o.material = glass;
    for (const material of materialsOf(o)) {
      material.clippingPlanes = cut.planes;
      material.clipIntersection = true;
      material.clipShadows = true;
    }
  });
  const building = mergeByMaterial(house, () => "");
  scene.add(building);

  const bounds = new Box3().setFromObject(building);
  const centre = bounds.getCenter(new Vector3());
  centre.y -= 1.2; // the near ground takes room at the foot of the frame

  // ── The sun ──────────────────────────────────────────────────────────────
  // Low enough to model the walls, and off the garden corner so that the
  // garden side and the gable are lit and the road front is only half in shade.
  const sun = new DirectionalLight(0xfff4e6, 2.8);
  sun.position.copy(centre).add(new Vector3(-34, 38, -22));
  sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 2.5;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 5, far: 110 });
  scene.add(sun, sun.target);

  // ── Camera and controls ──────────────────────────────────────────────────
  const camera = new PerspectiveCamera(FOV, 1, 1, 420);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = !reducedMotion();
  controls.dampingFactor = 0.1;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.8;
  controls.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_ROTATE };
  // OrbitControls claims every touch. A vertical one-finger swipe scrolls the
  // page; a sideways drag turns the house and a pinch zooms.
  canvas.style.touchAction = "pan-y";

  // The plain wheel scrolls the page. Ctrl or Cmd with the wheel zooms, and so
  // does a trackpad pinch, which browsers report as Ctrl with the wheel.
  const onWheel = (event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey) event.stopImmediatePropagation();
  };
  canvas.addEventListener("wheel", onWheel, { capture: true });

  // ── Stops ────────────────────────────────────────────────────────────────
  /** The house's own vertices on a half-metre grid: a box would frame it loosely. */
  const houseOutline = new Map<string, Vector3>();
  building.traverse((o) => {
    if (!isMesh(o)) return;
    const position = o.geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const point = new Vector3().fromBufferAttribute(position, i);
      houseOutline.set(point.toArray().map((n) => Math.round(n * 2)).join(), point.sub(centre));
    }
  });
  const boxOutline = (min: Vector3, max: Vector3, target: Vector3) =>
    [min.x, max.x].flatMap((x) =>
      [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new Vector3(x, y, z).sub(target))),
    );
  const houseRadius = Math.max(...[...houseOutline.values()].map((p) => p.length()));
  const plot = new Vector3(-1, 1.5, -7);
  const room = new Vector3((ROOM.x0 + ROOM.x1) / 2, 0.9, (ROOM.z0 + ROOM.z1) / 2);
  // Nothing in the landscape stands higher than 14 degrees seen from the house,
  // so from 16 the camera stays clear of the hillside and its trees.
  const around = { range: [16, 82] as [number, number], closest: houseRadius + 4, reach: 1.4 };

  const views: Record<StopId, View> = {
    house: { bearing: 207, elevation: 22, target: centre, outline: [...houseOutline.values()], fill: 0.88, ...around },
    grounds: {
      bearing: 146,
      elevation: 26,
      target: plot,
      outline: boxOutline(new Vector3(-14, -0.5, -19.5), new Vector3(14, 4, 7), plot),
      fill: 0.96,
      ...around,
      closest: houseRadius + 7,
    },
    above: {
      bearing: 180,
      elevation: 74,
      target: plot,
      outline: boxOutline(new Vector3(-14, 0, -19.5), new Vector3(11, 5, 7), plot),
      fill: 0.94,
      ...around,
      closest: houseRadius + 7,
    },
    lab: {
      bearing: 196,
      elevation: 40,
      target: room,
      outline: boxOutline(new Vector3(-0.3, 0, -14.1), new Vector3(8.4, 2.5, -6.8), room),
      fill: 0.92,
      range: [26, 78],
      swing: 62, // beyond this the house itself stands in the way
      closest: 9,
      reach: 1.4,
    },
  };
  /** The grounds stop once the landscape is there: further back, from the valley side towards the hillside. */
  const valley: Partial<View> = {
    bearing: 236,
    elevation: 22,
    outline: boxOutline(new Vector3(-34, -2, -34), new Vector3(30, 6, 24), plot),
    fill: 1,
  };
  const WIDE_REACH = { house: 2.6, grounds: 1.6, above: 2.4 };
  let stop: StopId = "house";

  /** The distance at which a stop's outline fits the frame from this direction. */
  function fitDistance(view: View, theta: number, phi: number) {
    const back = new Vector3().setFromSphericalCoords(1, phi, theta);
    const right = new Vector3(Math.cos(theta), 0, -Math.sin(theta));
    const up = new Vector3().crossVectors(back, right);
    const tanV = Math.tan(MathUtils.degToRad(FOV / 2)) * view.fill;
    const tanH = tanV * camera.aspect;
    return Math.max(
      ...view.outline.map(
        (p) => p.dot(back) + Math.max(Math.abs(p.dot(right)) / tanH, Math.abs(p.dot(up)) / tanV),
      ),
    );
  }

  function openingPose(id: StopId) {
    const view = views[id];
    const theta = MathUtils.degToRad(view.bearing);
    const phi = MathUtils.degToRad(90 - view.elevation);
    return new Spherical(Math.max(view.closest, fitDistance(view, theta, phi)), phi, theta);
  }

  const wrap = (angle: number) => MathUtils.euclideanModulo(angle + Math.PI, 2 * Math.PI) - Math.PI;

  function setLimits() {
    const { bearing, range, swing, closest, reach } = views[stop];
    controls.minDistance = closest;
    controls.maxDistance = openingPose(stop).radius * reach;
    controls.minPolarAngle = MathUtils.degToRad(90 - range[1]);
    controls.maxPolarAngle = MathUtils.degToRad(90 - range[0]);
    controls.minAzimuthAngle = swing ? wrap(MathUtils.degToRad(bearing - swing)) : -Infinity;
    controls.maxAzimuthAngle = swing ? wrap(MathUtils.degToRad(bearing + swing)) : Infinity;
  }

  // ── Moves ────────────────────────────────────────────────────────────────
  const pose = () => new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  function place(s: Spherical, target: Vector3) {
    controls.target.copy(target);
    camera.position.setFromSpherical(s).add(target);
    camera.lookAt(target);
  }

  let lift = CUT_CLEAR;
  function setCut(value: number) {
    if (value === lift) return;
    lift = value;
    cut.setLift(lift);
    labWindows.opacity = MathUtils.lerp(0.16, 0.9, lift / CUT_CLEAR);
    lab.group.visible = lift < CUT_CLEAR;
    renderer.shadowMap.needsUpdate = true;
  }

  interface Move {
    from: Spherical;
    to: Spherical;
    fromTarget: Vector3;
    toTarget: Vector3;
    fromLift: number;
    toLift: number;
    start: number;
    duration: number;
    ease: (t: number) => number;
    /** Travel between stops runs to its end; other moves give way to a drag. */
    travel: boolean;
  }
  let move: Move | null = null;

  function step(m: Move, t: number) {
    const k = m.ease(t);
    const { from, to } = m;
    place(
      new Spherical(
        MathUtils.lerp(from.radius, to.radius, k),
        MathUtils.lerp(from.phi, to.phi, k),
        MathUtils.lerp(from.theta, to.theta, k),
      ),
      new Vector3().lerpVectors(m.fromTarget, m.toTarget, k),
    );
    setCut(MathUtils.lerp(m.fromLift, m.toLift, k));
    if (t < 1) return;
    move = null;
    controls.enabled = true;
    controls.update();
  }

  function moveTo(to: Spherical, duration = MOVE_MS, ease = easeInOut, travel = false) {
    const view = views[stop];
    const middle = MathUtils.degToRad(view.bearing);
    to.radius = MathUtils.clamp(to.radius, controls.minDistance, controls.maxDistance);
    to.phi = MathUtils.clamp(to.phi, controls.minPolarAngle, controls.maxPolarAngle);
    if (view.swing) {
      const swing = MathUtils.degToRad(view.swing);
      to.theta = middle + MathUtils.clamp(wrap(to.theta - middle), -swing, swing);
    }
    const from = pose();
    from.theta = to.theta - wrap(to.theta - from.theta); // the short way round
    move = {
      from,
      to,
      fromTarget: controls.target.clone(),
      toTarget: view.target,
      fromLift: lift,
      toLift: stop === "lab" ? 0 : CUT_CLEAR,
      start: performance.now(),
      duration,
      ease,
      travel: travel || Boolean(move?.travel),
    };
    controls.enabled = !move.travel;
    if (reducedMotion()) step(move, 1);
    invalidate();
  }

  // ── Trees ────────────────────────────────────────────────────────────────
  // A tree that comes between the camera and the house fades out of the way.
  const trees: { centre: Vector3; radius: number; materials: Material[] }[] = [];
  const toHouse = new Vector3();
  const toTree = new Vector3();
  function fadeTrees() {
    toHouse.copy(controls.target).sub(camera.position);
    const distance = toHouse.length();
    toHouse.divideScalar(distance);
    for (const tree of trees) {
      toTree.copy(tree.centre).sub(camera.position);
      const along = toTree.dot(toHouse);
      const aside = Math.sqrt(Math.max(0, toTree.lengthSq() - along * along));
      // Radius, at the tree's depth, of the cone that holds the house.
      const cone = ((stop === "lab" ? 5 : houseRadius * 0.8) * Math.max(0, along)) / distance;
      const clear = along > distance ? 1 : MathUtils.smoothstep(aside - cone - tree.radius, -1, 2.5);
      for (const material of tree.materials) {
        material.opacity = clear;
        material.depthWrite = clear > 0.5;
      }
    }
  }

  // ── Drawing ──────────────────────────────────────────────────────────────
  let frame = 0;
  let reveal: { from: Vector2; start: number } | null = null;
  let onScreen = true;
  let disposed = false;

  function invalidate() {
    if (disposed || frame || !onScreen || document.hidden) return;
    frame = requestAnimationFrame(draw);
  }
  function render() {
    fadeTrees();
    renderer.render(scene, camera);
  }
  function draw(now: number) {
    frame = 0;
    if (move) {
      step(move, MathUtils.clamp((now - move.start) / move.duration, 0, 1));
      if (move) invalidate();
    } else {
      controls.enableDamping = !reducedMotion();
      controls.update(); // fires "change", which asks for the next frame, until damping settles
    }
    if (reveal) {
      const t = reducedMotion() ? 1 : MathUtils.clamp((now - reveal.start) / REVEAL_MS, 0, 1);
      fade.lerpVectors(reveal.from, SURROUND_FADE, easeInOut(t));
      if (t === 1) reveal = null;
      invalidate();
    }
    render();
  }

  const onStart = () => {
    if (!move?.travel) move = null;
    invalidate();
  };
  controls.addEventListener("start", onStart);
  controls.addEventListener("change", invalidate);

  // A tap (not a drag) on lab equipment selects it.
  const raycaster = new Raycaster();
  let pressed: { x: number; y: number } | null = null;
  const onPress = (event: PointerEvent) => {
    pressed = event.isPrimary ? { x: event.clientX, y: event.clientY } : null;
  };
  const onRelease = (event: PointerEvent) => {
    if (!pressed || stop !== "lab" || move) return;
    const drag = Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y);
    pressed = null;
    if (drag > TAP_PX) return;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new Vector2(((event.clientX - left) / width) * 2 - 1, 1 - ((event.clientY - top) / height) * 2),
      camera,
    );
    const [hit] = raycaster.intersectObjects([...lab.targets.keys()], false);
    options.onPick(hit ? (lab.targets.get(hit.object) ?? null) : null);
  };
  canvas.addEventListener("pointerdown", onPress);
  canvas.addEventListener("pointerup", onRelease);

  let fitted = 0;
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    setLimits();
    // Keep the subject the same size in the frame when the frame changes shape.
    const fit = openingPose(stop).radius;
    if (fitted && fitted !== fit) {
      const scale = fit / fitted;
      if (move) {
        move.from.radius *= scale;
        move.to.radius *= scale;
      }
      const current = pose();
      current.radius *= scale;
      place(current, controls.target.clone());
    }
    if (fitted) render(); // at once: setting the size cleared the canvas
    fitted = fit;
  }

  const resizeObserver = new ResizeObserver(resize);
  const screenObserver = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    invalidate();
  });
  document.addEventListener("visibilitychange", invalidate);

  const onLost = (event: Event) => {
    event.preventDefault();
    options.onContextLost();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    screenObserver.disconnect();
    document.removeEventListener("visibilitychange", invalidate);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("wheel", onWheel, { capture: true });
    canvas.removeEventListener("pointerdown", onPress);
    canvas.removeEventListener("pointerup", onRelease);
    controls.dispose();
    disposeTree(house); // the unmerged parts
    disposeTree(scene);
    sun.dispose();
    sky.dispose();
    renderer.dispose();
    renderer.forceContextLoss(); // browsers allow only a few live contexts
  }
  signal.addEventListener("abort", dispose, { once: true });

  // ── First picture, then the grounds ──────────────────────────────────────
  renderer.shadowMap.needsUpdate = true;
  resize();
  const opening = openingPose("house");
  const start = opening.clone();
  if (!reducedMotion()) start.theta -= INTRO_TURN;
  place(start, centre);
  render();
  resizeObserver.observe(canvas);
  screenObserver.observe(canvas);
  moveTo(opening, INTRO_MS, easeOut);

  async function loadSite() {
    const site = await loadGlb(options.siteUrl, signal);
    const settled = new Set<Material>();
    const settleOnce = (material: Material, saturation: number, brightness: number, colour: GroundColour) => {
      if (!settled.has(material)) settle(material, page, fade, saturation, brightness, colour);
      settled.add(material);
    };
    const treeParts: Object3D[] = [];
    site.traverse((part) => {
      if (!part.name.startsWith("site_")) return;
      // The ground takes shadows; walls, steps and trees also cast them.
      const ground = /^site_(terrain|gravel|patio|road|carpark)/.test(part.name);
      const grass = part.name.startsWith("site_terrain");
      const colour = part.name === "site_terrain" ? "lawn" : part.name === "site_terrain_edge" ? "strip" : "asIs";
      const tree = part.name.startsWith("site_tree");
      if (tree) treeParts.push(part);
      part.traverse((o) => {
        if (!isMesh(o)) return;
        o.castShadow = !ground;
        o.receiveShadow = true;
        if (!tree) for (const m of materialsOf(o)) settleOnce(m, grass ? 0.5 : 1, grass ? 0.72 : 1, colour);
      });
    });
    for (const part of treeParts) {
      part.traverse((o) => {
        if (!isMesh(o) || Array.isArray(o.material)) return;
        o.castShadow = true;
      });
      const box = new Box3().setFromObject(part);
      const tree = mergeByMaterial(part, () => "");
      const materials: Material[] = [];
      tree.traverse((o) => {
        if (!isMesh(o) || Array.isArray(o.material)) return;
        o.material = o.material.clone(); // each tree fades by itself
        o.material.transparent = true;
        settle(o.material, page, fade, 0.5, 0.9);
        materials.push(o.material);
      });
      part.removeFromParent();
      scene.add(tree);
      trees.push({
        centre: box.getCenter(new Vector3()),
        radius: box.getSize(new Vector3()).x / 2,
        materials,
      });
    }
    // The car park sits 5 cm proud of the lower gravel with no edge between
    // them, which shows as a black line. This strip is the missing edge.
    const edge = new Mesh(
      new PlaneGeometry(26, 0.06).rotateY(-Math.PI / 2).translate(9.747, -0.126, -6.33),
      new MeshStandardMaterial({ color: 0x77756f, roughness: 1, side: DoubleSide }),
    );
    edge.receiveShadow = true;
    scene.add(mergeByMaterial(site, (mesh) => String(mesh.castShadow)), edge);
    renderer.shadowMap.needsUpdate = true;
    invalidate();
  }

  /** The valley and the hillside around the site. It draws under the site's own soft edge. */
  async function loadSurround(url: string) {
    const surround = await loadGlb(url, signal);
    surround.traverse((o) => {
      if (!isMesh(o)) return;
      const wood = o.name.startsWith("site_surround_trees");
      o.receiveShadow = !wood;
      for (const material of materialsOf(o)) {
        settle(material, page, fade, 0.5, wood ? 1.1 : 0.55);
        material.polygonOffset = true;
        material.polygonOffsetFactor = 1;
        material.polygonOffsetUnits = 2;
        const { map } = material as MeshStandardMaterial;
        if (map) map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      }
    });
    scene.add(surround);

    // The stops out of doors may now look further. Someone who has not moved
    // the view since arriving is taken to the new one.
    const before = openingPose(stop);
    const at = move ? move.to : pose();
    const untouched =
      Math.abs(at.radius - before.radius) < 0.5 &&
      Math.abs(at.phi - before.phi) < 0.01 &&
      Math.abs(wrap(at.theta - before.theta)) < 0.01;
    Object.assign(views.grounds, valley);
    for (const id of ["house", "grounds", "above"] as const) views[id].reach = WIDE_REACH[id];
    setLimits();
    fitted = openingPose(stop).radius;
    if (stop === "grounds" && untouched) moveTo(openingPose(stop), TRAVEL_MS);
    reveal = { from: fade.clone(), start: performance.now() };
    invalidate();
  }

  const siteLoaded = loadSite();
  return {
    siteLoaded,
    // Last, so that it never competes with what the visitor is waiting for.
    surroundLoaded: siteLoaded
      .catch(() => {
        throw new Error("No site to put the landscape around");
      })
      .then(() => {
        if (!options.surroundUrl) throw new Error("Landscape not requested");
        return loadSurround(options.surroundUrl);
      }),
    rotate(degrees) {
      const to = move ? move.to.clone() : pose();
      to.theta += MathUtils.degToRad(degrees);
      moveTo(to);
    },
    zoom(factor) {
      const to = move ? move.to.clone() : pose();
      to.radius *= factor;
      moveTo(to);
    },
    goTo(next) {
      const travel = next !== stop;
      stop = next;
      setLimits();
      fitted = openingPose(stop).radius;
      moveTo(openingPose(stop), travel ? TRAVEL_MS : MOVE_MS, easeInOut, travel);
    },
    highlight(item) {
      lab.highlight(item);
      invalidate();
    },
    dispose,
  };
}
