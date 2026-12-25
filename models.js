// The cast and the scenery. Animals and people face along +x.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, SphereGeometry, TorusGeometry, mergeGeometries } from './vendor/three.js';
import { dice, joint, loft, mesh, tint, tower } from './kit.js';

const RUST = '#ff7a33', DEEP = '#d9551f', CREAM = '#ffeeda', SOCK = '#3a1c14', INK = '#140c0a';
const box = (w, h, d, c, x = 0, y = 0, z = 0) => tint(new BoxGeometry(w, h, d), c).translate(x, y, z).toNonIndexed();
const ball = (r, c, x, y, z, detail = 1) => tint(new IcosahedronGeometry(r, detail), c).translate(x, y, z);
const join = (...g) => mergeGeometries(g.map((x) => (x.index ? x.toNonIndexed() : x)));

export function makeFox() {
  const fox = new Group(), body = joint(0, 0.78, 0);
  body.add(mesh(join(
    loft([[-0.72, 0.04, 0, 0.1, 0.09, DEEP], [-0.6, 0.02, 0, 0.24, 0.2, RUST], [-0.3, -0.02, 0, 0.27, 0.22, RUST], [0.05, 0, 0, 0.24, 0.19, RUST], [0.38, 0.04, 0, 0.29, 0.21, RUST], [0.6, 0.14, 0, 0.24, 0.17, RUST], [0.74, 0.3, 0, 0.16, 0.13, RUST]], 9),
    loft([[0.18, -0.12, 0, 0.12, 0.11, CREAM], [0.42, -0.09, 0, 0.2, 0.15, CREAM], [0.62, 0.02, 0, 0.21, 0.14, CREAM], [0.76, 0.2, 0, 0.12, 0.1, CREAM]], 8),
  )));

  const head = joint(0.78, 0.42, 0);
  const ear = (side) => join(
    tint(new ConeGeometry(0.115, 0.32, 4), RUST).scale(0.6, 1, 1).rotateY(0.3 * side), tint(new ConeGeometry(0.06, 0.13, 4), SOCK).scale(0.7, 1, 1).translate(0, 0.11, 0),
    tint(new ConeGeometry(0.07, 0.2, 3), CREAM).scale(0.5, 1, 1).translate(0.035, -0.02, 0),
  );
  head.add(mesh(join(
    loft([[-0.16, 0, 0, 0.12, 0.13, RUST], [-0.02, 0.03, 0, 0.19, 0.22, RUST], [0.14, 0.01, 0, 0.16, 0.19, RUST], [0.26, -0.05, 0, 0.09, 0.09, RUST], [0.48, -0.09, 0, 0.045, 0.045, RUST]], 8),
    loft([[-0.02, -0.08, 0, 0.1, 0.235, CREAM], [0.14, -0.08, 0, 0.095, 0.2, CREAM], [0.27, -0.09, 0, 0.055, 0.092, CREAM], [0.46, -0.115, 0, 0.03, 0.045, CREAM]], 8),
    ball(0.045, INK, 0.5, -0.075, 0), ball(0.032, INK, 0.185, 0.055, 0.125), ball(0.032, INK, 0.185, 0.055, -0.125),
  )));
  const ears = [1, -1].map((side) => { const j = joint(-0.03, 0.27, 0.12 * side, mesh(ear(side))); j.rotation.x = 0.22 * side; return j; });
  head.add(...ears);

  // The tail is three joints, so it can sway like one
  const tail = joint(-0.68, 0.06, 0), mid = joint(-0.36, 0, 0), tip = joint(-0.36, 0, 0);
  tail.add(mesh(loft([[0.06, 0, 0, 0.07, 0.07, RUST], [-0.16, 0, 0, 0.13, 0.13, RUST], [-0.38, 0, 0, 0.18, 0.18, RUST]], 8)), mid);
  mid.add(mesh(loft([[0.02, 0, 0, 0.18, 0.18, RUST], [-0.2, 0, 0, 0.195, 0.195, RUST], [-0.38, 0, 0, 0.17, 0.17, RUST]], 8)), tip);
  tip.add(mesh(loft([[0.02, 0, 0, 0.172, 0.172, CREAM], [-0.14, 0, 0, 0.13, 0.13, CREAM], [-0.34, 0.03, 0, 0.012, 0.012, CREAM]], 8)));

  const leg = (x, z, back) => {
    const hip = joint(x, -0.08, z), knee = joint(back ? -0.05 : 0, -0.34, 0);
    hip.add(mesh(tower([[0.1, 0, 0, back ? 0.15 : 0.11, 0.08, RUST], [-0.12, 0, 0, back ? 0.11 : 0.08, 0.065, RUST], [-0.36, back ? -0.05 : 0, 0, 0.05, 0.05, SOCK]], 6)), knee);
    knee.add(mesh(join(tower([[0.02, 0, 0, 0.05, 0.05, SOCK], [-0.34, 0.02, 0, 0.042, 0.042, SOCK]], 6), box(0.13, 0.05, 0.09, SOCK, 0.05, -0.335, 0))));
    return { hip, knee };
  };
  const legs = [leg(0.42, 0.12), leg(0.42, -0.12), leg(-0.44, 0.13, true), leg(-0.44, -0.13, true)];
  body.add(head, tail, ...legs.map((l) => l.hip));
  fox.add(body);
  return { root: fox, body, head, ears, tail: [tail, mid, tip], legs };
}

export function makeHen(colour = '#f7f1e4') {
  const root = new Group(), head = joint(0.2, 0.42, 0);
  root.add(mesh(join(
    loft([[-0.36, 0.44, 0, 0.03, 0.02, colour], [-0.28, 0.34, 0, 0.13, 0.1, colour], [-0.08, 0.24, 0, 0.19, 0.17, colour], [0.12, 0.26, 0, 0.17, 0.15, colour], [0.24, 0.36, 0, 0.09, 0.08, colour]], 8),
    ball(0.1, '#e4d7c0', -0.06, 0.25, 0.13).scale(1, 1, 1), ball(0.1, '#e4d7c0', -0.06, 0.25, -0.13),
    box(0.025, 0.12, 0.025, '#e8912d', 0.02, 0.05, 0.06), box(0.025, 0.12, 0.025, '#e8912d', 0.02, 0.05, -0.06),
  )), head);
  head.add(mesh(join(
    ball(0.095, colour, 0.04, 0.05, 0), tint(new ConeGeometry(0.035, 0.1, 5), '#e8912d').rotateZ(-Math.PI / 2).translate(0.16, 0.04, 0),
    ball(0.035, '#d3362c', 0.0, 0.15, 0, 0), ball(0.04, '#d3362c', 0.055, 0.155, 0, 0), ball(0.03, '#d3362c', 0.11, -0.03, 0, 0), ball(0.016, INK, 0.09, 0.07, 0.075, 0), ball(0.016, INK, 0.09, 0.07, -0.075, 0),
  )));
  return { root, head };
}

export function makeFarmer() {
  const root = new Group(), BLUE = '#33508f', SHIRT = '#b9403a', SKIN = '#e8ae86', STRAW = '#e2b65a';
  const chest = joint(0, 0, 0), head = joint(0.04, 2.02, 0), arm = joint(0.05, 1.68, 0.36), arm2 = joint(0.02, 1.68, -0.36);
  root.add(mesh(join(
    tower([[0.05, 0.05, 0.17, 0.16, 0.12, '#33241d'], [0.3, 0, 0.17, 0.12, 0.12, '#33241d']], 7), tower([[0.05, 0.05, -0.17, 0.16, 0.12, '#33241d'], [0.3, 0, -0.17, 0.12, 0.12, '#33241d']], 7),
    tower([[0.28, 0, 0.17, 0.15, 0.15, BLUE], [0.85, 0, 0.15, 0.17, 0.16, BLUE]], 7), tower([[0.28, 0, -0.17, 0.15, 0.15, BLUE], [0.85, 0, -0.15, 0.17, 0.16, BLUE]], 7),
  )), chest);
  chest.add(mesh(join(
    tower([[0.78, 0, 0, 0.25, 0.31, BLUE], [1.08, 0.05, 0, 0.32, 0.36, BLUE], [1.3, 0.04, 0, 0.29, 0.35, SHIRT], [1.68, 0, 0, 0.22, 0.36, SHIRT], [1.84, 0, 0, 0.1, 0.14, SHIRT]], 9),
    box(0.05, 0.4, 0.34, BLUE, 0.3, 1.38, 0), box(0.5, 0.05, 0.06, BLUE, 0.05, 1.72, 0.16), box(0.5, 0.05, 0.06, BLUE, 0.05, 1.72, -0.16),
    ball(0.028, '#ffd873', 0.335, 1.52, 0.12, 0), ball(0.028, '#ffd873', 0.335, 1.52, -0.12, 0),
  )), head, arm, arm2);
  head.add(mesh(join(
    tower([[-0.2, 0, 0, 0.1, 0.1, SKIN], [-0.1, 0.02, 0, 0.18, 0.17, SKIN], [0.12, 0.01, 0, 0.2, 0.19, SKIN], [0.24, 0, 0, 0.16, 0.16, SKIN]], 8),
    tower([[-0.36, 0.11, 0, 0.05, 0.05, '#ece5da'], [-0.22, 0.1, 0, 0.13, 0.15, '#ece5da'], [-0.04, 0.08, 0, 0.135, 0.18, '#ece5da']], 7),
    ball(0.055, '#db8f6c', 0.23, 0.02, 0), ball(0.024, INK, 0.2, 0.09, 0.075, 0), ball(0.024, INK, 0.2, 0.09, -0.075, 0),
    tint(new CylinderGeometry(0.44, 0.48, 0.035, 14), STRAW).translate(0, 0.2, 0), tint(new CylinderGeometry(0.2, 0.25, 0.22, 10), STRAW).translate(0, 0.32, 0), tint(new CylinderGeometry(0.256, 0.262, 0.06, 10), '#7c2f2a').translate(0, 0.235, 0),
  )));
  arm2.add(mesh(join(tower([[0.04, 0, 0, 0.1, 0.1, SHIRT], [-0.42, 0.03, -0.05, 0.08, 0.08, SHIRT]], 6), ball(0.085, SKIN, 0.05, -0.5, -0.05))));
  // This arm points ahead, holding the torch
  const torch = joint(0.66, -0.22, -0.08);
  torch.add(mesh(join(tint(new CylinderGeometry(0.05, 0.05, 0.3, 8), '#2e2f38').rotateZ(-Math.PI / 2), tint(new CylinderGeometry(0.1, 0.055, 0.12, 10), '#4a4c58').rotateZ(-Math.PI / 2).translate(0.2, 0, 0))));
  arm.add(mesh(join(loft([[0, 0, 0, 0.1, 0.1, SHIRT], [0.3, -0.16, -0.03, 0.085, 0.085, SHIRT], [0.56, -0.2, -0.08, 0.07, 0.07, SHIRT]], 6), ball(0.085, SKIN, 0.62, -0.21, -0.08))), torch);
  return { root, chest, head, arm, torch };
}

export function makeCoop(glow, { wall: RED = '#b83a33', dark: DARK = '#7c2526', roof: ROOF = '#463752', trim: PALE = '#f8e8cd', snow = false } = {}) {
  const root = new Group(), parts = [];
  parts.push(box(2.6, 1.7, 2.2, RED, 0, 1.55, 0));
  for (let i = -5; i <= 5; i++) parts.push(box(0.035, 1.7, 0.03, DARK, i * 0.235, 1.55, 1.105)); // boards
  for (let i = -4; i <= 4; i++) parts.push(box(0.03, 1.7, 0.035, DARK, -1.305, 1.55, i * 0.235));
  const slope = (side) => tint(new BoxGeometry(3.1, 0.12, 1.75), ROOF).rotateX(0.62 * side).translate(0, 2.86, 0.66 * side).toNonIndexed();
  const gable = loft([[-1.3, 2.66, 0, 0.53, 1.26, RED], [1.3, 2.66, 0, 0.53, 1.26, RED]], 3);
  parts.push(slope(1), slope(-1), gable.toNonIndexed());
  if (snow) for (const side of [1, -1]) parts.push(tint(new BoxGeometry(3.2, 0.17, 1.62), '#f4f8ff').rotateX(0.62 * side).translate(0, 2.97, 0.62 * side).toNonIndexed());
  for (let i = 0; i < 4; i++) for (const side of [1, -1]) parts.push(tint(new BoxGeometry(3.12, 0.03, 0.05), DARK).rotateX(0.62 * side).translate(0, 2.5 + i * 0.2, (1.2 - i * 0.28) * side).toNonIndexed()); // shingles
  for (const x of [-1.15, 1.15]) for (const z of [-0.95, 0.95]) parts.push(box(0.16, 0.72, 0.16, '#3b2620', x, 0.36, z));
  const frame = (x, y, z, w, h) => { parts.push(box(w + 0.14, 0.08, 0.08, PALE, x, y + h / 2, z), box(w + 0.14, 0.08, 0.08, PALE, x, y - h / 2, z), box(0.08, h, 0.08, PALE, x - w / 2, y, z), box(0.08, h, 0.08, PALE, x + w / 2, y, z), box(0.045, h, 0.05, PALE, x, y, z)); };
  frame(-0.6, 1.72, 1.13, 0.72, 0.66); frame(0.6, 1.72, 1.13, 0.72, 0.66);
  parts.push(box(0.06, 1.06, 0.1, PALE, -1.32, 1.24, 0.42), box(0.06, 1.06, 0.1, PALE, -1.32, 1.24, -0.42), box(0.06, 0.1, 0.94, PALE, -1.32, 1.78, 0)); // door
  parts.push(tint(new BoxGeometry(1.5, 0.07, 0.66), '#8a6038').rotateZ(0.5).translate(-1.92, 0.36, 0).toNonIndexed());
  for (let i = 0; i < 5; i++) parts.push(tint(new BoxGeometry(0.05, 0.05, 0.62), '#5a3c22').rotateZ(0.5).translate(-2.42 + i * 0.25, 0.14 + i * 0.137, 0).toNonIndexed());
  root.add(mesh(mergeGeometries(parts)));
  const window = (w, h, d, x, y, z) => { const m = mesh(new BoxGeometry(w, h, d), glow, false); m.position.set(x, y, z); return m; };
  root.add(window(0.72, 0.66, 0.02, -0.6, 1.72, 1.115), window(0.72, 0.66, 0.02, 0.6, 1.72, 1.115), window(0.02, 1.0, 0.78, -1.312, 1.24, 0));
  return root;
}

export function makeBush(seed, snow = false) {
  const r = dice(seed), g = [];
  for (let i = 0; i < 7; i++) { const a = r() * 6.3, d = i ? 0.28 + r() * 0.3 : 0; g.push(ball(0.36 + r() * 0.2, snow ? (i % 3 ? '#e9f1ff' : '#c4d6f2') : i % 2 ? '#3f8a55' : '#2f7046', Math.cos(a) * d * 1.3, 0.34 + r() * 0.42, Math.sin(a) * d * 0.7)); }
  for (let i = 0; i < 9; i++) { const a = r() * 6.3; if (!snow) g.push(ball(0.045, '#ff5a62', Math.cos(a) * 0.62, 0.4 + r() * 0.5, 0.35 + r() * 0.25, 0)); }
  return mesh(join(...g));
}

export function makeTree(seed, snow = false) {
  const r = dice(seed), h = 2.8 + r() * 2.2, g = [tint(new CylinderGeometry(0.1, 0.17, h * 0.4, 6), '#4a3226').translate(0, h * 0.2, 0)], tiers = 4;
  for (let i = 0; i < tiers; i++) g.push(tint(new ConeGeometry((1.15 - i * 0.24) * (0.9 + r() * 0.2), h * 0.36, 7), (snow ? ['#5f86a8', '#8fb2cf', '#c3d9ee', '#f2f7ff'] : ['#1f5546', '#27634f', '#2f7159', '#3a8266'])[i]).rotateY(r() * 3).translate(0, h * (0.36 + i * 0.19), 0));
  return mesh(join(...g));
}

/** A round tree. Fruit is optional, and `lean` is for the wind */
export function makeRound(seed, leaves = ['#4c9a56', '#3c8449'], fruit = null, lean = 0) {
  const r = dice(seed), h = 1.5 + r() * 0.7, g = [tint(new CylinderGeometry(0.12, 0.22, h, 6), '#5d4230').translate(0, h / 2, 0), tint(new CylinderGeometry(0.05, 0.09, 0.9, 5), '#5d4230').rotateZ(-0.8).translate(0.3, h * 0.86, 0)];
  for (let i = 0; i < 8; i++) { const a = r() * 6.3, d = i ? 0.45 + r() * 0.45 : 0; g.push(ball(0.55 + r() * 0.28, leaves[i % leaves.length], Math.cos(a) * d + lean * 0.7, h + 0.5 + r() * 0.75, Math.sin(a) * d)); }
  if (fruit) for (let i = 0; i < 11; i++) { const a = r() * 6.3, y = r(); g.push(ball(0.085, fruit, Math.cos(a) * 1.12 + lean * 0.7, h + 0.25 + y * 0.9, Math.abs(Math.sin(a)) * 1.05, 0)); }
  const m = join(...g); if (lean) { const p = m.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + lean * 0.16 * p.getY(i) ** 2); m.computeVertexNormals(); } return mesh(m);
}

export function makeFence(length) {
  const g = [], r = dice(7);
  for (let x = 0; x <= length; x += 1.5) g.push(tint(new BoxGeometry(0.14, 1.05, 0.12), '#8d7358').rotateZ((r() - 0.5) * 0.12).translate(x, 0.5, 0).toNonIndexed());
  for (const y of [0.42, 0.8]) g.push(box(length, 0.09, 0.06, '#a08565', length / 2, y, 0.07));
  return mesh(mergeGeometries(g));
}

export function makeBarrow() {
  return mesh(join(box(0.9, 0.42, 0.6, '#5f7a86', 0, 0.55, 0), tint(new CylinderGeometry(0.22, 0.22, 0.09, 12), '#2b2b30').rotateX(Math.PI / 2).translate(0.55, 0.22, 0),
    tint(new CylinderGeometry(0.03, 0.03, 1.5, 6), '#8a6038').rotateZ(Math.PI / 2 - 0.12).translate(-0.4, 0.5, 0.27), tint(new CylinderGeometry(0.03, 0.03, 1.5, 6), '#8a6038').rotateZ(Math.PI / 2 - 0.12).translate(-0.4, 0.5, -0.27),
    box(0.07, 0.45, 0.07, '#8a6038', -0.35, 0.22, 0.25), box(0.07, 0.45, 0.07, '#8a6038', -0.35, 0.22, -0.25), ball(0.3, '#d8b75c', -0.05, 0.78, 0), ball(0.22, '#e3c56d', 0.2, 0.78, 0.1)));
}

export function makePumpkin(s = 1) {
  const g = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; g.push(tint(new SphereGeometry(0.2, 6, 5), i % 2 ? '#e07b26' : '#ee8d33').scale(0.8, 1, 0.8).translate(Math.cos(a) * 0.13, 0.19, Math.sin(a) * 0.13)); }
  g.push(tint(new CylinderGeometry(0.03, 0.045, 0.14, 5), '#4d6b33').translate(0, 0.42, 0));
  const m = mesh(join(...g)); m.scale.setScalar(s); return m;
}

const flat = (g) => { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };

export function makeCow() {
  const W = '#fbf5ea', B = '#4a3330', P = '#f0a8a0', root = new Group(), body = joint(0, 0, 0), head = joint(1.02, 1.42, 0);
  body.add(mesh(join(
    loft([[-1.0, 1.14, 0, 0.3, 0.3, W], [-0.86, 1.14, 0, 0.46, 0.42, W], [-0.3, 1.1, 0, 0.52, 0.48, W], [0.3, 1.12, 0, 0.5, 0.45, W], [0.78, 1.2, 0, 0.42, 0.36, W], [1.0, 1.32, 0, 0.24, 0.2, W]], 10),
    ball(0.33, B, -0.5, 1.34, 0.26).scale(1, 1, 1), ball(0.27, B, 0.3, 1.24, 0.3), ball(0.3, B, -0.1, 1.42, -0.24), ball(0.2, P, -0.45, 0.68, 0), tint(new CylinderGeometry(0.025, 0.035, 0.75, 5), W).rotateZ(0.12).translate(-1.1, 1.0, 0), ball(0.09, B, -1.15, 0.62, 0),
  )), head);
  head.add(mesh(join(
    loft([[-0.12, 0.06, 0, 0.17, 0.16, W], [0.08, 0.05, 0, 0.21, 0.2, W], [0.3, -0.05, 0, 0.17, 0.16, W], [0.36, -0.07, 0, 0.17, 0.17, P], [0.52, -0.1, 0, 0.13, 0.14, P]], 8), ball(0.15, B, 0.1, 0.16, 0.1),
    ball(0.032, INK, 0.2, 0.08, 0.17), ball(0.032, INK, 0.2, 0.08, -0.17), ball(0.02, INK, 0.52, -0.06, 0.06, 0), ball(0.02, INK, 0.52, -0.06, -0.06, 0),
    ...[1, -1].flatMap((k) => [tint(new ConeGeometry(0.045, 0.2, 6), '#ead9b4').rotateX(k * 0.7).translate(0.0, 0.3, k * 0.17), tint(new ConeGeometry(0.075, 0.26, 5), B).scale(1, 1, 0.5).rotateX(k * 1.75).translate(-0.02, 0.1, k * 0.3)]),
    tint(new TorusGeometry(0.17, 0.03, 5, 10), '#d9473c').rotateY(Math.PI / 2).translate(-0.12, 0, 0), ball(0.08, '#ffcf4a', -0.02, -0.2, 0),
  )));
  const legs = [[0.68, 0.24], [0.68, -0.24], [-0.7, 0.26], [-0.7, -0.26]].map(([x, z]) => { const j = joint(x, 0.86, z, mesh(join(tower([[0.1, 0, 0, 0.15, 0.13, W], [-0.35, 0, 0, 0.09, 0.09, W], [-0.7, 0, 0, 0.09, 0.09, W], [-0.71, 0, 0, 0.105, 0.105, B], [-0.86, 0.01, 0, 0.11, 0.11, B]], 7)))); body.add(j); return j; });
  root.add(body); return { root, body, head, legs };
}

export function makeDog() {
  const F = '#a9764a', D = '#5e3d2a', C = '#f1dfc4', root = new Group(), body = joint(0, 0, 0), head = joint(0.5, 0.36, 0);
  body.add(mesh(join(loft([[-0.62, 0.22, 0, 0.12, 0.14, F], [-0.45, 0.26, 0, 0.24, 0.27, F], [-0.05, 0.27, 0, 0.27, 0.29, F], [0.3, 0.29, 0, 0.22, 0.23, F], [0.46, 0.33, 0, 0.14, 0.16, F]], 9), tower([[0.12, -0.5, 0.27, 0.09, 0.2, F], [0.0, -0.46, 0.27, 0.07, 0.17, D]], 6), box(0.36, 0.1, 0.13, F, 0.52, 0.05, 0.2), box(0.36, 0.1, 0.13, F, 0.52, 0.05, -0.2), box(0.1, 0.11, 0.14, C, 0.7, 0.05, 0.2), box(0.1, 0.11, 0.14, C, 0.7, 0.05, -0.2))), head);
  head.add(mesh(join(loft([[-0.12, 0.05, 0, 0.13, 0.14, F], [0.04, 0.06, 0, 0.17, 0.18, F], [0.18, 0.0, 0, 0.11, 0.12, C], [0.34, -0.04, 0, 0.085, 0.095, C]], 8), ball(0.045, INK, 0.36, 0.0, 0), tint(new TorusGeometry(0.15, 0.03, 5, 10), '#3f7fd1').rotateY(Math.PI / 2 - 0.2).translate(-0.12, 0.0, 0))));
  const eyes = joint(0, 0, 0, mesh(join(ball(0.028, INK, 0.15, 0.09, 0.1), ball(0.028, INK, 0.15, 0.09, -0.1)))), shut = joint(0, 0, 0, mesh(join(box(0.02, 0.018, 0.07, INK, 0.16, 0.08, 0.1), box(0.02, 0.018, 0.07, INK, 0.16, 0.08, -0.1))));
  const ears = [1, -1].map((k) => joint(0.0, 0.17, 0.12 * k, mesh(flat(tint(new BoxGeometry(0.12, 0.24, 0.05), D).translate(0, -0.11, 0.02 * k)))));
  const tail = joint(-0.6, 0.26, 0, mesh(loft([[0.02, 0, 0, 0.06, 0.06, F], [-0.2, 0.05, 0, 0.055, 0.055, F], [-0.4, 0.14, 0, 0.02, 0.02, C]], 6)));
  head.add(eyes, shut, ...ears); body.add(tail); root.add(body); return { root, body, head, eyes, shut, ears, tail };
}

export function makeKennel() {
  const W = '#3f79a8', R = '#c4493d', parts = [box(1.5, 0.95, 1.2, W, 0, 0.5, 0), box(1.6, 0.1, 1.3, '#2b5679', 0, 0.05, 0)];
  for (const k of [1, -1]) parts.push(tint(new BoxGeometry(1.75, 0.09, 0.95), R).rotateX(0.72 * k).translate(0, 1.27, 0.33 * k).toNonIndexed());
  parts.push(loft([[-0.75, 1.12, 0, 0.34, 0.66, W], [0.75, 1.12, 0, 0.34, 0.66, W]], 3).toNonIndexed(), box(0.55, 0.5, 0.05, '#1a1c2c', 0, 0.36, 0.6), tint(new CylinderGeometry(0.275, 0.275, 0.05, 14, 1), '#1a1c2c').rotateX(Math.PI / 2).translate(0, 0.6, 0.6).toNonIndexed(), box(0.62, 0.15, 0.05, '#f8e8cd', 0, 1.0, 0.62));
  const bowl = flat(tint(new CylinderGeometry(0.2, 0.15, 0.12, 10), '#e8b23c').translate(-0.95, 0.06, 0.75)); parts.push(bowl); return mesh(join(...parts));
}

export function makeHay(round = false) {
  if (round) return mesh(join(tint(new CylinderGeometry(0.62, 0.62, 0.95, 14), '#e3b955').rotateX(Math.PI / 2).translate(0, 0.62, 0), tint(new CylinderGeometry(0.4, 0.4, 0.97, 12), '#cf9f3f').rotateX(Math.PI / 2).translate(0, 0.62, 0), tint(new CylinderGeometry(0.18, 0.18, 0.99, 10), '#e9c66c').rotateX(Math.PI / 2).translate(0, 0.62, 0)));
  return mesh(join(box(1.1, 0.55, 0.62, '#e3b955', 0, 0.28, 0), box(0.05, 0.57, 0.64, '#a9692f', -0.28, 0.28, 0), box(0.05, 0.57, 0.64, '#a9692f', 0.28, 0.28, 0), box(0.9, 0.5, 0.58, '#d8aa47', 0.08, 0.8, 0.02), box(0.05, 0.52, 0.6, '#a9692f', -0.15, 0.8, 0.02), box(0.05, 0.52, 0.6, '#a9692f', 0.3, 0.8, 0.02)));
}

export function makeSnowman() {
  const W = '#f7fbff'; return mesh(join(ball(0.52, W, 0, 0.45, 0, 2), ball(0.38, W, 0, 1.12, 0, 2), ball(0.27, W, 0, 1.62, 0, 2), tint(new ConeGeometry(0.055, 0.34, 6), '#ff8a2e').rotateZ(-Math.PI / 2).rotateY(-0.8).translate(0.24, 1.62, 0.24), ball(0.035, INK, 0.1, 1.72, 0.24, 0), ball(0.035, INK, 0.24, 1.72, 0.1, 0), ...[0, 1, 2].map((i) => ball(0.04, INK, 0.27, 0.98 + i * 0.13, 0.25, 0)),
    tint(new TorusGeometry(0.25, 0.075, 6, 14), '#e2483d').rotateX(Math.PI / 2).translate(0, 1.4, 0), box(0.14, 0.42, 0.06, '#e2483d', 0.02, 1.18, 0.35), tint(new CylinderGeometry(0.34, 0.34, 0.05, 12), '#26283a').translate(0, 1.84, 0), tint(new CylinderGeometry(0.21, 0.23, 0.32, 12), '#26283a').translate(0, 2.0, 0), box(0.62, 0.04, 0.04, '#5d4230', -0.55, 1.3, 0).rotateZ(-0.1), box(0.55, 0.04, 0.04, '#5d4230', 0.55, 1.05, 0).rotateZ(0.12)));
}

/** A windmill, and the sails to turn */
export function makeMill() {
  const root = new Group(), sails = joint(0, 5.3, 1.5), parts = [];
  root.add(mesh(join(tower([[0, 0, 0, 1.7, 1.7, '#e9dcc6'], [4.6, 0, 0, 1.12, 1.12, '#f6ecd9'], [4.7, 0, 0, 1.32, 1.32, '#8b4a3c'], [6.3, 0, 0, 0.1, 0.1, '#a3594a']], 10), box(0.75, 1.3, 0.2, '#6d4530', 0, 0.65, 1.6), box(0.55, 0.6, 0.2, '#ffd98a', 0, 2.7, 1.3))));
  for (let i = 0; i < 4; i++) parts.push(join(box(0.12, 3.6, 0.08, '#6d4530', 0, 1.9, 0), box(0.75, 2.7, 0.04, '#fbf3e2', 0.42, 2.15, 0)).rotateZ(i * Math.PI / 2 + 0.3));
  sails.add(mesh(join(...parts, ball(0.24, '#6d4530', 0, 0, 0.05)))); root.add(sails); return { root, sails };
}

export function makeScarecrow() {
  return mesh(join(box(0.1, 1.9, 0.1, '#6d4a30', 0, 0.95, 0), box(1.7, 0.09, 0.09, '#6d4a30', 0, 1.42, 0), tower([[0.85, 0, 0, 0.16, 0.34, '#7a4f9c'], [1.5, 0, 0, 0.15, 0.28, '#7a4f9c']], 7), box(0.55, 0.24, 0.2, '#7a4f9c', 0.5, 1.42, 0), box(0.55, 0.24, 0.2, '#7a4f9c', -0.5, 1.42, 0), ball(0.24, '#e7c98a', 0, 1.82, 0), tint(new ConeGeometry(0.32, 0.5, 8), '#5d4030').translate(0, 2.2, 0), tint(new CylinderGeometry(0.46, 0.46, 0.04, 12), '#5d4030').translate(0, 1.98, 0), ball(0.035, INK, 0.09, 1.86, 0.21, 0), ball(0.035, INK, -0.09, 1.86, 0.21, 0), box(0.2, 0.03, 0.03, INK, 0, 1.72, 0.22), ...[-1, 1].flatMap((k) => [0, 1, 2].map((i) => box(0.18, 0.025, 0.025, '#e3b955', k * 0.85, 1.36 + i * 0.05, 0)))));
}

export function makeNest(gold = false) {
  const root = new Group(), egg = joint(0, 0.2, 0, mesh(tint(new SphereGeometry(0.15, 12, 9), gold ? '#ffcf4a' : '#fff6e4').scale(1, 1.32, 1))), straw = [], r = dice(5);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.3; straw.push(box(0.3, 0.035, 0.035, i % 2 ? '#e3b955' : '#c9953f').rotateZ((r() - 0.5) * 0.5).rotateY(-a + 1.57 + (r() - 0.5) * 0.5).translate(Math.cos(a) * 0.24, 0.05 + r() * 0.08, Math.sin(a) * 0.24)); }
  root.add(mesh(join(...straw)), egg); return { root, egg };
}

export function makeBasket(fruit = '#e2483d') { const r = dice(9), g = [tint(new CylinderGeometry(0.36, 0.28, 0.36, 10), '#b98a4c').translate(0, 0.18, 0), tint(new TorusGeometry(0.36, 0.035, 5, 14), '#8a5f30').rotateX(Math.PI / 2).translate(0, 0.36, 0)]; for (let i = 0; i < 9; i++) { const a = r() * 6.3, d = r() * 0.22; g.push(ball(0.11, fruit, Math.cos(a) * d, 0.42 + r() * 0.08, Math.sin(a) * d)); } return mesh(join(...g)); }

export function makeSheep() { const W = '#f6f1e6', g = [ball(0.3, INK, 0.62, 0.72, 0).scale(1, 1, 1)]; for (const [x, y, z, s] of [[0, 0.7, 0, 0.42], [-0.35, 0.68, 0.1, 0.34], [0.32, 0.72, 0.08, 0.34], [-0.1, 0.92, -0.05, 0.32], [0.1, 0.6, 0.2, 0.32]]) g.push(ball(s, W, x, y, z)); g[0] = loft([[0.45, 0.82, 0, 0.16, 0.14, '#3c3036'], [0.62, 0.78, 0, 0.17, 0.14, '#3c3036'], [0.84, 0.68, 0, 0.1, 0.09, '#3c3036']], 7); for (const [x, z] of [[-0.3, 0.16], [-0.3, -0.16], [0.28, 0.16], [0.28, -0.16]]) g.push(box(0.09, 0.42, 0.09, '#3c3036', x, 0.21, z)); return mesh(join(...g)); }
