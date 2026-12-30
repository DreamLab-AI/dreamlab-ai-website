/**
 * The lab, drawn in the ground floor of the wing. The room lines up with the
 * house model's own walls. Equipment is schematic: the kit and its numbers are
 * real, the positions are indicative. The speaker plan follows the lab's
 * 8 m x 6.8 m audio layout, with the LED wall on the long inner wall.
 */
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Euler,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Plane,
  PlaneGeometry,
  Quaternion,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { LabItemId } from "./tour";

/** Inner faces of the room in the model's frame, in metres. */
export const ROOM = { x0: 0.35, x1: 8.05, z0: -6.83, z1: -13.75 };
const OUTER = { x0: 0, x1: 8.4, z1: -14.1 };

/** The cut falls from the LED wall to the garden wall, so that wall hides little. */
const CUT_HEIGHT = 2.44;
const CUT_SLOPE = 0.212;
const cutAt = (z: number) => CUT_HEIGHT + CUT_SLOPE * (z - ROOM.z0);
/** Raised this far, the cut clears the wing's roof and removes nothing. */
export const CUT_CLEAR = 6.5;

/**
 * Planes for `clipIntersection`: only what lies beyond all three is removed,
 * which is the wing above the lab. `lift` raises the cut.
 */
export function createCut() {
  const top = new Plane();
  const setLift = (lift: number) => {
    top.normal.set(0, -1, CUT_SLOPE);
    top.constant = CUT_HEIGHT - CUT_SLOPE * ROOM.z0 + lift;
    top.normalize(); // the renderer relies on unit normals
  };
  setLift(CUT_CLEAR);
  return {
    planes: [top, new Plane(new Vector3(-1, 0, 0), -0.35), new Plane(new Vector3(0, 0, 1), 6.75)],
    setLift,
  };
}

/** Plan position: u along the LED wall (0 to 8), v out from it (0 to 6.8). */
const at = (u: number, y: number, v: number) =>
  new Vector3(
    ROOM.x0 + (u / 8) * (ROOM.x1 - ROOM.x0),
    y,
    ROOM.z0 + (v / 6.8) * (ROOM.z1 - ROOM.z0),
  );

const DARK = 0x24282d;
const STEEL = 0xa9b0b6;
const OAK = 0xa8845c;
const LINE = 0xd5dade;
const ACTION = 0x22d3ee;

/** Collects coloured solids into one mesh, with one set of outlines. */
class Builder {
  private solids: BufferGeometry[] = [];
  private edges: BufferGeometry[] = [];

  add(geometry: BufferGeometry, position: Vector3, colour: number, outline = true, turn = new Quaternion()) {
    geometry.applyQuaternion(turn).translate(position.x, position.y, position.z);
    const count = geometry.getAttribute("position").count;
    const { r, g, b } = new Color(colour);
    geometry.setAttribute(
      "color",
      new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3),
    );
    if (outline) this.edges.push(new EdgesGeometry(geometry, 30));
    this.solids.push(geometry);
  }

  box(w: number, h: number, d: number, position: Vector3, colour: number, outline = true, turn?: Quaternion) {
    this.add(new BoxGeometry(w, h, d), position, colour, outline, turn);
  }

  /** A square bar between two points. */
  bar(from: Vector3, to: Vector3, thickness: number, colour: number) {
    const along = to.clone().sub(from);
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize());
    const middle = from.clone().add(to).multiplyScalar(0.5);
    this.box(thickness, along.length(), thickness, middle, colour, false, turn);
  }

  /** Four-chord box truss with zigzag bracing. */
  truss(from: Vector3, to: Vector3, size = 0.2) {
    const along = to.clone().sub(from);
    const length = along.length();
    along.divideScalar(length);
    const side = Math.abs(along.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    const other = new Vector3().crossVectors(along, side);
    const corner = (k: number, distance: number) =>
      from
        .clone()
        .addScaledVector(along, distance)
        .addScaledVector(side, (k === 0 || k === 3 ? -size : size) / 2)
        .addScaledVector(other, (k < 2 ? -size : size) / 2);
    const bays = Math.max(1, Math.round(length / 0.36));
    for (let k = 0; k < 4; k++) {
      this.bar(corner(k, 0), corner(k, length), 0.03, STEEL);
      for (let i = 0; i < bays; i++) {
        const [a, b] = i % 2 ? [(k + 1) % 4, k] : [k, (k + 1) % 4];
        this.bar(corner(a, (i / bays) * length), corner(b, ((i + 1) / bays) * length), 0.012, STEEL);
      }
    }
  }

  build() {
    const group = new Group();
    const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
    const mesh = new Mesh(mergeGeometries(this.solids), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    const lines = new LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.45 });
    if (this.edges.length) group.add(new LineSegments(mergeGeometries(this.edges), lines));
    for (const geometry of [...this.solids, ...this.edges]) geometry.dispose();
    return { group, material, lines };
  }
}

function paint(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A rounded triangle wave from 0 to 1: a run of summits. */
const peak = (t: number) => {
  const slope = 1 - Math.abs(2 * (t - Math.floor(t)) - 1);
  return slope * slope * (2 - slope);
};

/** What the LED wall shows: layered fells in evening light, in flat tones. */
const fells = () =>
  paint(1536, 640, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 460);
    sky.addColorStop(0, "#0d4557");
    sky.addColorStop(0.6, "#4d93a0");
    sky.addColorStop(1, "#d6e0d6");
    c.fillStyle = sky;
    c.fillRect(0, 0, 1536, 640);
    ["#7fadb1", "#548a93", "#326772", "#1a4752", "#0b2a33"].forEach((tone, i) => {
      c.fillStyle = tone;
      c.beginPath();
      c.moveTo(0, 640);
      for (let x = 0; x <= 1536; x += 4) {
        const t = x / 1536;
        const ridge =
          peak(t * (1.3 + i * 0.35) + i * 0.37) * 120 +
          peak(t * (4.7 + i) + i * 0.61) * 38 +
          peak(t * 17 + i * 0.23) * 9;
        c.lineTo(x, 330 + i * 70 - ridge * (1 - i * 0.14));
      }
      c.lineTo(1536, 640);
      c.fill();
    });
    c.strokeStyle = "rgba(0, 20, 26, 0.22)";
    for (let x = 128; x < 1536; x += 128) c.strokeRect(x, -2, 0, 644);
    for (let y = 128; y < 640; y += 128) c.strokeRect(-2, y, 1540, 0);
  });

/** Boards, with soft shade painted along the walls and under the furniture. */
const floorboards = (shade: { u: number; v: number; w: number; d: number }[]) =>
  paint(1024, 880, (c) => {
    c.fillStyle = "#a88a69";
    c.fillRect(0, 0, 1024, 880);
    for (let row = 0; row < 40; row++) {
      for (let k = -1; k < 6; k++) {
        const tone = Math.sin(row * 12.9898 + k * 78.233) * 43758.5453;
        const light = tone - Math.floor(tone);
        c.fillStyle = `hsl(${29 + light * 4} 27% ${49 + light * 9}%)`;
        c.fillRect(k * 210 + ((row * 83) % 210), row * 22, 209, 21.2);
      }
    }
    // Only the blurred shadow lands on the floor: the shape itself is far off it.
    const soft = (x: number, y: number, w: number, d: number, blur: number, alpha: number) => {
      c.shadowColor = `rgba(20, 14, 10, ${alpha})`;
      c.shadowBlur = blur;
      c.shadowOffsetX = 4000;
      c.fillStyle = "#000";
      c.fillRect(x - 4000, y, w, d);
    };
    soft(-60, -60, 1144, 66, 70, 0.75);
    soft(-60, 874, 1144, 66, 70, 0.6);
    soft(-60, -60, 66, 1000, 70, 0.6);
    soft(1018, -60, 66, 1000, 70, 0.6);
    for (const { u, v, w, d } of shade) {
      soft(((u - w / 2) / 8) * 1024, ((v - d / 2) / 6.8) * 880, w * 128, d * 129, 40, 0.6);
    }
  });

/**
 * Draws a material about half a metre nearer than it is. The wall behind a cut
 * face is clipped per pixel, not per sample, so where it is seen edge-on it
 * would otherwise pierce the face as a dotted line.
 */
function bringForward(material: Material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      "#include <project_vertex>\ngl_Position.z -= 0.0012 * gl_Position.w;",
    );
  };
  material.customProgramCacheKey = () => "forward";
}

/** Flat faces on the cut, so that the house reads as a section and not as a shell. */
function sectionFaces() {
  const group = new Group();
  const cutFace = new MeshStandardMaterial({ color: 0x33383d, roughness: 1, side: DoubleSide });
  const outline = new LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.55 });
  bringForward(cutFace);
  bringForward(outline);
  const addFace = (geometry: BufferGeometry) => {
    const mesh = new Mesh(geometry, cutFace);
    group.add(mesh, new LineSegments(new EdgesGeometry(geometry), outline));
  };

  // Wall tops. The gaps are the openings in the model: the terrace door to the
  // west, the tall window and the folding doors to the garden.
  const { x0, x1, z0, z1 } = ROOM;
  const tops = [
    [-0.35, x0, z0, -11.13],
    [OUTER.x0, x0, -11.13, -12.2],
    [OUTER.x0, x0, -13.1, OUTER.z1],
    [x1, OUTER.x1, z0, OUTER.z1],
    [x0, 0.45, z1, OUTER.z1],
    [2.9, 4.94, z1, OUTER.z1],
    [7.46, x1, z1, OUTER.z1],
  ];
  const quads = tops.map(([a, b, c, d]) => {
    const quad = new BufferGeometry();
    const up = 0.004;
    quad.setAttribute(
      "position",
      new Float32BufferAttribute(
        [a, cutAt(c) + up, c, b, cutAt(c) + up, c, b, cutAt(d) + up, d, a, cutAt(d) + up, d],
        3,
      ),
    );
    quad.setIndex([0, 1, 2, 0, 2, 3]);
    quad.computeVertexNormals();
    return quad;
  });
  addFace(mergeGeometries(quads));
  quads.forEach((quad) => quad.dispose());

  // The wing behind the LED wall, up to the underside of its roof.
  const slope = 2.9 / 4.2;
  const cross = 3.4 + slope * (8.4 - 6.75) - 0.12;
  const ridge = 6.3 - 0.12;
  const reach = (ridge - cross) / slope;
  const wing = new Shape();
  wing.moveTo(-0.35, CUT_HEIGHT);
  wing.lineTo(8.4, CUT_HEIGHT);
  wing.lineTo(8.4, cross);
  wing.lineTo(4.2 + reach, cross);
  wing.lineTo(4.2, ridge);
  wing.lineTo(4.2 - reach, cross);
  wing.lineTo(0, cross);
  wing.lineTo(0, 5.4); // the end of the main house's garden wall
  wing.lineTo(-0.35, 5.4);
  wing.closePath();
  addFace(new ShapeGeometry(wing).translate(0, 0, -6.76));

  // The edge of the terrace beside the lab (drawn in z, y; then turned to face it).
  const deck = new Shape();
  deck.moveTo(6.76, cutAt(-6.76));
  deck.lineTo(11.13, cutAt(-11.13));
  deck.lineTo(11.13, 3.75);
  deck.lineTo(10.93, 3.75);
  deck.lineTo(10.93, 2.7);
  deck.lineTo(6.76, 2.7);
  deck.closePath();
  addFace(new ShapeGeometry(deck).rotateY(Math.PI / 2).translate(-0.345, 0, 0));
  return group;
}

export interface Lab {
  group: Group;
  /** Solid parts to test a tap against, by item. */
  targets: Map<Object3D, LabItemId>;
  highlight: (item: LabItemId | null) => void;
}

export function createLab(): Lab {
  const group = new Group();
  group.name = "lab";

  const table = { u: 4, v: 4, w: 2.4, d: 1.1 };
  const rack = { u: 7.45, v: 5.75, w: 0.8, d: 0.62 };

  // ── Room ─────────────────────────────────────────────────────────────────
  const width = ROOM.x1 - ROOM.x0;
  const depth = ROOM.z0 - ROOM.z1;
  const centre = at(4, 0, 3.4);
  const floor = new Mesh(
    // Turned so that the top of the painted plan lies along the LED wall.
    new PlaneGeometry(width, depth).rotateX(-Math.PI / 2).scale(1, 1, -1),
    new MeshStandardMaterial({
      map: floorboards([
        { u: table.u, v: table.v, w: table.w, d: table.d },
        { u: rack.u, v: rack.v, w: rack.w, d: rack.d },
        { u: 0.5, v: 0.5, w: 0.5, d: 0.5 },
        { u: 7.5, v: 0.5, w: 0.5, d: 0.5 },
        { u: 4, v: 0.1, w: 6, d: 0.2 },
      ]),
      roughness: 0.7,
      side: DoubleSide,
    }),
  );
  floor.geometry.computeVertexNormals();
  floor.position.set(centre.x, 0.015, centre.z);
  floor.receiveShadow = true;
  const wall = new Mesh(
    new BoxGeometry(width + 0.7, CUT_HEIGHT, 0.08).translate(centre.x, CUT_HEIGHT / 2, ROOM.z0 + 0.05),
    new MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.95 }),
  );
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(floor, wall, sectionFaces());

  // ── LED wall ─────────────────────────────────────────────────────────────
  const led = new Builder();
  led.box(6.08, 2.54, 0.1, at(4, 1.29, 0.08), DARK);
  const screen = new Mesh(
    new PlaneGeometry(6, 2.5).rotateY(Math.PI),
    new MeshBasicMaterial({ map: fells(), toneMapped: false }),
  );
  screen.position.copy(at(4, 1.29, 0.08)).z -= 0.056;

  // ── Spatial sound ────────────────────────────────────────────────────────
  const audio = new Builder();
  const TRUSS_Y = 2.3;
  const [near, far, left, right] = [0.3, 6.45, 0.28, 7.72];
  for (const u of [left, right]) {
    audio.truss(at(u, TRUSS_Y, near), at(u, TRUSS_Y, far));
    for (const v of [near, far]) audio.truss(at(u, 0.02, v), at(u, TRUSS_Y - 0.1, v), 0.16);
  }
  const heightRows = [1.5, 3.4, 5.3];
  for (const v of [...heightRows, far]) audio.truss(at(left, TRUSS_Y, v), at(right, TRUSS_Y, v), 0.16);

  const speaker = (position: Vector3, tilt: number) => {
    const yaw = Math.atan2(centre.x - position.x, centre.z - position.z);
    const turn = new Quaternion().setFromEuler(new Euler(tilt, yaw, 0, "YXZ"));
    audio.box(0.2, 0.3, 0.18, position, DARK, true, turn);
    const front = new Vector3(0, -0.04, 0.095).applyQuaternion(turn).add(position);
    const cone = new CylinderGeometry(0.065, 0.065, 0.012, 20).rotateX(Math.PI / 2);
    audio.add(cone, front, STEEL, false, turn);
  };
  for (const v of heightRows) for (const u of [1.5, 4, 6.5]) speaker(at(u, 2.02, v), 0.5);

  // 13 at ear level: five on the garden side, three down each side, one each
  // side of the LED wall.
  const ear: [number, number][] = [
    ...[1, 2.5, 4, 5.5, 7].map((u): [number, number] => [u, 6.45]),
    ...[2, 3.4, 4.8].flatMap((v): [number, number][] => [[left, v], [right, v]]),
    [0.55, 0.42],
    [7.45, 0.42],
  ];
  for (const [u, v] of ear) {
    audio.bar(at(u, 1.3, v), at(u, TRUSS_Y - 0.08, v), 0.025, STEEL);
    speaker(at(u, 1.2, v), 0);
  }
  for (const u of [0.6, 7.4]) audio.box(0.46, 0.5, 0.46, at(u, 0.27, 0.55), DARK);

  // ── GPU cluster: one rack, eight cards ───────────────────────────────────
  const gpu = new Builder();
  const rackAt = at(rack.u, 0, rack.v);
  gpu.box(rack.w, 1.5, rack.d, rackAt.clone().setY(0.77), DARK);
  for (let i = 0; i < 8; i++) {
    // On the face towards the room, which is also the side the view comes from.
    gpu.box(0.03, 0.11, rack.d - 0.1, new Vector3(rackAt.x - rack.w / 2 - 0.01, 0.24 + i * 0.155, rackAt.z), 0x59626a);
    gpu.box(0.02, 0.02, 0.05, new Vector3(rackAt.x - rack.w / 2 - 0.03, 0.24 + i * 0.155, rackAt.z + 0.2), ACTION, false);
  }

  // ── Table and four chairs ────────────────────────────────────────────────
  const desk = new Builder();
  desk.box(table.w, 0.05, table.d, at(table.u, 0.735, table.v), OAK);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const leg = at(table.u, 0.36, table.v);
      leg.x += x * (table.w / 2 - 0.08);
      leg.z += z * (table.d / 2 - 0.08);
      desk.box(0.06, 0.7, 0.06, leg, DARK, false);

      const seat = at(table.u, 0.45, table.v);
      seat.x += x * 0.58;
      seat.z += z * (table.d / 2 + 0.28);
      desk.box(0.46, 0.05, 0.46, seat, 0xd9dcde);
      desk.box(0.46, 0.42, 0.04, seat.clone().add(new Vector3(0, 0.28, z * 0.22)), 0xd9dcde);
      for (const dx of [-0.19, 0.19])
        for (const dz of [-0.19, 0.19])
          desk.box(0.025, 0.42, 0.025, seat.clone().add(new Vector3(dx, -0.23, dz)), DARK, false);
    }

  const items = { led: led.build(), audio: audio.build(), gpu: gpu.build(), table: desk.build() };
  items.led.group.add(screen);
  const targets = new Map<Object3D, LabItemId>();
  for (const id of Object.keys(items) as LabItemId[]) {
    group.add(items[id].group);
    items[id].group.traverse((o) => {
      if (o instanceof Mesh) targets.set(o, id);
    });
  }

  return {
    group,
    targets,
    highlight(selected) {
      for (const id of Object.keys(items) as LabItemId[]) {
        const { material, lines } = items[id];
        const on = id === selected;
        material.emissive.set(on ? ACTION : 0x000000);
        material.emissiveIntensity = on ? 0.38 : 0;
        lines.color.set(on ? ACTION : LINE);
        lines.opacity = on ? 1 : selected ? 0.2 : 0.45;
      }
    },
  };
}
