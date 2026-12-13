import { footfall, strideLength, pileHeight } from "./gait";
import {
  Group,
  Vector3,
  BufferAttribute,
  CatmullRomCurve3,
  Quaternion,
} from "three/webgpu";
import { routeTo, canStand, clearLine } from "./room-navigation";

type XYZ = [number, number, number];
type Spot = { at: XYZ; approach: XYZ; via?: XYZ[]; yaw: number };
const tree: Spot = {
  at: [-2.37, 1.639, 3.29],
  approach: [-1.57, 0, 3.14],
  via: [
    [-2.15, 0.58, 3.45],
    [-2.25, 1, 3.13],
  ],
  yaw: 1.22,
};
const sofa: Spot = {
  at: [1.96, 0.536, 0.76],
  approach: [1.43, 0, 0.72],
  yaw: -1.42,
};
const bed: Spot = {
  at: [8.91, 0.61, -0.31],
  approach: [8.93, 0, 0.78],
  yaw: -0.63,
};
const shelf: Spot = {
  at: [-2.31, 1.55, 2.27],
  approach: [-1.6, 0, 2.27],
  via: [[-2.18, 0.87, 2.27]],
  yaw: 1.65,
};
const floor = (x: number, z: number, yaw = 0): Spot => ({
  at: [x, 0, z],
  approach: [x, 0, z],
  yaw,
});
const spots: Record<string, Spot> = {
  tree,
  sofa,
  bed,
  shelf,
  rug: floor(-0.63, 1.7),
  post: floor(-1.77, 3.26, -1.57),
  kitchen: floor(4.28, -1.03),
  hall: floor(4.1, 3.33),
  toy: floor(-1.49, 2.55),
};
type Act =
  | "loaf"
  | "side"
  | "cover"
  | "drape"
  | "sphinx"
  | "groom"
  | "scratch"
  | "greet"
  | "knock"
  | "explore"
  | "zoom"
  | "snack";
type Offer = [Act, string, number[]];
const offers: Offer[] = [
  ["loaf", "tree", [1, 0, 0.04, 0, 0]],
  ["side", "bed", [0.95, 0, 0.1, 0, 0]],
  ["cover", "sofa", [0.98, 0, 0, 0.1, 0]],
  ["drape", "tree", [0.92, 0, 0.08, 0, 0]],
  ["sphinx", "sofa", [0.84, 0, 0.1, 0.15, 0]],
  ["groom", "rug", [0.24, 0, 0.26, 0, 0.1]],
  ["snack", "kitchen", [0, 1, 0, 0, 0]],
  ["scratch", "post", [0, 0, 0.2, 0, 0.63]],
  ["explore", "hall", [0, 0, 0.85, 0.06, 0]],
  ["greet", "rug", [0, 0, 0.08, 0.95, 0]],
  ["knock", "tree", [0, 0, 0.26, 0, 0.8]],
  ["zoom", "toy", [0, 0, 0.25, 0, 0.85]],
  ["sphinx", "shelf", [0.79, 0, 0.24, 0, 0]],
];
const resting = (a: Act) =>
  ["loaf", "side", "cover", "drape", "sphinx"].includes(a);
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
// Rest debt feeds back into the response curves. Transits count as activity.
export function choose(
  needs: number[],
  debt: number,
  twilight: number,
  near: boolean,
  mouse: boolean,
  random = Math.random,
) {
  const ranked = offers
    .map(([act, place, w]) => {
      const reward = w.reduce((v, n, i) => v + n * needs[i] ** 2, 0);
      const bonus = resting(act)
        ? Math.exp(debt * 0.022)
        : 0.72 + twilight * 1.65;
      const rare =
        act === "zoom"
          ? random() < 0.033 * twilight
            ? 2
            : 0
          : (act === "greet" && !near) || (act === "knock" && !mouse)
            ? 0
            : 1;
      return { act, place, w, score: (0.015 + reward) * bonus * rare };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
  let pick = random() * ranked.reduce((a, b) => a + b.score, 0);
  return ranked.find((o) => (pick -= o.score) <= 0) ?? ranked[0];
}
type Step = { a: Vector3; b: Vector3; duration: number; jump: boolean };
export function resident(root: Group, lounge: Group, host: HTMLElement) {
  const model = root.children[0];
  if (!model) throw Error("Mia asset unavailable");
  function joint(
    name: string,
    x: number,
    y: number,
    z: number,
    parent = model,
  ) {
    const ob = model.getObjectByName(name);
    if (!ob) throw Error("Missing part " + name);
    const j = new Group();
    model.add(j);
    j.position.set(x, y, z);
    j.attach(ob);
    if (parent !== model) parent.attach(j);
    return j;
  }
  const head = joint("Head", 0.039, 0.098, 0.122),
    body = joint("Torso", 0, 0, 0);
  const ruff = joint("Ruff", 0.026, 0.101, 0.086);
  const treated = new Set<string>();
  model.traverse((o: any) => {
    if (!o.isMesh) return;
    if (/blue_|chin/.test(o.material.name) && !treated.has(o.material.uuid)) {
      treated.add(o.material.uuid);
      if (o.material.sheenColor) {
        o.material.sheen = 0.115;
        o.material.sheenColor.set(0x758090);
      }
      o.material.color.multiplyScalar(0.79);
      o.material.emissive.set(0x30323c);
      o.material.emissiveIntensity = 0.16;
    }
  });
  const legs: any[] = [],
    ears: any[] = [],
    eyes: any[] = [];
  for (const s of [-1, 1]) {
    const id = s < 0 ? "L" : "R";
    ears.push(joint("Ear" + id, 0.0392 * s + 0.039, 0.1317, 0.122, head));
    eyes.push(joint("Eye" + id, 0.0211 * s + 0.039, 0.10192, 0.1667, head));
    for (const rear of [false, true]) {
      const k = (rear ? "Hind" : "Fore") + id,
        z = rear ? -0.111 : 0.078,
        x = 0.052 * s;
      const lower = joint(k + "Lower", x, 0.048, z + 0.021);
      const metatarsal = rear ? lower.clone() : null;
      if (metatarsal) model.add(metatarsal);
      legs.push({
        rear,
        s,
        x,
        z,
        upper: joint(k + "Upper", x, 0.076, z),
        lower,
        metatarsal,
        paw: joint(k + "Paw", x, 0.021, z + 0.039),
      });
    }
  }
  const mouse = lounge?.getObjectByName("Mouse");
  const mouseBase = mouse?.position.clone();
  // Bind the existing curved tail vertices to seven stations in model space.
  const bindTail = [
    [-0.014, 0.076, -0.175],
    [-0.095, 0.049, -0.199],
    [-0.146, 0.038, -0.136],
    [-0.149, 0.035, -0.039],
    [-0.132, 0.031, 0.068],
    [-0.09, 0.032, 0.137],
    [-0.038, 0.031, 0.159],
  ].map((p) => new Vector3(...p));
  const chain = bindTail.map((p) => p.clone()),
    speed = bindTail.map(() => new Vector3());
  const tail = model.getObjectByName("Tail"),
    tip = joint("Tip", ...([-0.038, 0.031, 0.159] as XYZ));
  tail.updateWorldMatrix(true, false);
  const geo = tail.geometry,
    attr = geo.attributes.position;
  const original = Array.from({ length: attr.count }, (_, i) =>
    new Vector3().fromBufferAttribute(attr, i).applyMatrix4(tail.matrixWorld),
  );
  // Parallel transport each exported ring from the curled spine into the raised tail.
  const restCurve = new CatmullRomCurve3(bindTail),
    curve = new CatmullRomCurve3(chain);
  const axis = Array.from({ length: 121 }, (_, i) =>
    restCurve.getPoint(i / 120),
  );
  const directions = axis.map((_, i) => restCurve.getTangent(i / 120));
  const rings = original.map((p) => {
    let closest = 0;
    for (let i = 1; i < axis.length; i++)
      if (p.distanceToSquared(axis[i]) < p.distanceToSquared(axis[closest]))
        closest = i;
    return closest;
  });
  const basis = axis.map(() => new Quaternion()),
    centres = axis.map(() => new Vector3());
  const q = new Vector3(),
    tangent = new Vector3();
  const coords = new BufferAttribute(new Float32Array(attr.count * 3), 3);
  geo.setAttribute("position", coords);
  tail.position.setScalar(0);
  tail.scale.setScalar(1);
  tail.quaternion.identity();
  tail.frustumCulled = false;
  let time = 0,
    age = 0,
    walk = 0,
    place = "tree",
    act: Act = "loaf",
    restDebt = 0,
    until = 75,
    phase = 0,
    nextTick = 0,
    standing = 0,
    fall = -1,
    blink = -10,
    attention = 0;
  let needs = [0.6, 0.18, 0.4, 0.19, 0.22],
    steps: Step[] = [],
    destination = tree,
    previous = tree;
  root.position.set(...tree.at);
  root.rotation.y = tree.yaw;
  const vec = (p: XYZ) => new Vector3(...p);
  const plan = (next: Act, id: string, visitor: Vector3) => {
    let goal = spots[id];
    if (next === "greet") {
      const d = previous.approach;
      const v = vec(d).sub(visitor);
      v.y = 0;
      v.normalize().multiplyScalar(0.64).add(visitor);
      if (canStand(v))
        goal = floor(v.x, v.z, Math.atan2(visitor.x - v.x, visitor.z - v.z));
    }
    const a = vec(previous.approach),
      b = vec(goal.approach);
    const path = routeTo(a, b);
    if (!path.length && goal !== previous) return false;
    let pos = root.position.clone();
    steps = [];
    function leg(to: Vector3, jump = false) {
      const len = pos.distanceTo(to);
      if (len > 0.002)
        steps.push({
          a: pos,
          b: to,
          jump,
          duration: jump
            ? 0.3 + len * 0.28
            : len / (next === "zoom" ? 1.9 : 0.51),
        });
      pos = to;
    }
    if (previous !== goal) {
      for (const p of [...(previous.via ?? [])].reverse()) leg(vec(p), true);
      leg(a, true);
      for (const q of path) leg(new Vector3(q.x, 0, q.z));
      for (const p of goal.via ?? []) leg(vec(p), true);
      leg(vec(goal.at), true);
    }
    destination = goal;
    place = id;
    act = next;
    age = 0;
    phase = steps.length ? -1.45 : 0;
    until = resting(next)
      ? 110 + Math.random() * 225
      : next === "groom"
        ? 35
        : next === "zoom"
          ? 3
          : 12 + Math.random() * 18;
    return true;
  };
  if (import.meta.env.DEV)
    host.addEventListener("mia-cue", ((e: CustomEvent) => {
      if (e.detail === "blink") {
        blink = time + 0.95;
        attention = time + 4;
        act = "sphinx";
        age = 3;
        until = 40;
      } else if (!steps.length) plan("loaf", e.detail, new Vector3());
    }) as EventListener);
  let lastEye = 0,
    paused = 0;
  // A visitor may park on a path after the route was chosen. Try the two
  // sides of their footprint, then settle and make a fresh utility choice.
  function dodge(visitor: Vector3, step: Step) {
    if (step.jump) return;
    const here = root.position.clone();
    for (const side of [1, -1]) {
      const v = step.b.clone().sub(here).normalize();
      const pass = new Vector3(
        visitor.x + side * v.z * 0.61,
        0,
        visitor.z - side * v.x * 0.61,
      );
      const clear = (a: Vector3, b: Vector3) => {
        if (!clearLine(a, b)) return false;
        const segment = b.clone().sub(a);
        const t = clamp(
          ((visitor.x - a.x) * segment.x + (visitor.z - a.z) * segment.z) /
            Math.max(0.00001, segment.lengthSq()),
        );
        const p = a.clone().addScaledVector(segment, t);
        return Math.hypot(visitor.x - p.x, visitor.z - p.z) > 0.395;
      };
      if (clear(here, pass) && clear(pass, step.b)) {
        steps.splice(
          0,
          1,
          {
            a: here,
            b: pass,
            duration: here.distanceTo(pass) / 0.51,
            jump: false,
          },
          {
            a: pass,
            b: step.b,
            duration: pass.distanceTo(step.b) / 0.51,
            jump: false,
          },
        );
        phase = 0;
        return;
      }
    }
    // Back away from a parked visitor. Staying on the walkable floor keeps
    // the next approach reachable even when a narrow doorway is occupied.
    previous = destination = floor(here.x, here.z, root.rotation.y);
    place = "rug";
    act = "sphinx";
    steps = [];
    age = 0;
    phase = 0;
    until = 12;
  }
  function update(
    dt: number,
    camera: Vector3,
    twilight: number,
    thermal: boolean,
  ) {
    time += dt;
    const travel = steps.length > 0,
      rest = !travel && resting(act);
    const near = camera.distanceTo(root.position) < 2.55;
    restDebt = Math.max(
      -110,
      Math.min(155, restDebt + dt * (rest ? -0.3 : 0.7)),
    );
    if (time >= nextTick) {
      const tick = thermal ? 2 : 0.5;
      nextTick = time + tick;
      needs = needs.map((n, i) =>
        clamp(
          n +
            tick / [225, 1300, 330, 700, 530][i] -
            (i === 0 && rest ? tick / 135 : 0),
        ),
      );
      if (!travel && age >= until) {
        const win = choose(needs, restDebt, twilight, near, fall < 0);
        if (plan(win.act, win.place, camera))
          needs = needs.map((n, i) => clamp(n - win.w[i]));
        else until += 2;
      }
      if (
        near &&
        !travel &&
        age > 4 &&
        time - lastEye > 12 &&
        Math.random() < 0.08
      ) {
        lastEye = time;
        attention = time + 3;
        blink = time + 1.15;
      }
    }
    const step = steps[0],
      motion = step && phase >= 0,
      hop = motion && step.jump;
    if (step) {
      const next = phase + dt,
        t = clamp(next / step.duration),
        p = step.a.clone().lerp(step.b, step.jump ? smooth(t) : t);
      if (step.jump) p.y += 4 * t * (1 - t) * 0.195;
      if (p.y > 0.52 || Math.hypot(camera.x - p.x, camera.z - p.z) > 0.395) {
        paused = 0;
        phase = next;
        if (!step.jump)
          walk +=
            Math.hypot(p.x - root.position.x, p.z - root.position.z) /
            strideLength(act === "zoom");
        root.position.copy(p);
        if (t >= 1) {
          steps.shift();
          phase = 0;
          if (!steps.length) previous = destination;
        }
      } else if ((paused += dt) > 0.55) {
        paused = 0;
        dodge(camera, step);
      }
    } else age += dt;
    const yaw = step
      ? Math.atan2(step.b.x - step.a.x, step.b.z - step.a.z)
      : destination.yaw;
    root.rotation.y +=
      Math.atan2(
        Math.sin(yaw - root.rotation.y),
        Math.cos(yaw - root.rotation.y),
      ) *
      (1 - Math.exp(-dt * 5));
    const target = travel
      ? smooth((phase + 1.45) * 1.35)
      : rest
        ? time < 3
          ? 0
          : 1 - smooth((age - 0.65) / 1.5)
        : 1;
    standing += (target - standing) * (1 - Math.exp(-dt * 6));
    const up = standing,
      settle = 1 - up,
      breath = Math.sin(time * 1.86) + 0.14 * Math.sin(time * 3.72);
    const sway = motion && !hop ? Math.sin(2 * Math.PI * walk) : 0;
    const side = act === "side" ? settle : 0,
      drape = act === "drape" ? settle : 0;
    const lift = 0.133 * up + 0.004 * Math.abs(sway);
    body.position.set(0.004 * sway, lift + 0.002 * sway - 0.009 * settle, 0);
    body.scale.set(
      1 + 0.016 * breath - 0.075 * up,
      0.882 + 0.04 * up + 0.026 * breath,
      0.91 + 0.21 * up + 0.14 * side,
    );
    body.rotation.z = 0.036 * sway + 0.37 * side;
    const look = time < attention || act === "greet",
      awake =
        travel || !rest || act === "sphinx" || look || (age < 1.4 && time > 3);
    const bow =
      act === "groom" && !travel
        ? 0.5 + 0.39 * Math.sin(time * 5)
        : act === "snack" && !travel
          ? 0.6
          : 0;
    head.position.set(
      0.027 * settle + 0.004 * sway,
      0.119 +
        (awake ? 0.042 : 0) * settle +
        lift * 1.29 +
        0.004 * breath -
        0.068 * drape -
        0.1 * bow,
      0.17 + 0.055 * up + 0.144 * drape + 0.08 * side,
    );
    ruff.position
      .copy(head.position)
      .lerp(new Vector3(0.018 * settle, 0.106 + lift, 0.073), 0.54);
    ruff.scale.set(0.84, 0.76 + 0.14 * up, 0.77 + 0.39 * up + 0.58 * drape);
    ruff.rotation.x = -0.36 - 0.04 * up;
    const toVisitor =
      Math.atan2(camera.x - root.position.x, camera.z - root.position.z) -
      root.rotation.y;
    head.rotation.y +=
      (Math.max(
        -0.72,
        Math.min(
          0.72,
          look
            ? Math.atan2(Math.sin(toVisitor), Math.cos(toVisitor))
            : -0.163 * settle + 0.05 * Math.sin(time * 0.65),
        ),
      ) -
        head.rotation.y) *
      dt *
      4;
    head.rotation.x +=
      ((awake ? 0.022 : 0.165) +
        bow +
        0.63 * drape -
        (look ? 0.14 : 0) -
        head.rotation.x) *
      dt *
      5;
    head.rotation.z = 0.076 * settle + 0.49 * side;
    const lid = smooth(Math.abs(time - blink - 0.62) / 0.56);
    for (let i = 0; i < 2; i++) {
      const pulse = (time + 1.37 * i + 3.6) % 7.4;
      ears[i].rotation.y =
        (i ? 1 : -1) *
        (0.05 * Math.sin(time * 1.4) +
          0.78 * Math.sin(14 * pulse) * Math.exp(-pulse * 4));
      ears[i].rotation.z =
        (i ? 1 : -1) * 0.36 * Math.sin(11 * pulse) * Math.exp(-pulse * 3);
      const eye = eyes[i];
      eye.scale.y +=
        ((awake ? lid * (look || travel ? 1 : 0.81) : 0) - eye.scale.y) *
        Math.min(1, dt * 9);
      eye.visible = eye.scale.y > 0.045;
    }
    const floorLift = pileHeight(root.position);
    body.position.y += floorLift;
    head.position.y += floorLift;
    ruff.position.y += floorLift;
    for (const { rear, s, x, z, upper, lower, metatarsal, paw } of legs) {
      const cycle = footfall(walk, rear, s, act === "zoom");
      const reach = motion && !hop ? cycle.reach : 0;
      const raise = motion && !hop ? cycle.height : 0;
      const pawAction =
        !travel && !rear
          ? act === "cover" && s < 0
            ? 0.104 * settle
            : act === "scratch"
              ? 0.08 + 0.072 * Math.sin(12 * time + s * 1.57)
              : act === "knock" && s > 0
                ? 0.052 * Math.sin(Math.min(1, age / 2) * Math.PI)
                : age < 2.8 && time > 3
                  ? 0.013 * (1 + Math.sin(age * 11 + s * 1.57))
                  : 0
          : 0;
      const ankle = new Vector3(
        x * (0.72 + 0.027 * up) + 0.022 * side,
        0.017 + floorLift + raise + pawAction + (hop ? 0.05 : 0),
        z +
          (rear ? 0.055 : s > 0 ? 0.122 : 0.068) * settle +
          reach +
          (rear ? 0.012 : 0.034) * up +
          0.13 * drape * (rear ? 0 : 1) +
          0.045 * side,
      );
      if (!travel && act === "cover" && !rear && s < 0)
        ankle.set(0.035, 0.102, 0.194);
      const hip = new Vector3(
        x * 0.78 + 0.004 * sway,
        0.084 + lift + floorLift,
        z * (0.87 + 0.31 * up),
      );
      const heel = ankle.clone();
      heel.y += 0.009;
      heel.z -= 0.008;
      const hock = heel.clone();
      if (rear) {
        hock.y += 0.065 * up;
        hock.z -= up * (0.043 + 0.19 * reach);
      }
      const axis = hock.clone().sub(hip);
      // Stifle points towards the head, elbow points back. Fold the limb
      // under the chest as she settles. Keep the feet inside the shoulders.
      const bend = Math.sqrt(
        Math.max(0, (rear ? 0.086 : 0.112) ** 2 - axis.lengthSq() / 4),
      );
      const knee = hip
        .clone()
        .lerp(hock, 0.5)
        .addScaledVector(
          new Vector3(0, axis.z, -axis.y).normalize(),
          (rear ? 1 : -1) * bend * (0.26 + 0.74 * up),
        );
      function connect(
        j: Group,
        a: Vector3,
        b: Vector3,
        length: number,
        width = 1,
      ) {
        j.position.lerpVectors(a, b, 0.5);
        j.scale.set(width, (a.distanceTo(b) + 0.019) / length, width);
        j.quaternion.setFromUnitVectors(
          new Vector3(0, 1, 0),
          a.clone().sub(b).normalize(),
        );
      }
      connect(upper, hip, knee, 0.136);
      connect(lower, knee, hock, 0.098, rear ? 1.18 : 1);
      if (metatarsal) {
        metatarsal.visible = up > 0.09;
        if (metatarsal.visible) connect(metatarsal, hock, heel, 0.098, 0.86);
      }
      paw.position.copy(ankle);
      paw.rotation.x = hop ? 0.68 : raise * 6;
    }
    if (!travel && act === "knock" && age > 1 && fall < 0) fall = time;
    if (mouse && fall >= 0) {
      const t = time - fall;
      mouse.position.copy(mouseBase);
      mouse.position.x += Math.min(0.46, t * 0.88);
      mouse.position.y -= Math.min(1.639, 4.9 * Math.max(0, t - 0.13) ** 2);
    }
    // Damped tail chain. Each station follows the previous one with a lag.
    const dt2 = Math.min(dt, 0.04);
    for (let i = 0; i < chain.length; i++) {
      const goal = bindTail[i]
        .clone()
        .lerp(
          new Vector3(
            0.032 * Math.sin(time * 2 - i * 0.43),
            0.23 + 0.063 * i - 0.07 * Math.max(0, i - 5),
            -0.18 - 0.022 * i + 0.066 * Math.max(0, i - 4),
          ),
          up,
        );
      if (i > 3 && place === "tree") {
        goal.z += settle * (i - 3) * 0.019;
        goal.x -= settle * (i - 3) * 0.009;
        goal.y += settle * 0.009;
      }
      goal.x += (0.008 * Math.sin(time * 1.28 - i * 0.35) * i) / 6;
      if (i) goal.lerp(chain[i - 1], 0.08 * up);
      speed[i]
        .addScaledVector(goal.sub(chain[i]), dt2 * 160)
        .multiplyScalar(Math.exp(-dt2 * 14));
      chain[i].addScaledVector(speed[i], dt2);
    }
    for (let i = 0; i < axis.length; i++) {
      curve.getPoint(i / 120, centres[i]);
      curve.getTangent(i / 120, tangent);
      basis[i].setFromUnitVectors(directions[i], tangent);
    }
    original.forEach((v, i) => {
      const j = rings[i];
      q.copy(v).sub(axis[j]).applyQuaternion(basis[j]).add(centres[j]);
      coords.setXYZ(i, q.x, q.y, q.z);
    });
    coords.needsUpdate = true;
    tip.position.copy(chain[6]);
    if (import.meta.env.DEV)
      host.dataset.cat = root.position.toArray().join(",");
    if (import.meta.env.DEV)
      host.dataset.mia =
        (step ? (hop ? "jump" : motion ? "walk" : "wake") : act) + "@" + place;
  }
  return {
    update,
    blocks: (p: Vector3) =>
      root.position.y < 0.46 &&
      Math.hypot(root.position.x - p.x, root.position.z - p.z) < 0.35,
    paws: legs.map((l) => l.paw as Group),
    airborne: () => !!steps[0]?.jump,
    snapshot: () => ({
      time,
      act,
      age,
      until,
      place,
      needs,
      restDebt,
      fall,
      walk,
      phase,
      standing,
      position: root.position.toArray(),
      yaw: root.rotation.y,
      steps: steps.map((s) => ({ ...s, a: s.a.toArray(), b: s.b.toArray() })),
      destination,
    }),
    restore: (s: any) => {
      const xyz = (p: any) =>
        Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
      if (
        !s ||
        !Object.hasOwn(spots, s.place) ||
        !xyz(s.position) ||
        !xyz(s.destination?.at) ||
        !xyz(s.destination?.approach) ||
        !Array.isArray(s.steps) ||
        !s.steps.every(
          (r: any) =>
            xyz(r?.a) &&
            xyz(r.b) &&
            Number.isFinite(r.duration) &&
            r.duration > 0,
        ) ||
        !Array.isArray(s.needs) ||
        s.needs.length !== 5 ||
        !s.needs.every(Number.isFinite) ||
        ![
          s.destination.yaw,
          s.time,
          s.age,
          s.until,
          s.restDebt,
          s.fall,
          s.walk,
          s.phase,
          s.standing,
          s.yaw,
        ].every(Number.isFinite)
      )
        return;
      ({
        time,
        act,
        age,
        until,
        place,
        needs,
        restDebt,
        fall,
        walk,
        phase,
        standing,
        destination,
      } = s);
      previous = destination;
      root.position.fromArray(s.position);
      root.rotation.y = s.yaw;
      steps = s.steps.map((r: any) => ({ ...r, a: vec(r.a), b: vec(r.b) }));
    },
  };
}
