import * as B from "./babylon";
import { height, noise } from "./world";
import {
  sizes,
  extent,
  valid,
  face,
  snap,
  axes,
  type Part,
  type Kind,
} from "./building";
import { nearest, assembly, remove } from "./vehicle";
import { encode, decode } from "./storage";
const el = (id: string) => document.getElementById(id)!;
const canvas = document.querySelector<HTMLCanvasElement>("#game")!,
  engine = new B.Engine(canvas, true, {
    preserveDrawingBuffer: false,
    stencil: false,
  });
const scene = new B.Scene(engine);
scene.clearColor = new B.Color4(0.58, 0.78, 0.91, 1);
scene.fogMode = B.Scene.FOGMODE_EXP2;
scene.fogDensity = 0.008;
scene.fogColor = new B.Color3(0.58, 0.78, 0.91);
const hemi = new B.HemisphericLight("sky", new B.Vector3(0, 1, 0), scene);
hemi.intensity = 0.85;
const sun = new B.DirectionalLight("sun", new B.Vector3(-0.5, -1, -0.4), scene);
sun.intensity = 0.9;
const mat = (name: string, color: string) => {
  let m = new B.StandardMaterial(name, scene);
  m.diffuseColor = B.Color3.FromHexString(color);
  return m;
};
const grass = mat("grass", "#6ea968"),
  trunk = mat("trunk", "#79543c"),
  leaves = mat("leaves", "#3f8254"),
  blockMat = mat("block", "#e0ba81"),
  genMat = mat("generator", "#db8743"),
  lampMat = mat("lamp", "#f2d976"),
  ghostMat = mat("preview", "#75f9e3");
ghostMat.alpha = 0.48;
const avatarMat = mat("avatar", "#326b99"),
  beamMat = mat("beam", "#8b9ca8"),
  panelMat = mat("panel", "#4f9bba"),
  wheelMat = mat("wheel", "#252d36"),
  seatMat = mat("seat", "#6c4a3e"),
  engineMat = mat("engine", "#dc6552");
const chunks = new Map<string, { mesh: B.Mesh; trees: B.Mesh[] }>(),
  CHUNK = 32,
  RES = 16;
function makeChunk(cx: number, cz: number) {
  let key = cx + "," + cz;
  if (chunks.has(key)) return;
  let positions = [],
    indices = [],
    normals: number[] = [];
  for (let z = 0; z <= RES; z++)
    for (let x = 0; x <= RES; x++) {
      let wx = cx * CHUNK + (x * CHUNK) / RES,
        wz = cz * CHUNK + (z * CHUNK) / RES;
      positions.push(wx, height(wx, wz), wz);
    }
  for (let z = 0; z < RES; z++)
    for (let x = 0; x < RES; x++) {
      let i = z * (RES + 1) + x;
      indices.push(i, i + 1, i + RES + 1, i + 1, i + RES + 2, i + RES + 1);
    }
  B.VertexData.ComputeNormals(positions, indices, normals);
  let mesh = new B.Mesh("terrain", scene),
    data = new B.VertexData();
  data.positions = positions;
  data.indices = indices;
  data.normals = normals;
  data.applyToMesh(mesh);
  mesh.material = grass;
  mesh.isPickable = true;
  let trees: B.Mesh[] = [];
  for (let t = 0; t < 9; t++) {
    let rx = noise(cx * 41 + t, cz * 31 + t * 3),
      rz = noise(cx * 17 + t * 5, cz * 53 + t);
    let x = cx * CHUNK + rx * CHUNK,
      z = cz * CHUNK + rz * CHUNK;
    if (Math.abs(x) < 8 && Math.abs(z) < 8) continue;
    let y = height(x, z);
    let a = B.MeshBuilder.CreateCylinder(
      "tree-trunk",
      { height: 2.5, diameter: 0.55, tessellation: 6 },
      scene,
    );
    a.position.set(x, y + 1.25, z);
    a.material = trunk;
    a.isPickable = false;
    let b = B.MeshBuilder.CreateCylinder(
      "tree-crown",
      { height: 4, diameterTop: 0, diameterBottom: 3.3, tessellation: 6 },
      scene,
    );
    b.position.set(x, y + 4, z);
    b.material = leaves;
    b.isPickable = false;
    trees.push(a, b);
  }
  const batches: B.Mesh[] = [];
  for (const material of [trunk, leaves]) {
    const group = trees.filter((t) => t.material === material);
    if (group.length) {
      const batch = B.Mesh.MergeMeshes(group, true)!;
      batch.isPickable = false;
      batches.push(batch);
    }
  }
  chunks.set(key, { mesh, trees: batches });
}
function updateChunks() {
  let cx = Math.floor(player.x / CHUNK),
    cz = Math.floor(player.z / CHUNK);
  for (let z = -2; z <= 2; z++)
    for (let x = -2; x <= 2; x++) makeChunk(cx + x, cz + z);
  for (let [k, v] of chunks) {
    let [x, z] = k.split(",").map(Number);
    if (Math.abs(x - cx) > 3 || Math.abs(z - cz) > 3) {
      v.mesh.dispose();
      v.trees.forEach((t) => t.dispose());
      chunks.delete(k);
    }
  }
}
const player = {
  x: 0,
  z: 0,
  y: height(0, 0) + 1.2,
  vy: 0,
  yaw: 0,
  pitch: 0.16,
};
const avatar = B.MeshBuilder.CreateCapsule(
  "player",
  { height: 2, radius: 0.4 },
  scene,
);
avatar.material = avatarMat;
avatar.isPickable = false;
const camera = new B.FreeCamera("camera", new B.Vector3(0, 5, -8), scene);
camera.minZ = 0.08;
camera.fov = 1.1;
scene.activeCamera = camera;
let third = true,
  selected: Kind = "block",
  rotation = 0,
  removing = false,
  parts: Part[] = [],
  nextId = 1,
  gridSize = 0.5,
  car: { root: B.TransformNode; wheels: B.Mesh[]; clearance: number } | null =
    null,
  driving = false,
  carSpeed = 0;
const status = el("status");
const materials = {
  block: blockMat,
  frame: beamMat,
  beam: beamMat,
  panel: panelMat,
  seat: seatMat,
  wheel: wheelMat,
  engine: engineMat,
  generator: genMat,
  lamp: lampMat,
};
function shape(p: Part) {
  const [width, height, depth] = sizes[p.type];
  const m =
    p.type === "wheel" || p.type === "lamp"
      ? B.MeshBuilder.CreateCylinder(
          p.type,
          {
            diameter: depth,
            height: p.type === "wheel" ? width : height,
            tessellation: 16,
          },
          scene,
        )
      : B.MeshBuilder.CreateBox(p.type, { width, height, depth }, scene);
  m.material = materials[p.type];
  m.position.set(p.x, p.y, p.z);
  m.rotation.set(0, p.rot, p.type === "wheel" ? Math.PI / 2 : 0);
  return m;
}
const views = new Map<Part, { mesh: B.Mesh; light?: B.PointLight }>();
function updatePower() {
  const gens = parts.filter((p) => p.type === "generator");
  let powered = 0;
  for (const [p, v] of views)
    if (!parts.includes(p)) {
      v.mesh.dispose();
      v.light?.dispose();
      views.delete(p);
    }
  for (const p of parts) {
    if (!views.has(p)) {
      const mesh = shape(p);
      mesh.metadata = { partId: p.id };
      views.set(p, {
        mesh,
        light:
          p.type === "lamp"
            ? new B.PointLight(
                "lamp",
                mesh.position.add(new B.Vector3(0, 0.8, 0)),
                scene,
              )
            : undefined,
      });
    }
    const { mesh, light } = views.get(p)!;
    if (light) {
      const on = gens.some(
        (g) => Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z) < 12,
      );
      light.range = 7;
      light.intensity = on ? 1.5 : 0;
      mesh.material = on ? lampMat : blockMat;
      if (on) powered++;
    }
  }
  status.textContent = `Деталей: ${parts.length} · Генераторов: ${gens.length} · Ламп с питанием: ${powered}`;
}
const past: Part[][] = [],
  future: Part[][] = [];
function commit(next: Part[]) {
  past.push(parts);
  if (past.length > 100) past.shift();
  future.length = 0;
  parts = next;
  updatePower();
}
function undo() {
  if (past.length) {
    future.push(parts);
    parts = past.pop()!;
    updatePower();
  }
}
el("undo").onclick = undo;
function redo() {
  if (future.length) {
    past.push(parts);
    parts = future.pop()!;
    updatePower();
  }
}
el("redo").onclick = redo;
const storageKey = "wf-world-03";
function save() {
  try {
    localStorage.setItem(storageKey, encode(parts));
    status.textContent = "Мир сохранён в этом браузере";
  } catch {
    status.textContent = "Сохранение недоступно";
  }
}
function load() {
  try {
    parts = decode(
      localStorage.getItem(storageKey) ??
        localStorage.getItem("wf-world-01") ??
        "[]",
    );
    for (const p of parts) nextId = Math.max(nextId, p.id + 1);
    updatePower();
  } catch {
    status.textContent = "Ошибка чтения сохранения";
  }
}
let mode = 0,
  offset = { x: 0, y: 0, z: 0 };
el("mode").onclick = () => {
  mode = (mode + 1) % 3;
  el("mode").textContent = "Режим: " + ["сетка", "свободно", "порты"][mode];
  el("offset").hidden = mode !== 1;
  offset = { x: 0, y: 0, z: 0 };
};
for (const a of axes)
  for (const d of [-1, 1]) {
    const b = document.createElement("button");
    b.textContent = a.toUpperCase() + (d > 0 ? "+" : "−") + "5 см";
    b.onclick = () => (offset[a] += d * 0.05);
    el("offset").append(b);
  }
let ghost: B.Mesh | undefined, target: Part | undefined, base: Part | undefined;
function aim() {
  const ray = camera.getForwardRay(12);
  const hit = scene.pickWithRay(
    ray,
    (m) => !!m.metadata?.partId || m.name === "terrain",
  );
  base = parts.find((p) => p.id === hit?.pickedMesh?.metadata.partId);
  target = undefined;
  const info = el("coords");
  ghost?.setEnabled(false);
  if (driving || removing) {
    info.textContent = driving
      ? "За рулём"
      : base
        ? "Удалить #" + base.id
        : "Наведите на деталь";
    return;
  }
  const point = hit?.pickedPoint ?? ray.origin.add(ray.direction.scale(9));
  const step = mode === 0 ? gridSize : 0;
  const x = snap(point.x, step),
    z = snap(point.z, step);
  let p: Part = { id: nextId, type: selected, x, y: 0, z, rot: rotation };
  if (mode === 2) {
    const frame =
      base?.type === "frame"
        ? base
        : base
          ? parts.find((b) => b.id === base?.parent)
          : parts
              .filter(
                (b) =>
                  b.type === "frame" &&
                  Math.abs(b.x - point.x) <= extent(b).x / 2 &&
                  Math.abs(b.z - point.z) <= extent(b).z / 2 &&
                  Math.abs(b.y - point.y) < 2,
              )
              .sort(
                (a, b) => Math.abs(a.y - point.y) - Math.abs(b.y - point.y),
              )[0];
    const mount = frame && nearest(frame, selected, point, parts, nextId);
    if (!mount) {
      info.textContent =
        "Наведите на раму · нужны свободные порты для колёс, сиденья или двигателя";
      return;
    }
    p = mount;
  } else {
    if (base) p = face(p, base, hit?.getNormal(true) ?? B.Axis.Y, point, step);
    else p.y = height(x, z) + (p.type === "frame" ? 0.825 : extent(p).y / 2);
    if (mode === 1) for (const a of axes) p[a] += offset[a];
  }
  if (ghost?.name !== selected) {
    ghost?.dispose();
    ghost = shape(p);
    ghost.material = ghostMat;
    ghost.isPickable = false;
  }
  ghost.position.set(p.x, p.y, p.z);
  ghost.rotation.y = p.rot;
  ghost.setEnabled(true);
  if (valid(p, parts, player)) target = p;
  ghostMat.diffuseColor = B.Color3.FromHexString(
    target ? "#75f9e3" : "#ff4242",
  );
  info.textContent =
    (target ? "" : "Занято или далеко · ") +
    axes.map((a) => a.toUpperCase() + " " + p[a].toFixed(2)).join("  ") +
    (p.port === undefined ? "" : " · порт " + (p.port + 1));
}
function action() {
  if (driving) return;
  aim();
  if (removing && base) commit(remove(parts, base.id));
  else if (target) {
    nextId++;
    commit([...parts, target]);
  }
}
el("assemble").onclick = () => {
  const frame =
    parts.find(
      (p) => p.type === "frame" && (p.id === base?.parent || p === base),
    ) ??
    parts.find(
      (p) =>
        p.type === "frame" &&
        Math.hypot(p.x - player.x, p.z - player.z) < 11 &&
        assembly(p, parts),
    );
  const kit = frame && assembly(frame, parts);
  if (!kit || !frame) {
    status.textContent =
      "Установите на порты рамы 4 колеса, сиденье и двигатель";
    return;
  }
  spawnCar([{ ...frame, x: 0, y: 0, z: 0, rot: 0 }, ...kit], frame.rot);
};
const keys = new Set<string>();
window.addEventListener("blur", () => keys.clear());
window.addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.ctrlKey && e.code === "KeyZ") undo();
  if (e.ctrlKey && e.code === "KeyY") redo();
  if (e.code === "KeyV") toggleCamera();
  if (e.code === "KeyQ") rotation -= Math.PI / 2;
  if (e.code === "KeyE") rotation += Math.PI / 2;
  if (e.code === "KeyR") el("remove").click();
  if (
    e.code === "Space" &&
    !driving &&
    player.y <= height(player.x, player.z) + 1.21
  )
    player.vy = 6;
  if (e.code === "KeyF") action();
  if (e.code === "KeyG") toggleDrive();
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
function toggleCamera() {
  third = !third;
  el("camera").textContent = "Камера: " + (third ? "3-е" : "1-е");
  updatePower();
}
document.querySelectorAll<HTMLButtonElement>("[data-part]").forEach(
  (b) =>
    (b.onclick = () => {
      selected = b.dataset.part as Kind;
      removing = false;
      document
        .querySelectorAll<HTMLButtonElement>("[data-part]")
        .forEach((x) => x.classList.toggle("active", x === b));
      el("remove").classList.remove("active");
    }),
);
el("rotate").onclick = () => (rotation += Math.PI / 2);
el("grid").onclick = (e) => {
  gridSize = gridSize === 0.5 ? 1 : gridSize === 1 ? 0.25 : 0.5;
  (e.currentTarget as HTMLElement).textContent = "Сетка: " + gridSize + " м";
};
el("remove").onclick = (e) => {
  removing = !removing;
  (e.currentTarget as HTMLElement).classList.toggle("active", removing);
};
el("camera").onclick = toggleCamera;
el("save").onclick = save;
el("reset").onclick = () => {
  if (confirm("Удалить все постройки в этом мире?")) {
    commit([]);
    save();
  }
};
el("place").onclick = action;
el("spawncar").onclick = () => spawnCar();
el("drive").onclick = toggleDrive;
el("driveTouch").onclick = toggleDrive;
el("jump").onclick = () => {
  if (player.y <= height(player.x, player.z) + 1.21) player.vy = 6;
};
document.querySelectorAll<HTMLButtonElement>("[data-move]").forEach((b) => {
  let k = { forward: "KeyW", back: "KeyS", left: "KeyA", right: "KeyD" }[
    b.dataset.move!
  ]!;
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    keys.add(k);
  });
  for (let ev of ["pointerup", "pointercancel", "lostpointercapture"])
    b.addEventListener(ev, () => keys.delete(k));
});
let dragging = false,
  lastX = 0,
  lastY = 0,
  moved = false;
canvas.addEventListener("pointerdown", (e) => {
  dragging = true;
  moved = false;
  lastX = e.clientX;
  lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  let dx = e.clientX - lastX,
    dy = e.clientY - lastY;
  if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
  player.yaw += dx * 0.004;
  player.pitch = B.Scalar.Clamp(player.pitch + dy * 0.003, -0.8, 1.1);
  lastX = e.clientX;
  lastY = e.clientY;
});
canvas.addEventListener("pointerup", () => {
  if (!moved) action();
  dragging = false;
});
canvas.addEventListener("pointercancel", () => (dragging = false));

function spawnCar(custom?: Part[], yaw = player.yaw) {
  if (car) {
    car.root.dispose(false, false);
    car = null;
    driving = false;
  }
  const root = new B.TransformNode("vehicle-root", scene),
    wheels: B.Mesh[] = [];
  const px =
      player.x + (custom ? Math.cos(player.yaw) : Math.sin(player.yaw)) * 5,
    pz = player.z + (custom ? -Math.sin(player.yaw) : Math.cos(player.yaw)) * 5;
  root.position.set(px, height(px, pz) + 1.15, pz);
  root.rotation.y = yaw;
  const mk = (
    name: string,
    kind: string,
    opts: {
      width?: number;
      height: number;
      depth?: number;
      diameter?: number;
      tessellation?: number;
    },
    mat: B.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    let mesh =
      kind === "cylinder"
        ? B.MeshBuilder.CreateCylinder(name, opts, scene)
        : B.MeshBuilder.CreateBox(name, opts, scene);
    mesh.parent = root;
    mesh.position.set(x, y, z);
    mesh.material = mat;
    mesh.isPickable = false;
    return mesh;
  };
  if (custom) {
    for (const part of custom) {
      const mesh = shape(part);
      mesh.parent = root;
      mesh.isPickable = false;
      if (part.type === "wheel") wheels.push(mesh);
    }
  } else {
    mk(
      "chassis",
      "box",
      { width: 2.2, height: 0.3, depth: 3.8 },
      beamMat,
      0,
      -0.2,
      0,
    );
    mk(
      "body",
      "box",
      { width: 1.95, height: 0.55, depth: 2.3 },
      panelMat,
      0,
      0.2,
      -0.25,
    );
    mk(
      "hood",
      "box",
      { width: 1.85, height: 0.35, depth: 1.05 },
      panelMat,
      0,
      -0.02,
      1.25,
    );
    mk(
      "seat",
      "box",
      { width: 0.85, height: 0.7, depth: 0.8 },
      seatMat,
      -0.35,
      0.75,
      -0.55,
    );
    mk(
      "engine",
      "box",
      { width: 0.95, height: 0.5, depth: 0.8 },
      engineMat,
      0,
      0.3,
      1.25,
    );
    for (let x of [-1.12, 1.12])
      for (let z of [-1.25, 1.25]) {
        let w = mk(
          "wheel",
          "cylinder",
          { diameter: 1.02, height: 0.3, tessellation: 16 },
          wheelMat,
          x,
          -0.48,
          z,
        );
        w.rotation.z = Math.PI / 2;
        wheels.push(w);
      }
  }
  car = { root, wheels, clearance: custom ? 0.825 : 1.15 };
  carSpeed = 0;
  status.textContent =
    "Машина создана: подойдите и нажмите G или «Сесть / выйти»";
}
function toggleDrive() {
  if (!car) {
    status.textContent = "Сначала создайте машину";
    return;
  }
  if (driving) {
    driving = false;
    player.x = car.root.position.x + 2.3;
    player.z = car.root.position.z;
    player.y = height(player.x, player.z) + 1.2;
    carSpeed = 0;
    return;
  }
  if (
    Math.hypot(player.x - car.root.position.x, player.z - car.root.position.z) >
    6
  ) {
    status.textContent = "Подойдите ближе к машине";
    return;
  }
  driving = true;
  third = true;
  player.yaw = car.root.rotation.y;
  el("camera").textContent = "Камера: 3-е";
}
function updateCar(dt: number) {
  if (!car) return;
  if (driving) {
    let throttle = (keys.has("KeyW") ? 1 : 0) - (keys.has("KeyS") ? 1 : 0),
      steer = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
    carSpeed += throttle * 9 * dt;
    carSpeed *= Math.exp(-1.25 * dt);
    carSpeed = B.Scalar.Clamp(carSpeed, -8, 17);
    car.root.rotation.y += steer * carSpeed * 0.038 * dt;
    let nx =
        car.root.position.x + Math.sin(car.root.rotation.y) * carSpeed * dt,
      nz = car.root.position.z + Math.cos(car.root.rotation.y) * carSpeed * dt;
    car.root.position.x = nx;
    car.root.position.z = nz;
    car.root.position.y = height(nx, nz) + car.clearance;
    player.x = nx;
    player.z = nz;
    player.y = car.root.position.y + 0.9;
    player.yaw = car.root.rotation.y;
    for (let w of car.wheels) w.rotation.x += carSpeed * dt * 1.9;
  }
}

load();
updateChunks();
let accumulator = 0,
  last = performance.now();
engine.runRenderLoop(() => {
  let now = performance.now(),
    dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  accumulator += dt;
  while (accumulator >= 1 / 60) {
    const dt = 1 / 60;
    accumulator -= dt;
    updateCar(dt);
    let f = (keys.has("KeyW") ? 1 : 0) - (keys.has("KeyS") ? 1 : 0),
      s = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
    let l = Math.hypot(f, s) || 1;
    f /= l;
    s /= l;
    let speed = keys.has("ShiftLeft") ? 9 : 5;
    if (!driving) {
      player.x +=
        (Math.sin(player.yaw) * f + Math.cos(player.yaw) * s) * speed * dt;
      player.z +=
        (Math.cos(player.yaw) * f - Math.sin(player.yaw) * s) * speed * dt;
      player.vy -= 15 * dt;
      player.y += player.vy * dt;
      let ground = height(player.x, player.z) + 1.2;
      if (player.y < ground) {
        player.y = ground;
        player.vy = 0;
      }
    }
  }
  avatar.position.set(player.x, player.y - 0.2, player.z);
  avatar.rotation.y = player.yaw;
  avatar.setEnabled(third && !driving);
  let forward = new B.Vector3(
    Math.sin(player.yaw) * Math.cos(player.pitch),
    -Math.sin(player.pitch),
    Math.cos(player.yaw) * Math.cos(player.pitch),
  );
  let eye = new B.Vector3(
    player.x,
    player.y + (driving ? 0.9 : 0.65),
    player.z,
  );
  camera.position.copyFrom(
    third ? eye.subtract(forward.scale(5)).add(new B.Vector3(0, 1.4, 0)) : eye,
  );
  camera.setTarget(eye.add(forward.scale(10)));
  updateChunks();
  aim();
  scene.render();
});
window.addEventListener("resize", () => engine.resize());
