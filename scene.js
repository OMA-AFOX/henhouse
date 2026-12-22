// Draws the farmyard. It only reads the game's state and never changes it.
import {
  NeutralToneMapping, AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, Color, ConeGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, HemisphereLight, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Points, Quaternion, Scene, ShaderMaterial, SphereGeometry, SpotLight, Sprite, SpriteMaterial, Vector3, WebGLRenderer,
} from './vendor/three.js';
import { PAINT, dice } from './kit.js';
import { makeBarrow, makeBush, makeCoop, makeFarmer, makeFence, makeFox, makeHen, makePumpkin, makeTree } from './models.js';

const START = -7.2, END = 5.0; // where the fox begins and where the hens are
const ease = (now, to, speed, dt) => now + (to - now) * (1 - Math.exp(-speed * dt));
const spotX = (p) => START + (END - START) * p;

export function makeScene(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true;
  const scene = new Scene(), camera = new PerspectiveCamera(36, 1, 0.1, 140), time = { value: 0 };
  scene.fog = new Fog('#1c2752', 24, 70);

  // ---------- sky: night fades to dawn as time runs out ----------
  const sky = new Mesh(new SphereGeometry(90, 24, 16), new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, uniforms: { dawn: { value: 0 }, time },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float dawn, time; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.7))) * 43758.5); }
      void main(){
        float y = clamp(d.y * 1.5, 0., 1.);
        vec3 night = mix(vec3(.1, .13, .34), vec3(.012, .018, .07), pow(y, .55)), day = mix(vec3(1., .5, .26), vec3(.2, .2, .46), pow(y, .5));
        vec3 c = mix(night, day, dawn * dawn);
        vec3 g = floor(d * 130.); float s = h(g); vec3 f = fract(d * 130.) - .5;
        c += step(.9965, s) * smoothstep(.45, 0., length(f)) * (.6 + .4 * sin(time * 2. + s * 900.)) * (1. - dawn) * smoothstep(.02, .3, d.y) * vec3(1., .95, .85) * 1.4;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(sky);

  const glowMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new CanvasTexture(c); })();
  const glow = (colour, size, opacity = 1) => { const s = new Sprite(new SpriteMaterial({ map: glowMap, color: colour, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false })); s.scale.setScalar(size); return s; };

  const moon = new Mesh(new SphereGeometry(3.4, 24, 16), new MeshBasicMaterial({ color: '#fff3d6', fog: false })); moon.position.set(-3, 20.5, -66);
  const halo = glow('#aebcff', 34, 0.55); halo.position.copy(moon.position);
  scene.add(moon, halo);

  // ---------- light ----------
  const hemi = new HemisphereLight('#7f92e8', '#2a3a40', 0.72), moonlight = new DirectionalLight('#b9c8ff', 1.35);
  moonlight.position.set(-9, 13, 8); moonlight.castShadow = true; moonlight.shadow.mapSize.set(1024, 1024); moonlight.shadow.bias = -0.002; moonlight.shadow.normalBias = 0.04;
  Object.assign(moonlight.shadow.camera, { left: -14, right: 14, top: 9, bottom: -7, near: 1, far: 40 });
  scene.add(hemi, moonlight);

  // ---------- ground ----------
  const rnd = dice(11), bump = (x, z) => Math.sin(x * 0.31 + 1) * Math.cos(z * 0.27) + Math.sin(x * 0.13 - z * 0.21) * 1.4;
  const height = (x, z) => { const away = Math.max(0, Math.max(-z - 4.5, z - 4) / 9); return bump(x, z) * Math.min(1, away) * (1 + away * 0.55) + (z < -6 ? (-z - 6) * 0.055 : 0); };
  const land = new PlaneGeometry(150, 84, 100, 60).rotateX(-Math.PI / 2).translate(6, 0, -22), p = land.attributes.position, tones = [], c = new Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (rnd() - 0.5), z = p.getZ(i) + (rnd() - 0.5) * 0.8; p.setX(i, x); p.setZ(i, z); p.setY(i, height(x, z));
    const path = Math.abs(z - Math.sin(x * 0.4) * 0.25) < 1.05 && x > -20; c.set(path ? '#8a7350' : rnd() > 0.5 ? '#3f7a4b' : '#366d45').multiplyScalar(0.88 + rnd() * 0.24); tones.push(c.r, c.g, c.b);
  }
  land.setAttribute('color', new Float32BufferAttribute(tones, 3)); land.computeVertexNormals();
  const ground = new Mesh(land, PAINT); ground.receiveShadow = true; scene.add(ground);

  // Grass, all drawn in one go and swayed by the graphics card
  const blade = new MeshLambertMaterial({ color: '#5d9c56', side: DoubleSide });
  blade.onBeforeCompile = (s) => { s.uniforms.time = time; s.vertexShader = `uniform float time;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 at = instanceMatrix * vec4(0., 0., 0., 1.); transformed.x += position.y * position.y * 1.6 * sin(time * 1.7 + at.x * .6 + at.z * .9);'); };
  const grass = new InstancedMesh(new ConeGeometry(0.035, 0.36, 3).translate(0, 0.18, 0), blade, 2600), m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0);
  for (let i = 0; i < 2600; i++) {
    let x, z; do { x = -22 + rnd() * 40; z = -9 + rnd() * 14; } while (Math.abs(z) < 1.15 || (x > 6.8 && z > -4 && z < 1.2));
    const s = 0.6 + rnd() * 1.1; m.compose(new Vector3(x, height(x, z) - 0.02, z), q.setFromAxisAngle(up, rnd() * 6), new Vector3(s, s * (0.7 + rnd() * 0.7), s)); grass.setMatrixAt(i, m);
  }
  grass.receiveShadow = true; scene.add(grass);

  // ---------- scenery ----------
  const put = (o, x, z, turn = 0, y = height(x, z)) => { o.position.set(x, y, z); o.rotation.y = turn; scene.add(o); return o; };
  const lit = new MeshBasicMaterial({ color: '#ffc76b' });
  put(makeCoop(lit), 9.0, -2.0, 0, 0);
  const warm = new PointLight('#ffb35c', 14, 7, 1.8); warm.position.set(6.9, 1.5, -1.2); scene.add(warm);
  put(makeFence(16.5), -12, -3.4, 0, 0);
  for (let i = 0; i < 44; i++) { const x = -30 + rnd() * 66, z = -8 - rnd() * 24; if (Math.hypot(x - 9, z + 9) > 4) put(makeTree(i + 3), x, z, 0).scale.setScalar(0.9 + rnd() * 0.7); }
  [[-15.5, -1.4], [-17, 2.6], [-19, -3], [14.6, 0.6], [16, -4], [17.5, 2]].forEach(([x, z], i) => put(makeTree(90 + i), x, z).scale.setScalar(1.2));
  put(makeBarrow(), 3.4, -2.6, 0.5, 0); put(makePumpkin(1.3), 1.6, -2.5, 0, 0); put(makePumpkin(0.9), 2.1, -2.2, 1, 0); put(makePumpkin(1.05), 11.5, 0.2, 0, 0);
  const barn = put(makeCoop(lit), -9, -19, 0.35); barn.scale.setScalar(2.3);
  const hens = ['#f7f1e4', '#c98a52', '#8c4b32'].map((colour, i) => { const h = makeHen(colour); put(h.root, 7.3 + i * 0.75, [0.55, 0.1, 0.75][i], Math.PI * (0.7 + i * 0.6), 0); return { ...h, home: h.root.position.clone(), phase: i * 2.1 }; });

  const flies = 46, fly = new BufferGeometry(), at = [];
  for (let i = 0; i < flies; i++) at.push(-13 + rnd() * 26, 0.4 + rnd() * 2.1, -5.5 + rnd() * 8.5);
  fly.setAttribute('position', new Float32BufferAttribute(at, 3));
  const fireflies = new Points(fly, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { time, size: { value: 60 } },
    vertexShader: 'uniform float time, size; varying float k; void main(){ vec3 q = position; float s = q.x * 7.; q += vec3(sin(time * .5 + s), sin(time * .7 + s * 2.) * .35, cos(time * .4 + s)) * .6; k = pow(max(0., sin(time * 1.1 + s * 3.)), 3.); vec4 v = modelViewMatrix * vec4(q, 1.); gl_PointSize = size / -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'varying float k; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .92, .45, smoothstep(.5, 0., d) * k); }',
  }));
  scene.add(fireflies);

  // ---------- the cast ----------
  const fox = makeFox(), farmer = makeFarmer(), loot = makeHen('#f7f1e4');
  scene.add(fox.root, farmer.root); farmer.root.position.set(5.9, 0, -1.55);
  loot.root.position.set(-0.05, 0.2, 0); loot.root.visible = false; fox.body.add(loot.root);
  fox.root.traverse((o) => { o.frustumCulled = false; });
  const lamp = new SpotLight('#ffe2a0', 620, 26, 0.3, 0.55, 1.5); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.003; lamp.shadow.normalBias = 0.03;
  farmer.torch.add(lamp, lamp.target); lamp.position.set(0.3, 0, 0); lamp.target.position.set(9, -1.3, -1.35);
  const beam = new Mesh(new ConeGeometry(4.3, 16, 28, 1, true).translate(0, -8, 0).rotateZ(Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { power: { value: 1 } },
    vertexShader: 'varying float along; varying vec3 n, v; void main(){ along = position.x / 16.; vec4 q = modelViewMatrix * vec4(position, 1.); v = normalize(-q.xyz); n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * q; }',
    fragmentShader: 'uniform float power; varying float along; varying vec3 n, v; void main(){ float soft = pow(abs(dot(normalize(n), normalize(v))), 1.6); gl_FragColor = vec4(1., .88, .58, power * soft * .26 * pow(1. - along, 1.5)); }',
  }));
  beam.position.set(0.3, 0, 0); beam.rotation.set(0, 0.14, -0.145); farmer.torch.add(beam);
  const flare = glow('#ffe9b0', 0.9, 0.9); flare.position.set(0.32, 0, 0); farmer.torch.add(flare);

  const sign = (text, colour) => { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'); g.font = '900 112px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.strokeStyle = '#1a1030'; g.strokeText(text, 64, 68); g.fillStyle = colour; g.fillText(text, 64, 68); const s = new Sprite(new SpriteMaterial({ map: new CanvasTexture(k), depthTest: false, transparent: true, fog: false, toneMapped: false })); s.renderOrder = 9; s.visible = false; scene.add(s); return s; };
  const huh = sign('?', '#ffd27a'), gotcha = sign('!', '#ff6a4d');

  let bushes = [];
  const view = { pos: new Vector3(-11, 1.2, 4.6), look: new Vector3(-4, 1.1, -0.6), fov: 36 }, want = { pos: new Vector3(), look: new Vector3(), fov: 36 };
  let walk = 0, wide = 1;

  function resize(w, h) {
    renderer.setPixelRatio(Math.min(w < 700 ? 2 : 1.75, devicePixelRatio || 1)); renderer.setSize(w, h, false);
    wide = w / h; camera.aspect = wide; fireflies.material.uniforms.size.value = h * 0.09;
  }

  function frameCamera(s, fx) {
    const tall = wide < 0.95;
    if (s.mode === 'title') { want.pos.set(tall ? -12.6 : -10.8, tall ? 1.7 : 1.2, tall ? 5.2 : 4.6); want.look.set(tall ? -5.2 : -4.6, tall ? 1.3 : 1.75, -0.6); want.fov = tall ? 50 : 40; }
    else if (s.mode === 'caught') { want.pos.set(fx - (tall ? 5 : 2.4), tall ? 2.4 : 1.7, tall ? 5.2 : 4.6); want.look.set(fx + (tall ? 1.4 : 0.9), tall ? 1.7 : 1.35, tall ? -0.5 : 0); want.fov = tall ? 52 : 40; }
    else if (tall) { want.pos.set(fx - 6.4, 4.3, 2.0); want.look.set(fx + 6.5, 0.7, -0.75); want.fov = 54; }
    else { const reach = Math.max(12.5, 9.1 / (Math.tan((34 * Math.PI) / 360) * wide)); want.pos.set(-0.2 + fx * 0.16, 3.1 + reach * 0.08, reach); want.look.set(1.35 + fx * 0.05, 2.75, -0.8); want.fov = 34; }
  }

  function draw(s, dt) {
    time.value += dt; const t = time.value, late = Math.min(1, Math.max(0, 1 - s.dawn / s.night)), fx = spotX(Math.min(1, s.x)) + (s.escape ?? 0);

    // Fox: a trot when moving, a low crouch when still
    walk += dt * (4 + 9 * s.v) * (s.v > 0.04 ? 1 : 0);
    const go = Math.min(1, s.v * 1.3), low = s.mode === 'title' ? 0 : 1 - go, scared = s.mode === 'caught' ? 1 : 0;
    fox.root.position.set(fx, scared * Math.abs(Math.sin(s.since * 9)) * Math.max(0, 0.7 - s.since * 0.8), 0); fox.root.rotation.y = s.back ? Math.PI : 0;
    fox.body.position.y = ease(fox.body.position.y, 0.78 - low * 0.2 + Math.abs(Math.sin(walk)) * 0.05 * go, 14, dt); fox.body.rotation.z = Math.sin(walk * 2) * 0.03 * go;
    fox.head.rotation.z = ease(fox.head.rotation.z, scared ? 0.3 : low * -0.12 + Math.sin(walk * 2) * 0.05 * go, 10, dt); fox.head.rotation.y = s.mode === 'title' ? Math.sin(t * 0.6) * 0.5 : 0;
    fox.ears.forEach((e, i) => { e.rotation.z = ease(e.rotation.z, scared ? 0.7 : low * 0.35 + (Math.sin(t * 3 + i * 2) > 0.96 ? 0.35 : 0), 14, dt); });
    fox.tail.forEach((j, i) => { j.rotation.y = Math.sin(t * (2 + go * 5) - i * 0.8) * (0.16 + go * 0.1); j.rotation.z = scared ? -0.5 : [0.34, -0.1, -0.22][i] * (1 - low * 0.9) + (i ? 0 : 0.06); });
    fox.legs.forEach((l, i) => { const a = walk + (i === 0 || i === 3 ? 0 : Math.PI), back = i > 1; l.hip.rotation.z = Math.sin(a) * 0.62 * go + low * (back ? 0.5 : -0.45); l.knee.rotation.z = Math.max(0, Math.cos(a)) * -0.8 * go + low * (back ? -0.95 : 0.85); });
    loot.root.visible = Boolean(s.back); loot.head.rotation.y = Math.sin(t * 14) * 0.5;

    // Farmer: his head turns first, then the rest of him
    const turn = -s.beam * Math.PI * 0.985, breathe = Math.sin(t * 1.7) * 0.012;
    farmer.root.rotation.y = turn + (s.mode === 'title' ? Math.sin(t * 0.5) * 0.12 : 0); farmer.chest.position.y = breathe;
    farmer.head.rotation.y = ease(farmer.head.rotation.y, s.torch === 'warn' ? -1.1 : Math.sin(t * 0.9) * 0.18, 9, dt);
    farmer.arm.rotation.z = Math.sin(t * 2.1) * 0.02 + (scared ? 0.05 : 0); farmer.root.position.y = scared ? Math.abs(Math.sin(s.since * 11)) * 0.18 : 0;
    huh.visible = s.torch === 'warn' && s.mode === 'play'; if (huh.visible) { huh.position.set(farmer.root.position.x, 3.05 + Math.sin(t * 18) * 0.06, farmer.root.position.z); huh.scale.setScalar(wide < 0.95 ? 1.5 : 1.1); }
    gotcha.visible = s.mode === 'caught' && s.since < 1.4; if (gotcha.visible) { gotcha.position.set(fx + 0.7, 2.15 + Math.min(0.3, s.since * 2), 0); gotcha.scale.setScalar(1); }

    hens.forEach((h, i) => { const k = t * 0.8 + h.phase, peck = Math.max(0, Math.sin(k * 2.3)); h.head.rotation.z = -peck * 1.1; h.root.position.x = h.home.x + Math.sin(k * 0.6) * 0.25; h.root.rotation.y += Math.sin(k) * 0.006; h.root.visible = !(s.back && i === 0); if (scared) h.root.position.y = Math.abs(Math.sin(t * 13 + i)) * 0.25; else h.root.position.y = 0; });

    if (bushes.key !== s.bushes) { bushes.forEach((b) => scene.remove(b)); bushes = s.bushes.map((b, i) => put(makeBush(Math.floor(b * 1e4) + i + 1), spotX(b), 0.78, 0, 0)); bushes.key = s.bushes; }

    // Dawn
    sky.material.uniforms.dawn.value = late; hemi.intensity = 0.72 + late * 1.1; hemi.color.set('#7f92e8').lerp(c.set('#ffb48a'), late * late); moonlight.color.set('#b9c8ff').lerp(c.set('#ffb27a'), late * late); scene.fog.color.set('#1c2752').lerp(c.set('#c0694f'), late * late * 0.8);
    moon.material.opacity = 1; halo.material.opacity = 0.55 * (1 - late);

    frameCamera(s, fx);
    const pace = s.mode === 'caught' ? 5 : 2.6; for (const k of ['pos', 'look']) for (const a of ['x', 'y', 'z']) view[k][a] = ease(view[k][a], want[k][a], s.cut ? 1e3 : pace, dt); view.fov = ease(view.fov, want.fov, s.cut ? 1e3 : pace, dt); s.cut = false;
    camera.position.copy(view.pos); camera.lookAt(view.look); if (Math.abs(camera.fov - view.fov) > 0.01) camera.fov = view.fov; camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  return { draw, resize };
}
