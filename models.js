// The cast and the scenery. Animals and people face along +x.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, SphereGeometry, mergeGeometries } from './vendor/three.js';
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

export function makeCoop(glow) {
  const RED = '#9c3230', DARK = '#6d2022', ROOF = '#3d3145', PALE = '#f3e2c8', root = new Group(), parts = [];
  parts.push(box(2.6, 1.7, 2.2, RED, 0, 1.55, 0));
  for (let i = -5; i <= 5; i++) parts.push(box(0.035, 1.7, 0.03, DARK, i * 0.235, 1.55, 1.105)); // boards
  for (let i = -4; i <= 4; i++) parts.push(box(0.03, 1.7, 0.035, DARK, -1.305, 1.55, i * 0.235));
  const slope = (side) => tint(new BoxGeometry(3.1, 0.12, 1.75), ROOF).rotateX(0.62 * side).translate(0, 2.86, 0.66 * side).toNonIndexed();
  const gable = loft([[-1.3, 2.66, 0, 0.53, 1.26, RED], [1.3, 2.66, 0, 0.53, 1.26, RED]], 3);
  parts.push(slope(1), slope(-1), gable.toNonIndexed());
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

export function makeBush(seed) {
  const r = dice(seed), g = [];
  for (let i = 0; i < 7; i++) { const a = r() * 6.3, d = i ? 0.28 + r() * 0.3 : 0; g.push(ball(0.36 + r() * 0.2, i % 2 ? '#2c6b45' : '#24583a', Math.cos(a) * d * 1.3, 0.34 + r() * 0.42, Math.sin(a) * d * 0.7)); }
  for (let i = 0; i < 9; i++) { const a = r() * 6.3; g.push(ball(0.045, '#d94a54', Math.cos(a) * 0.62, 0.4 + r() * 0.5, 0.35 + r() * 0.25, 0)); }
  return mesh(join(...g));
}

export function makeTree(seed) {
  const r = dice(seed), h = 2.8 + r() * 2.2, g = [tint(new CylinderGeometry(0.1, 0.17, h * 0.4, 6), '#4a3226').translate(0, h * 0.2, 0)], tiers = 4;
  for (let i = 0; i < tiers; i++) g.push(tint(new ConeGeometry((1.15 - i * 0.24) * (0.9 + r() * 0.2), h * 0.36, 7), ['#1d4a3d', '#235546', '#29614e', '#317059'][i]).rotateY(r() * 3).translate(0, h * (0.36 + i * 0.19), 0));
  return mesh(join(...g));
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
