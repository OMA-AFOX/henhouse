// Draws the raid. It only reads the game's state and never changes it. Each place has its own ground, trees, weather and light.
import {
  AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, Group, HemisphereLight, InstancedMesh, LineSegments, Matrix4, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, PointLight, Points, Quaternion, RingGeometry, Scene, ShaderMaterial, SphereGeometry, SpotLight, Sprite, SpriteMaterial, Vector3, WebGLRenderer, mergeGeometries,
} from './vendor/three.js';
import { PAINT, dice } from './kit.js';
import { makeBarrow, makeBasket, makeBush, makeCoop, makeCow, makeDog, makeFarmer, makeFence, makeFox, makeHay, makeHen, makeKennel, makeMill, makeNest, makePumpkin, makeRound, makeScarecrow, makeSheep, makeSnowman, makeTree } from './models.js';

const START = -7.2, END = 5.0; // where the fox begins and where the hens are
const ease = (now, to, speed, dt) => now + (to - now) * (1 - Math.exp(-speed * dt)), spotX = (p) => START + (END - START) * p, clamp = (v) => Math.max(0, Math.min(1, v));

const LOOKS = {
  yard: { low: '#4456b4', high: '#0c1440', ground: ['#4c9a56', '#3f8a4d'], path: '#b3905c', grass: '#74c069', sky: '#9fb0ff', under: '#3b5a4a', fill: 1.05, moon: '#d3dcff', shine: 1.9, fog: '#3a4a9a', clouds: 0.35, stars: 1, aurora: 0, weather: 'flies' },
  orchard: { low: '#c0628a', high: '#2a1a58', ground: ['#a98a45', '#94783c'], path: '#bd8f5c', grass: '#d3ad52', sky: '#e6b4e8', under: '#6a4636', fill: 1.1, moon: '#ffdcc0', shine: 1.9, fog: '#8c4f86', clouds: 0.7, stars: 0.7, aurora: 0, weather: 'leaves' },
  meadow: { low: '#3f9a9a', high: '#0c2c55', ground: ['#4fb27a', '#3e9e6b'], path: '#a3aa78', grass: '#8ad98f', sky: '#a5e6e2', under: '#2f5a4a', fill: 1.05, moon: '#d8fff2', shine: 1.7, fog: '#3a8a90', clouds: 0.3, stars: 1, aurora: 0, weather: 'flies' },
  kennel: { low: '#6a55b8', high: '#161444', ground: ['#8aa550', '#789346'], path: '#c89f66', grass: '#b2c866', sky: '#c0b2ff', under: '#5a5236', fill: 1.05, moon: '#e6dcff', shine: 1.8, fog: '#54479a', clouds: 0.2, stars: 1.2, aurora: 0, weather: 'flies' },
  snow: { low: '#4d86cc', high: '#0d1f58', ground: ['#dfeaff', '#cbdcf7'], path: '#b9cdec', grass: null, sky: '#b9d4ff', under: '#7f9cc8', fill: 0.95, moon: '#e6f0ff', shine: 1.35, fog: '#5a86c4', clouds: 0, stars: 1.2, aurora: 1, weather: 'snow' },
  storm: { low: '#4a4e76', high: '#14152a', ground: ['#3f7a58', '#35694c'], path: '#77695a', grass: '#5a9a68', sky: '#8f9ad0', under: '#2f4540', fill: 0.85, moon: '#aeb9e6', shine: 0.85, fog: '#3a3e62', clouds: 1, stars: 0, aurora: 0, weather: 'rain' },
};

export function makeScene(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true;
  const scene = new Scene(), camera = new PerspectiveCamera(36, 1, 0.1, 160), time = { value: 0 }, c = new Color(), c2 = new Color();
  scene.fog = new Fog('#1c2752', 22, 78);

  // ---------- sky: night fades to dawn as time runs out ----------
  const sky = new Mesh(new SphereGeometry(90, 32, 20), new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, uniforms: { dawn: { value: 0 }, time, low: { value: new Color() }, high: { value: new Color() }, clouds: { value: 0 }, stars: { value: 1 }, aurora: { value: 0 }, flash: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float dawn, time, clouds, stars, aurora, flash; uniform vec3 low, high; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.7))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(vec3(i, 1.)), h(vec3(i + vec2(1., 0.), 1.)), f.x), mix(h(vec3(i + vec2(0., 1.), 1.)), h(vec3(i + 1., 1.)), f.x), f.y); }
      float fbm(vec2 p){ return n(p) * .5 + n(p * 2.1 + 3.) * .28 + n(p * 4.3 + 7.) * .15 + n(p * 9. + 1.) * .07; }
      void main(){
        float y = clamp(d.y * 1.5, 0., 1.), late = dawn * dawn;
        vec3 night = mix(low, high, pow(y, .5)), day = mix(vec3(1., .5, .26), vec3(.24, .22, .5), pow(y, .5)), c = mix(night, day, late * .85);
        vec3 g = floor(d * 130.); float s = h(g); vec3 f = fract(d * 130.) - .5;
        c += step(.996, s) * smoothstep(.45, 0., length(f)) * (.6 + .4 * sin(time * 2. + s * 900.)) * (1. - dawn) * smoothstep(.02, .25, d.y) * vec3(1., .95, .85) * 1.5 * stars;
        if (aurora > 0.) { float x = d.x * 3. + sin(d.x * 7. + time * .15) * .3; float band = fbm(vec2(x * 1.6 + time * .05, time * .04)); float at = .22 + band * .3; float ray = .55 + .45 * n(vec2(x * 16., time * .4)); c += aurora * (1. - dawn) * mix(vec3(.1, .95, .6), vec3(.55, .3, 1.), clamp((d.y - at) * 4., 0., 1.)) * smoothstep(at - .05, at + .03, d.y) * smoothstep(at + .42, at + .03, d.y) * ray * .75; }
        if (clouds > 0. && d.y > .0) { vec2 q = d.xz / (d.y + .18) * .9 + vec2(time * (.006 + clouds * .014), 0.); float k = smoothstep(.62 - clouds * .32, .86 - clouds * .12, fbm(q * 1.5)); vec3 lit = mix(low * 1.35 + .05, vec3(1., .62, .45), late); c = mix(c, mix(lit, high * .8 + low * .25, clouds * .75), k * smoothstep(.0, .16, d.y) * .85); c += flash * k * vec3(.55, .6, .85); }
        gl_FragColor = vec4(c + flash * vec3(.22, .24, .38), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(sky);

  const glowMap = (() => { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new CanvasTexture(k); })();
  const glow = (colour, size, opacity = 1) => { const s = new Sprite(new SpriteMaterial({ map: glowMap, color: colour, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false })); s.scale.setScalar(size); return s; };
  const moon = new Mesh(new SphereGeometry(3.6, 28, 18), new MeshBasicMaterial({ color: '#fff3d6', fog: false })); moon.position.set(-3, 20.5, -66); const halo = glow('#aebcff', 38, 0.6); halo.position.copy(moon.position); scene.add(moon, halo);

  // ---------- light ----------
  const hemi = new HemisphereLight('#7f92e8', '#2a3a40', 1), moonlight = new DirectionalLight('#b9c8ff', 1.35), rim = new DirectionalLight('#ffffff', 0.9);
  moonlight.position.set(-9, 13, 8); moonlight.castShadow = true; moonlight.shadow.mapSize.set(1536, 1536); moonlight.shadow.bias = -0.002; moonlight.shadow.normalBias = 0.04; rim.position.set(4, 6, -12);
  Object.assign(moonlight.shadow.camera, { left: -14, right: 14, top: 9, bottom: -7, near: 1, far: 40 }); scene.add(hemi, moonlight, rim);

  // ---------- ground, painted again for each place ----------
  const rnd = dice(11), bump = (x, z) => Math.sin(x * 0.31 + 1) * Math.cos(z * 0.27) + Math.sin(x * 0.13 - z * 0.21) * 1.4;
  const height = (x, z) => { const away = Math.max(0, Math.max(-z - 4.5, z - 4) / 9); return bump(x, z) * Math.min(1, away) * (1 + away * 0.55) + (z < -6 ? (-z - 6) * 0.055 : 0); };
  const land = new PlaneGeometry(150, 84, 110, 66).rotateX(-Math.PI / 2).translate(6, 0, -22), p = land.attributes.position, shade = new Float32Array(p.count), pick = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (rnd() - 0.5), z = p.getZ(i) + (rnd() - 0.5) * 0.8; p.setX(i, x); p.setZ(i, z); p.setY(i, height(x, z)); shade[i] = 0.9 + rnd() * 0.2; pick[i] = rnd(); }
  const onPath = (x, z) => Math.abs(z - Math.sin(x * 0.4) * 0.25) < 1.05 && x > -20;
  land.setAttribute('color', new Float32BufferAttribute(new Float32Array(p.count * 3), 3)); land.computeVertexNormals();
  const ground = new Mesh(land, PAINT); ground.receiveShadow = true; scene.add(ground);
  const paint = (L) => { const a = land.attributes.color; for (let i = 0; i < p.count; i++) { c.set(onPath(p.getX(i), p.getZ(i)) ? L.path : L.ground[pick[i] > 0.5 ? 1 : 0]).multiplyScalar(shade[i]); a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true; };

  // Grass, all drawn in one go and swayed by the graphics card
  const wind = { value: 1 }, blade = new MeshLambertMaterial({ color: '#5d9c56', side: DoubleSide });
  const sway = (material, power) => { material.onBeforeCompile = (s) => { s.uniforms.time = time; s.uniforms.wind = wind; s.vertexShader = `uniform float time, wind;\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 at = instanceMatrix * vec4(0., 0., 0., 1.); transformed.x += position.y * position.y * ${power} * wind * (sin(time * 1.7 * wind + at.x * .6 + at.z * .9) + (wind - 1.) * .5);`); }; };
  sway(blade, '1.6'); const GRASS = 3000, grass = new InstancedMesh(new ConeGeometry(0.036, 0.4, 3).translate(0, 0.2, 0), blade, GRASS), m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0);
  for (let i = 0; i < GRASS; i++) { let x, z; do { x = -22 + rnd() * 40; z = -9 + rnd() * 14.5; } while (Math.abs(z) < 1.15 || (x > 6.8 && z > -4 && z < 1.2)); const s = 0.6 + rnd() * 1.1; m.compose(new Vector3(x, height(x, z) - 0.02, z), q.setFromAxisAngle(up, rnd() * 6), new Vector3(s, s * (0.7 + rnd() * 0.8), s)); grass.setMatrixAt(i, m); }
  grass.receiveShadow = true; scene.add(grass);

  // ---------- the places ----------
  const lit = new MeshBasicMaterial({ color: '#ffce78' }), warm = new PointLight('#ffb35c', 16, 8, 1.8); warm.position.set(6.9, 1.5, -1.2); scene.add(warm);
  /** Joins everything that never moves into one shape, so it draws quickly */
  function bake(list) {
    const shapes = [], keep = new Group();
    for (const o of list) { o.updateMatrixWorld(true); o.traverse((n) => { if (!n.isMesh) return; if (n.material === PAINT) { const g = n.geometry.index ? n.geometry.toNonIndexed() : n.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); shapes.push(g.applyMatrix4(n.matrixWorld)); } else { const n2 = new Mesh(n.geometry, n.material); n2.applyMatrix4(n.matrixWorld); keep.add(n2); } }); }
    const all = new Mesh(mergeGeometries(shapes), PAINT); all.castShadow = all.receiveShadow = true; keep.add(all); return keep;
  }
  const texture = (w, h, draw) => { const k = document.createElement('canvas'); k.width = w; k.height = h; draw(k.getContext('2d'), w, h); return new CanvasTexture(k); };
  const FLOWERS = { yard: ['#fff6d8', '#ffd86b'], orchard: ['#e2643d', '#ffce5c'], meadow: ['#ff9fc0', '#fff2ff', '#ffe36b', '#a9a2ff'], kennel: ['#ffd86b', '#ff9f6b'] };
  const built = new Map();
  function build(place) {
    const r = dice(place.length * 97 + place.charCodeAt(1)), still = [], group = new Group(), moving = [], put = (o, x, z, turn = 0, y = height(x, z), size = 1) => { o.position.set(x, y, z); o.rotation.y = turn; o.scale.setScalar(size); still.push(o); return o; };
    const wild = (n, make, near = -8, far = 24) => { for (let i = 0; i < n; i++) { const x = -30 + r() * 66, z = near - r() * far; if (Math.hypot(x - 9, z + 9) > 4 && !(place === 'meadow' && Math.hypot((x + 2) / 2, z + 9.5) < 5.4)) put(make(i + 3), x, z, r() * 6, height(x, z), 0.9 + r() * 0.7); } };
    const edges = (make) => [[-15.5, -1.4], [-17, 2.6], [-19, -3], [14.6, 0.6], [16, -4], [17.5, 2]].forEach(([x, z], i) => put(make(90 + i), x, z, i, height(x, z), 1.2));
    const front = (make, list, size = 1) => list.forEach(([x, z], i) => put(make(i + 40), x, z, i * 1.7, height(x, z), size));

    if (place === 'yard') {
      put(makeCoop(lit), 9, -2, 0, 0); put(makeFence(16.5), -12, -3.4, 0, 0); wild(40, (i) => makeTree(i)); edges((i) => makeTree(i)); put(makeBarrow(), 3.4, -2.6, 0.5, 0); put(makePumpkin(), 1.6, -2.5, 0, 0, 1.3); put(makePumpkin(), 2.1, -2.2, 1, 0, 0.9); put(makePumpkin(), 11.5, 0.2, 0, 0, 1.05); put(makeCoop(lit), -11, -19, 0.35, height(-11, -19) - 1.5, 2.3);
      const mill = makeMill(); mill.root.position.set(3.5, height(3.5, -15), -15); mill.root.scale.setScalar(1.15); mill.root.rotation.y = 0.15; group.add(mill.root); moving.push((t, dt) => { mill.sails.rotation.z -= dt * 0.5; });
    }
    if (place === 'orchard') {
      put(makeCoop(lit, { wall: '#e0913d', dark: '#a8622a', roof: '#6a3a5c' }), 9, -2, 0, 0); const red = ['#d9622f', '#e8893a', '#c94b32'], gold = ['#e8a83c', '#d9882f', '#f0c050'];
      for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const x = -13 + i * 3.3 + row * 1.4 + r(), z = -4.6 - row * 3.6; if (x < 6.8 || z < -7) put(makeRound(i + row * 9, (i + row) % 3 ? red : gold, '#e2323c'), x, z, r() * 6, height(x, z), 1.05); }
      wild(16, (i) => makeRound(i, i % 2 ? red : gold), -17, 14); edges((i) => makeRound(i, i % 2 ? red : gold)); put(makeBasket(), 2.4, -2.0, 0, 0, 1.15); put(makeBasket('#e8a83c'), 3.3, -2.3, 1, 0); put(makeBasket(), -5.2, -2.1, 0, 0); put(makePumpkin(), -1.2, -2.2, 1, 0, 1.1);
      for (let i = 0; i < 11; i++) { const x = -11 + i * 1.75, y = 2.75 + Math.sin(i * 1.57) * 0.28 - Math.abs(((i % 5) - 2) * 0.06), lamp = new Mesh(new SphereGeometry(0.13, 10, 8), new MeshBasicMaterial({ color: ['#ffd27a', '#ff9f6b', '#ffe9a8'][i % 3] })); lamp.position.set(x, y, -3.1); const g = glow('#ffb45c', 1.5, 0.5); g.position.copy(lamp.position); group.add(lamp, g); moving.push((t) => { lamp.position.y = g.position.y = y + Math.sin(t * 1.3 + i) * 0.04; }); }
    }
    if (place === 'meadow') {
      put(makeCoop(lit, { wall: '#2f9a94', dark: '#1f6f70', roof: '#2f4a70' }), 9, -2, 0, 0); wild(20, (i) => makeRound(i, ['#4aa870', '#3a9464', '#5fbd7a']), -15, 18); edges((i) => makeRound(i, ['#4aa870', '#3a9464'])); [[-9.5, -4.6, 0.6], [-7.6, -5.6, 2.6], [4.2, -5.2, 3.4], [5.8, -4.4, 0.2]].forEach(([x, z, a]) => put(makeSheep(), x, z, a, height(x, z), 1.05));
      const pond = new Mesh(new CircleGeometry(4.6, 40).rotateX(-Math.PI / 2).scale(1.9, 1, 0.72), new MeshBasicMaterial({ map: texture(256, 256, (g, w) => { const k = g.createLinearGradient(0, 0, 0, w); k.addColorStop(0, '#1f6f8c'); k.addColorStop(1, '#5fc4c4'); g.fillStyle = k; g.fillRect(0, 0, w, w); g.fillStyle = '#fff8d8'; for (let i = 0; i < 26; i++) { g.globalAlpha = 0.85 - i * 0.02; const l = 34 - Math.abs(i - 10) * 1.6; g.fillRect(128 - l / 2 + Math.sin(i * 2.1) * 7, 60 + i * 6, l, 2.6); } }), fog: true })); pond.position.set(-2, 0.34, -9.5); group.add(pond);
      const ring = new Mesh(new RingGeometry(4.5, 5.2, 40).rotateX(-Math.PI / 2).scale(1.9, 1, 0.74), new MeshLambertMaterial({ color: '#8fb878' })); ring.position.set(-2, 0.33, -9.5); ring.receiveShadow = true; group.add(ring);
      for (let i = 0; i < 9; i++) { const f = glow('#bff5ee', 7, 0.1); f.position.set(-13 + i * 3.4, 0.7, -5.5 - (i % 3) * 2.4); f.scale.set(9, 1.8, 1); group.add(f); moving.push((t) => { f.position.x += Math.sin(t * 0.2 + i) * 0.003; }); }
    }
    if (place === 'kennel') {
      put(makeCoop(lit, { wall: '#4377bd', dark: '#2d548c', roof: '#8c3a48' }), 9, -2, 0, 0); put(makeFence(9), -12.5, -3.6, 0, 0); put(makeFence(4.5), 1.2, -3.6, 0, 0); wild(30, (i) => (i % 2 ? makeTree(i) : makeRound(i, ['#6f9a4a', '#5f8a42']))); edges((i) => makeTree(i));
      put(makeCoop(lit, { wall: '#b83a33' }), -7, -14, 0.25, height(-7, -14) - 2.7, 2.5); [[-9.6, -2.4, 0.2, false], [-10.9, -2.7, 0.5, false], [4.3, -2.6, 0.1, false], [2.4, -5.8, 0.6, true], [0.6, -6.4, 1.1, true], [-3.6, -6.2, 0.3, true], [12.2, 0.3, 0.4, false]].forEach(([x, z, a, round]) => put(makeHay(round), x, z, a, height(x, z)));
      for (let i = 0; i < 17; i++) { const k = (i % 8) / 8, x = -11.5 + i * 1.12, y = 3.35 - Math.sin(k * Math.PI) * 0.7, col = ['#ffd27a', '#ff7f6b', '#7fd8ff', '#9ff09a'][i % 4], b = new Mesh(new SphereGeometry(0.085, 8, 6), new MeshBasicMaterial({ color: col })), g = glow(col, 0.9, 0.55); b.position.set(x, y, -3.6); g.position.copy(b.position); group.add(b, g); moving.push((t) => { g.material.opacity = 0.35 + 0.3 * Math.max(0, Math.sin(t * 2 + i * 1.9)); }); }
    }
    if (place === 'snow') {
      put(makeCoop(lit, { wall: '#a8403c', dark: '#74292b', roof: '#5a6a92', snow: true }), 9, -2, 0, 0); wild(54, (i) => makeTree(i, true)); edges((i) => makeTree(i, true)); put(makeSnowman(), 2.7, -2.5, -0.2, 0, 1.1); put(makeSnowman(), -9.6, -3.2, 0.3, 0, 0.8); put(makeFence(9), -9, -3.6, 0, 0); front((i) => makeBush(i, true), [[-9, 4.2], [8.6, 3.6]], 0.9);
    }
    if (place === 'storm') {
      put(makeCoop(lit, { wall: '#8a5f96', dark: '#62426f', roof: '#2f3352' }), 9, -2, 0, 0); put(makeFence(16.5), -12, -3.4, 0, 0); wild(34, (i) => (i % 3 ? makeTree(i) : makeRound(i, ['#3f7a5c', '#356a50'], null, -0.9)), -7); edges((i) => makeRound(i, ['#3f7a5c', '#356a50'], null, -0.9)); put(makeScarecrow(), 1.4, -2.8, 0.2, 0, 1.15);
      for (const [x, z, s] of [[-3.4, 1.7, 1.1], [2.6, 1.9, 0.8], [-7.6, 2.3, 0.7]]) { const w = new Mesh(new CircleGeometry(s, 20).rotateX(-Math.PI / 2).scale(1.5, 1, 0.6), new MeshBasicMaterial({ color: '#7f8fd0', transparent: true, opacity: 0.45 })); w.position.set(x, 0.03, z); group.add(w); }
    }
    if (FLOWERS[place]) { // flowers, thicker in the meadow
      const n = place === 'meadow' ? 420 : 130, heads = new InstancedMesh(new SphereGeometry(0.055, 6, 4).scale(1, 0.6, 1).translate(0, 0.34, 0), new MeshLambertMaterial({}), n), k = new Matrix4(); sway(heads.material, '1.2');
      for (let i = 0; i < n; i++) { let x, z; do { x = -16 + r() * 30; z = -6 + r() * 10.5; } while (Math.abs(z) < 1.2 || (x > 6.8 && z > -4 && z < 1.2)); const s = 0.9 + r() * 0.8; k.makeScale(s, s, s).setPosition(x, height(x, z), z); heads.setMatrixAt(i, k); heads.setColorAt(i, c.set(FLOWERS[place][i % FLOWERS[place].length])); } group.add(heads);
    }
    group.add(bake(still)); group.visible = false; scene.add(group); return { group, move: (t, dt) => moving.forEach((f) => f(t, dt)) };
  }

  // ---------- weather ----------
  const size = { value: 60 }, BOX = 'vec3 box = vec3(36., 13., 20.);', flies = 60, spread = (n) => { const a = []; for (let i = 0; i < n; i++) a.push(rnd() * 36, rnd() * 13, rnd() * 20); return a; };
  const fly = new BufferGeometry(), at = []; for (let i = 0; i < flies; i++) at.push(-13 + rnd() * 26, 0.4 + rnd() * 2.1, -5.5 + rnd() * 8.5); fly.setAttribute('position', new Float32BufferAttribute(at, 3));
  const fireflies = new Points(fly, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { time, size },
    vertexShader: 'uniform float time, size; varying float k; void main(){ vec3 q = position; float s = q.x * 7.; q += vec3(sin(time * .5 + s), sin(time * .7 + s * 2.) * .35, cos(time * .4 + s)) * .6; k = pow(max(0., sin(time * 1.1 + s * 3.)), 3.); vec4 v = modelViewMatrix * vec4(q, 1.); gl_PointSize = size / -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'varying float k; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .92, .45, smoothstep(.5, 0., d) * k); }',
  }));
  const falling = (n, fall, material) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(spread(n), 3)); const o = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time, size }, vertexShader: `uniform float time, size; varying float s; void main(){ ${BOX} s = fract(position.x * 7.31); vec3 q = mod(position + time * ${fall} + vec3(sin(time * (.8 + s) + position.y) * .8, 0., cos(time * .7 + position.x) * .5), box) - vec3(18., 1., 15.); vec4 v = modelViewMatrix * vec4(q, 1.); ${material[0]} gl_Position = projectionMatrix * v; }`, fragmentShader: `uniform float time; varying float s; void main(){ vec2 p = gl_PointCoord - .5; ${material[1]} }` })); o.frustumCulled = false; return o; };
  const snow = falling(620, 'vec3(-.7, -1.1 - .5 * fract(position.z), .2)', ['gl_PointSize = size * (.8 + s * 1.1) / -v.z;', 'float d = length(p); gl_FragColor = vec4(1., 1., 1., smoothstep(.5, .2, d) * .9);']);
  const leaves = falling(110, 'vec3(-.9, -.75, .1)', ['gl_PointSize = size * (1.5 + s * 1.6) / -v.z;', 'float a = time * (1.5 + s * 2.) + s * 30.; p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p; if (abs(p.y) > .17 * (1. - 4. * p.x * p.x)) discard; gl_FragColor = vec4(mix(vec3(.85, .3, .1), vec3(1., .72, .25), s), 1.);']);
  const RAIN = 700, drops = [], ends = []; for (let i = 0; i < RAIN; i++) { const x = rnd() * 36, y = rnd() * 13, z = rnd() * 20; drops.push(x, y, z, x, y, z); ends.push(0, 1); }
  const wet = new BufferGeometry(); wet.setAttribute('position', new Float32BufferAttribute(drops, 3)); wet.setAttribute('tip', new Float32BufferAttribute(ends, 1));
  const rain = new LineSegments(wet, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time }, vertexShader: `attribute float tip; uniform float time; varying float a; void main(){ ${BOX} vec3 q = mod(position + time * vec3(-5., -17., 0.), box) - vec3(18., 1., 15.); q += tip * vec3(.16, .55, 0.); a = .1 + .32 * tip; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }`, fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(.75, .82, 1., a); }' })); rain.frustumCulled = false;
  const WEATHER = { flies: fireflies, snow, leaves, rain }; scene.add(fireflies, snow, leaves, rain);

  // Bits that fly up: feathers, leaves, sparkles
  const BITS = 260, bit = new BufferGeometry(), bits = Array.from({ length: BITS }, () => ({ left: 0, v: new Vector3() })); let nextBit = 0;
  bit.setAttribute('position', new Float32BufferAttribute(new Float32Array(BITS * 3), 3)); bit.setAttribute('color', new Float32BufferAttribute(new Float32Array(BITS * 3), 3)); bit.setAttribute('life', new Float32BufferAttribute(new Float32Array(BITS), 1));
  const puffs = new Points(bit, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { size }, vertexShader: 'attribute vec3 color; attribute float life; uniform float size; varying vec3 c; varying float a; void main(){ c = color; a = min(1., life * 2.); vec4 v = modelViewMatrix * vec4(position, 1.); gl_PointSize = life > 0. ? size * 2.1 / -v.z : 0.; gl_Position = projectionMatrix * v; }', fragmentShader: 'varying vec3 c; varying float a; void main(){ if (length(gl_PointCoord - .5) > .42) discard; gl_FragColor = vec4(c, a); }' })); puffs.frustumCulled = false; scene.add(puffs);
  function burst(x, y, z, colours, n, power = 2.4) { for (let i = 0; i < n; i++) { const k = nextBit; nextBit = (nextBit + 1) % BITS; const b = bits[k]; b.left = 0.5 + Math.random() * 0.8; b.v.set(Math.random() - 0.5, Math.random() * 0.9 + 0.25, Math.random() - 0.5).multiplyScalar(power); bit.attributes.position.setXYZ(k, x, y, z); c.set(colours[i % colours.length]); bit.attributes.color.setXYZ(k, c.r, c.g, c.b); } bit.attributes.color.needsUpdate = true; }

  // ---------- the cast ----------
  const hens = ['#fffaf0', '#d99a5c', '#9a5638'].map((colour, i) => { const h = makeHen(colour); h.root.position.set(7.3 + i * 0.75, 0, [0.55, 0.1, 0.75][i]); h.root.rotation.y = Math.PI * (0.7 + i * 0.6); scene.add(h.root); return { ...h, home: h.root.position.clone(), phase: i * 2.1 }; });
  const golden = makeHen('#ffcf3a'), shine = glow('#ffd35c', 2.4, 0.8); golden.root.position.set(6.7, 0, 0.35); golden.root.rotation.y = 2.6; golden.root.scale.setScalar(1.15); shine.position.set(0, 0.4, 0); golden.root.add(shine); scene.add(golden.root);
  const fox = makeFox(), farmer = makeFarmer(), loot = makeHen('#fffaf0'), gold = makeHen('#ffcf3a'); fox.root.scale.setScalar(1.14);
  scene.add(fox.root, farmer.root); farmer.root.position.set(5.9, 0, -1.55); farmer.root.scale.setScalar(1.05);
  for (const l of [loot, gold]) { l.root.position.set(-0.05, 0.2, 0); l.root.visible = false; fox.body.add(l.root); } fox.root.traverse((o) => { o.frustumCulled = false; });
  const lamp = new SpotLight('#ffe2a0', 640, 26, 0.3, 0.55, 1.5); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.003; lamp.shadow.normalBias = 0.03;
  farmer.torch.add(lamp, lamp.target); lamp.position.set(0.3, 0, 0); lamp.target.position.set(9, -1.3, -1.35);
  const beam = new Mesh(new ConeGeometry(4.3, 16, 28, 1, true).translate(0, -8, 0).rotateZ(Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { power: { value: 1 }, tint: { value: new Color('#ffe194') } },
    vertexShader: 'varying float along; varying vec3 n, v; void main(){ along = position.x / 16.; vec4 q = modelViewMatrix * vec4(position, 1.); v = normalize(-q.xyz); n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * q; }',
    fragmentShader: 'uniform float power; uniform vec3 tint; varying float along; varying vec3 n, v; void main(){ float soft = pow(abs(dot(normalize(n), normalize(v))), 1.6); gl_FragColor = vec4(tint, power * soft * .3 * pow(1. - along, 1.4)); }',
  }));
  beam.position.set(0.3, 0, 0); beam.rotation.set(0, 0.14, -0.145); farmer.torch.add(beam);
  const flare = glow('#ffe9b0', 0.9, 0.9); flare.position.set(0.32, 0, 0); farmer.torch.add(flare);
  const cow = makeCow(); cow.root.scale.setScalar(1.32); scene.add(cow.root); const dog = makeDog(), kennel = makeKennel(); dog.root.scale.setScalar(1.15); scene.add(dog.root, kennel);
  const nests = [makeNest(), makeNest()]; for (const n of nests) { n.glow = glow('#ffe9a8', 1.5, 0.45); n.glow.position.y = 0.25; n.root.add(n.glow); scene.add(n.root); }

  // Rings on the ground: green for hidden, and one that grows as you get noisy
  const disc = (a, b, colour) => { const o = new Mesh(new RingGeometry(a, b, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: colour, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })); o.position.y = 0.05; scene.add(o); return o; };
  const safe = disc(0.86, 1.0, '#8dffce'), noisy = disc(0.88, 1.0, '#ffd27a');

  const sign = (text, colour, px = 112) => { const s = new Sprite(new SpriteMaterial({ map: texture(128, 128, (g) => { g.font = `900 ${px}px ui-rounded, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = '#1a1030'; g.strokeText(text, 64, 68); g.fillStyle = colour; g.fillText(text, 64, 68); }), depthTest: false, transparent: true, fog: false, toneMapped: false })); s.renderOrder = 9; s.visible = false; scene.add(s); return s; };
  const huh = sign('?', '#ffd27a'), gotcha = sign('!', '#ff6a4d'), hm = sign('…', '#c9d3ff'), woof = sign('!', '#ffb84d'), sleep = [0, 1, 2].map(() => sign('z', '#cfe0ff', 96));
  const bolt = new Group(); { const g = new BufferGeometry(), pts = []; let x = 0, y = 24; while (y > 4) { const nx = x + (Math.random() - 0.5) * 3, ny = y - 1.8, w = 0.13 + y * 0.008; pts.push(x - w, y, 0, x + w, y, 0, nx - w, ny, 0, x + w, y, 0, nx + w, ny, 0, nx - w, ny, 0); x = nx; y = ny; } g.setAttribute('position', new Float32BufferAttribute(pts, 3)); bolt.add(new Mesh(g, new MeshBasicMaterial({ color: '#f2f4ff', fog: false, side: DoubleSide, toneMapped: false }))); bolt.visible = false; scene.add(bolt); }

  // ---------- things set out afresh for each raid ----------
  let set = null, here = null, look = LOOKS.yard, shown = '';
  const iceMap = texture(512, 128, (g, w, h) => { const k = g.createLinearGradient(0, 0, w, h); k.addColorStop(0, '#2f8fe0'); k.addColorStop(0.5, '#62c0f7'); k.addColorStop(1, '#2583d6'); g.fillStyle = k; g.beginPath(); g.roundRect(4, 8, w - 8, h - 16, 52); g.fill(); g.strokeStyle = '#ffffff'; g.lineCap = 'round'; for (let i = 0; i < 13; i++) { g.globalAlpha = 0.35 + (i % 3) * 0.2; g.lineWidth = 3 + (i % 3) * 3; const x = 30 + i * 36; g.beginPath(); g.moveTo(x, 90 - (i % 4) * 9); g.lineTo(x + 34, 42 - (i % 3) * 6); g.stroke(); } });
  function dress(s) {
    if (set) { scene.remove(set); set.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.dispose?.(); } }); } set = new Group(); scene.add(set);
    if (shown !== s.place) {
      shown = s.place; look = LOOKS[shown]; if (here) here.group.visible = false; if (!built.has(shown)) built.set(shown, build(shown)); here = built.get(shown); here.group.visible = true; paint(look); grass.visible = Boolean(look.grass); if (look.grass) blade.color.set(look.grass); wind.value = shown === 'storm' ? 2.4 : 1; for (const [k, o] of Object.entries(WEATHER)) o.visible = k === look.weather;
      const u = sky.material.uniforms; u.low.value.set(look.low); u.high.value.set(look.high); u.clouds.value = look.clouds; u.stars.value = look.stars; u.aurora.value = look.aurora; moon.visible = halo.visible = shown !== 'storm'; const [mx, my] = { yard: [-4, 16.5], orchard: [-16, 15], meadow: [2, 16.5], kennel: [9, 17], snow: [10, 17.5], storm: [0, 20] }[shown]; moon.position.set(mx, my, -66); halo.position.copy(moon.position); halo.material.color.set(look.moon);
    }
    s.covers.forEach((k, i) => { const b = makeBush(Math.floor(k * 1e4) + i + 1, shown === 'snow'); b.position.set(spotX(k), 0, 0.82); set.add(b); });
    for (const [a, b] of s.leaves) { const n = 190, o = new InstancedMesh(new PlaneGeometry(0.2, 0.12), new MeshLambertMaterial({ side: DoubleSide }), n), e = new Quaternion(), r = dice(Math.floor(a * 1e5) + 7), axis = new Vector3(); for (let i = 0; i < n; i++) { axis.set(1, r() * 0.5 - 0.25, r() * 0.5 - 0.25).normalize(); m.compose(new Vector3(spotX(a + r() * (b - a)), 0.03 + r() * 0.07, (r() - 0.5) * 1.7), e.setFromAxisAngle(axis, -1.57 + (r() - 0.5) * 0.7).multiply(q.setFromAxisAngle(up.set(0, 0, 1), r() * 6)), new Vector3(1, 1, 1).multiplyScalar(0.8 + r() * 0.6)); o.setMatrixAt(i, m); o.setColorAt(i, c.set(['#ff8a2e', '#e85a2a', '#ffc04a', '#c9402c'][i % 4])); } up.set(0, 1, 0); o.receiveShadow = true; set.add(o); }
    for (const [a, b] of s.ice) { const o = new Mesh(new PlaneGeometry(spotX(b) - spotX(a), 1.75).rotateX(-Math.PI / 2), new MeshLambertMaterial({ map: iceMap, transparent: true, emissive: '#1f6fc0', emissiveIntensity: 0.45 })); o.position.set((spotX(a) + spotX(b)) / 2, 0.045, 0); o.receiveShadow = true; set.add(o); }
    cow.root.visible = Boolean(s.cow); cow.way = 1; cow.root.rotation.y = 0; dog.root.visible = kennel.visible = Boolean(s.dog); if (s.dog) { const x = spotX(s.dog.x); kennel.position.set(x + 0.2, 0, -2.55); dog.root.position.set(x - 0.1, 0, -1.28); dog.root.rotation.y = -0.35; }
    nests.forEach((n, i) => { const e = s.eggs[i]; n.root.visible = Boolean(e); if (e) { n.root.position.set(spotX(e.x), 0, -0.62); n.egg.visible = true; } });
    golden.root.visible = s.gold; hens[0].root.visible = true; loot.root.visible = gold.root.visible = false; farmer.root.visible = shown !== 'storm';
  }

  const view = { pos: new Vector3(-11, 1.2, 4.6), look: new Vector3(-4, 1.1, -0.6), fov: 36 }, want = { pos: new Vector3(), look: new Vector3(), fov: 36 };
  let walk = 0, wide = 1, flash = 0, wasLook = false, shake = 0, hmm = 0, raid = -1, kick = 0;
  function resize(w, h) { renderer.setPixelRatio(Math.min(w < 700 ? 2 : 1.75, devicePixelRatio || 1)); renderer.setSize(w, h, false); wide = w / h; camera.aspect = wide; size.value = h * renderer.getPixelRatio() * 0.045; }
  function frameCamera(v, fx) {
    const tall = wide < 0.95;
    if (v.mode === 'title') { want.pos.set(tall ? -12.6 : -10.8, tall ? 1.7 : 1.2, tall ? 5.2 : 4.6); want.look.set(tall ? -5.2 : -4.6, tall ? 1.3 : 1.75, -0.6); want.fov = tall ? 50 : 40; }
    else if (v.mode === 'over') { want.pos.set(fx - (tall ? 5 : 2.4), tall ? 2.4 : 1.7, tall ? 5.2 : 4.6); want.look.set(fx + (tall ? 1.4 : 0.9), tall ? 1.7 : 1.35, tall ? -0.5 : 0); want.fov = tall ? 52 : 40; }
    else if (tall) { want.pos.set(fx - 6.2, 4.4, 2.0); want.look.set(fx + 6.5, 0.7, -0.75); want.fov = 54; }
    else { const reach = Math.max(11.6, 9.7 / (Math.tan((34 * Math.PI) / 360) * wide)); want.pos.set(-0.2 + fx * 0.2, 3.0 + reach * 0.08, reach); want.look.set(1.1 + fx * 0.09, 2.45, -0.8); want.fov = 34; }
  }

  /** `s` is the game, `v` is where the show has got to: { mode, since, back, escape, cut } */
  function draw(s, v, dt) {
    if (raid !== s.raid || shown !== s.place) { raid = s.raid; dress(s); }
    time.value += dt; const t = time.value, late = v.mode === 'title' ? 0 : clamp(1 - s.dawn / s.night), fx = spotX(Math.min(1.02, s.x)) + (v.escape ?? 0), storm = shown === 'storm'; here.move(t, dt);
    for (const n of v.news) {
      if (n.what === 'crunch') burst(fx, 0.2, 0, ['#ff8a2e', '#e85a2a', '#ffc04a'], 26, 3); if (n.what === 'bark') { woof.at = 0.9; shake = 0.35; } if (n.what === 'hm') hmm = 1; if (n.what === 'egg') { const i = s.eggs.findIndex((e) => e.x === n.x); nests[i].egg.visible = false; burst(spotX(n.x), 0.4, -0.6, ['#fff6d8', '#ffd35c'], 22, 2.4); }
      if (n.what === 'hen') { burst(5.6, 0.6, 0, n.gold ? ['#ffd35c', '#fff2b8'] : ['#ffffff', '#ffe9d0'], 44, 3.4); golden.root.visible = false; } if (n.what === 'phew') burst(fx, 1.5, 0, ['#8dffce', '#ffffff'], 14, 2);
    }
    for (let i = 0; i < BITS; i++) { const b = bits[i]; if (b.left > 0) { b.left -= dt; b.v.y -= dt * 4; b.v.multiplyScalar(1 - dt * 1.2); const a = bit.attributes.position; a.setXYZ(i, a.getX(i) + b.v.x * dt, Math.max(0.04, a.getY(i) + b.v.y * dt), a.getZ(i) + b.v.z * dt); } bit.attributes.life.setX(i, Math.max(0, b.left)); } bit.attributes.position.needsUpdate = bit.attributes.life.needsUpdate = true;

    // Fox: a trot when moving, a low crouch when still
    const speed = v.mode === 'home' ? 1 : s.v, over = v.mode === 'over', sliding = s.ice.some(([a, b]) => s.x > a && s.x < b) && !v.held && speed > 0.15 && v.mode === 'play'; walk += dt * (4 + 9 * speed) * (speed > 0.04 && !sliding ? 1 : 0);
    const go = sliding ? 0.15 : Math.min(1, speed * 1.3), low = v.mode === 'title' ? 0 : 1 - go, scared = over && s.why === 'caught' ? 1 : 0;
    fox.root.position.set(fx, scared * Math.abs(Math.sin(v.since * 9)) * Math.max(0, 0.7 - v.since * 0.8), 0); fox.root.rotation.y = v.back ? Math.PI : 0;
    fox.body.position.y = ease(fox.body.position.y, 0.78 - low * 0.2 + Math.abs(Math.sin(walk)) * 0.05 * go, 14, dt); fox.body.rotation.z = Math.sin(walk * 2) * 0.03 * go + (sliding ? Math.sin(t * 16) * 0.05 - 0.06 : 0);
    fox.head.rotation.z = ease(fox.head.rotation.z, scared ? 0.3 : low * -0.12 + Math.sin(walk * 2) * 0.05 * go, 10, dt); fox.head.rotation.y = v.mode === 'title' ? Math.sin(t * 0.6) * 0.5 : 0;
    fox.ears.forEach((e, i) => { e.rotation.z = ease(e.rotation.z, scared ? 0.7 : low * 0.35 + (Math.sin(t * 3 + i * 2) > 0.96 ? 0.35 : 0), 14, dt); });
    fox.tail.forEach((j, i) => { j.rotation.y = Math.sin(t * (2 + go * 5) - i * 0.8) * (0.16 + go * 0.1); j.rotation.z = scared ? -0.5 : [0.34, -0.1, -0.22][i] * (1 - low * 0.9) + (i ? 0 : 0.06); });
    fox.legs.forEach((l, i) => { const a = walk + (i === 0 || i === 3 ? 0 : Math.PI), back = i > 1; l.hip.rotation.z = Math.sin(a) * 0.62 * go + low * (back ? 0.5 : -0.45); l.knee.rotation.z = Math.max(0, Math.cos(a)) * -0.8 * go + low * (back ? -0.95 : 0.85); });
    loot.root.visible = Boolean(v.back) && !s.gold; gold.root.visible = Boolean(v.back) && s.gold; loot.head.rotation.y = gold.head.rotation.y = Math.sin(t * 14) * 0.5;
    kick -= dt; if (v.mode === 'play' && speed > 0.4 && kick < 0) { kick = 0.09; if (s.leaves.some(([a, b]) => s.x > a && s.x < b)) burst(fx - 0.3, 0.1, (Math.random() - 0.5) * 0.6, ['#ff8a2e', '#e85a2a', '#ffc04a'], 3, 1.8); else if (shown === 'snow') burst(fx - 0.4, 0.05, (Math.random() - 0.5) * 0.5, ['#ffffff'], 2, 1.1); } if (v.back && Math.random() < dt * 14) burst(fx, 1, 0, s.gold ? ['#ffd35c'] : ['#ffffff'], 1, 1);

    // Farmer: his head turns first, then the rest of him
    const turn = -s.beam * Math.PI * 0.985; hmm = Math.max(0, hmm - dt);
    farmer.root.rotation.y = turn + (v.mode === 'title' ? Math.sin(t * 0.5) * 0.12 : 0); farmer.chest.position.y = Math.sin(t * 1.7) * 0.012;
    farmer.head.rotation.y = ease(farmer.head.rotation.y, s.torch === 'warn' ? -1.1 : Math.sin(t * 0.9) * 0.18, 9, dt); farmer.arm.rotation.z = Math.sin(t * 2.1) * 0.02 + (scared ? 0.05 : 0); farmer.root.position.y = scared && !storm ? Math.abs(Math.sin(v.since * 11)) * 0.18 : 0;
    const badge = (o, on, x, y, z, k) => { o.visible = on; if (on) { o.position.set(x, y, z); o.scale.setScalar(k); } }, big = wide < 0.95 ? 1.5 : 1.15;
    badge(huh, s.torch === 'warn' && v.mode === 'play', storm ? fx + 0.6 : farmer.root.position.x, (storm ? 2.3 : 3.2) + Math.sin(t * 18) * 0.06, storm ? 0 : farmer.root.position.z, big); badge(hm, hmm > 0 && v.mode === 'play', farmer.root.position.x, 3.2, farmer.root.position.z, big); badge(gotcha, over && v.since < 1.4, fx + 0.7, 2.3 + Math.min(0.3, v.since * 2), 0, 1.05);

    hens.forEach((h, i) => { const k = t * 0.8 + h.phase, peck = Math.max(0, Math.sin(k * 2.3)); h.head.rotation.z = -peck * 1.1; h.root.position.x = h.home.x + Math.sin(k * 0.6) * 0.25; h.root.rotation.y += Math.sin(k) * 0.006; h.root.visible = !(v.back && i === 0 && !s.gold); h.root.position.y = scared ? Math.abs(Math.sin(t * 13 + i)) * 0.25 : 0; });
    if (golden.root.visible) { golden.head.rotation.z = -Math.max(0, Math.sin(t * 1.9)) * 1.0; shine.material.opacity = 0.6 + Math.sin(t * 4) * 0.2; }
    nests.forEach((n, i) => { if (!n.root.visible) return; const e = s.eggs[i], near = e && !e.got ? clamp(e.held / 0.3) : 0; n.egg.rotation.z = Math.sin(t * 2 + i * 3) * 0.06 + Math.sin(t * 40) * near * 0.14; n.egg.position.y = 0.2 + near * 0.14; n.glow.visible = n.egg.visible; n.glow.material.opacity = 0.35 + Math.sin(t * 3 + i) * 0.12 + near * 0.5; });

    if (s.cow) { const x = spotX(s.cow.x); cow.root.position.set(x, 0, wide < 0.95 ? -1.45 : -1.75); cow.root.rotation.y = ease(cow.root.rotation.y, s.cow.dir > 0 ? 0 : -Math.PI, 3, dt); cow.legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 3.4 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.3; }); cow.head.rotation.z = Math.sin(t * 1.7) * 0.07 - 0.05; cow.body.position.y = Math.abs(Math.sin(t * 3.4)) * 0.03; }
    if (s.dog) { const up = s.dog.awake > 0, k = clamp(s.noise); dog.eyes.visible = up; dog.shut.visible = !up; dog.head.position.y = ease(dog.head.position.y, up ? 0.62 : 0.3 + k * 0.12, 14, dt); dog.head.rotation.z = up ? Math.abs(Math.sin(t * 16)) * 0.35 : -0.15; dog.body.scale.y = 1 + Math.sin(t * 2) * (up ? 0 : 0.035); dog.ears.forEach((e, i) => { e.rotation.x = (i ? 1 : -1) * -(up ? 1.5 : (k > 0.35 + i * 0.3 ? 1.3 : 0)); }); dog.tail.rotation.y = up ? Math.sin(t * 20) * 0.5 : 0; const p0 = dog.root.position; sleep.forEach((z, i) => { const a = (t * 0.45 + i / 3) % 1; badge(z, !up && v.mode !== 'home', p0.x + 0.7 + a * 0.5, 0.95 + a * 1.1, p0.z, (0.28 + a * 0.35) * (1 - k * 0.6)); }); } else sleep.forEach((z) => { z.visible = false; });
    woof.at = Math.max(0, (woof.at ?? 0) - dt); badge(woof, woof.at > 0 && Boolean(s.dog), dog.root.position.x + 0.7, 1.9, dog.root.position.z, big);
    const hid = v.mode === 'play' && s.hidden(); safe.position.x = s.cow ? spotX(s.cow.x) : fx; safe.position.z = s.cow ? -0.55 : 0.4; safe.scale.setScalar(s.cow ? 1.5 : 1.0 + Math.sin(t * 5) * 0.03); safe.material.opacity = ease(safe.material.opacity, hid ? 0.75 : 0, 14, dt);
    const din = v.mode === 'play' ? clamp(s.noise) : 0; noisy.position.x = fx; noisy.scale.setScalar(0.5 + din * 1.5 + Math.sin(t * 24) * din * 0.05); noisy.material.opacity = din > 0.04 ? 0.35 + din * 0.6 : 0; noisy.material.color.set('#ffd27a').lerp(c.set('#ff4a3a'), din * din);

    // Lightning
    const strike = storm && s.torch === 'look' && v.mode !== 'home'; if (strike && !wasLook) { flash = 1; bolt.position.set(-14 + Math.random() * 26, 0, -46); bolt.scale.setScalar(1.2); bolt.rotation.y = Math.random(); } wasLook = strike; flash = strike ? Math.max(0.55, flash - dt * 2) : Math.max(0, flash - dt * 6); const early = storm && s.torch === 'warn' && v.mode === 'play' ? 0.1 + 0.12 * Math.max(0, Math.sin(t * 40)) : 0; bolt.visible = strike && flash > 0.6; sky.material.uniforms.flash.value = flash + early;

    // Night to dawn
    const L = look; sky.material.uniforms.dawn.value = late; hemi.intensity = L.fill + late * 0.9 + flash * 2.4 + early; hemi.color.set(L.sky).lerp(c.set('#ffb48a'), late * late); hemi.groundColor.set(L.under); moonlight.intensity = L.shine + flash * 2.6; moonlight.color.set(L.moon).lerp(c.set('#ffb27a'), late * late); rim.color.set(L.low).lerp(c.set('#ffffff'), 0.45); rim.intensity = 1.1; scene.fog.color.set(L.fog).lerp(c2.set('#d07a5c'), late * late * 0.75).lerp(c2.set('#c9d2ff'), flash * 0.3); halo.material.opacity = 0.6 * (1 - late);

    frameCamera(v, fx); shake = Math.max(0, shake - dt * 1.4);
    const pace = over ? 5 : 2.6; for (const k of ['pos', 'look']) for (const a of ['x', 'y', 'z']) view[k][a] = ease(view[k][a], want[k][a], v.cut ? 1e3 : pace, dt || 0.016); view.fov = ease(view.fov, want.fov, v.cut ? 1e3 : pace, dt || 0.016); v.cut = false;
    camera.position.copy(view.pos); if (shake) camera.position.add(new Vector3((Math.random() - 0.5) * shake * 0.3, (Math.random() - 0.5) * shake * 0.3, 0)); camera.lookAt(view.look); camera.fov = view.fov; camera.updateProjectionMatrix(); renderer.render(scene, camera);
  }
  return { draw, resize, spot: spotX, screen(x, y, z = 0) { const v = new Vector3(x, y, z).project(camera); return { x: ((v.x + 1) / 2) * canvas.clientWidth, y: ((1 - v.y) / 2) * canvas.clientHeight }; }, /** Gets the next place ready while nobody is looking */ prepare(place) { if (!built.has(place)) built.set(place, build(place)); } };
}
