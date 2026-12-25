import * as THREE from "three";
import { items, kinds, byId } from "../data/items.js";
import layout from "../data/layout.json";
import * as shapes from "./targets.js";

/** Scene order follows the page. Values are shape indices used by the shader. */
export const SCENES = ["cloud", "cloth", "face", "terrain", "cloth", "words"];
const SHAPE = { cloud: 0, cloth: 1, face: 2, terrain: 3, words: 4 };
const LANDMARKS = ["bisindo", "notch", "search-by-memory", "wastenet", "lineageflow", "chillmind", "hypermeta", "quran-speech", "sleep", "olist", "silar", "learnify"];
const PEAKS = [["Cikuray", "2,821 m", 0.524, 0.713], ["Guntur", "2,249 m", 0.476, 0.185], ["Papandayan", "2,665 m", 0.179, 0.735], ["Garut", "home", 0.619, 0.403]];
const CAM_Z = 22, FOV = 45;

const vertex = /* glsl */ `
  attribute vec3 aCloth, aFace, aTerrain, aWords, aColor;
  attribute vec2 aRnd;
  attribute float aTone;
  uniform float uTime, uT, uIntro, uPx, uDim, uZoom, uFace, uYawT, uCopy, uQuiet, uWide;
  uniform int uFrom, uTo;
  uniform mat3 uRot;
  uniform vec3 uCenter, uShift, uPointer, uPulseAt, uBlast;
  uniform float uPulse;
  uniform vec2 uFaceAt, uWordsAt, uTilt;
  varying vec3 vColor; varying float vAlpha;

  vec3 shape(int k, out vec3 col, out float alpha, out float size) {
    if (k == 0) {
      col = aColor; alpha = mix(.26, .85, aRnd.y * aRnd.y) * uDim; size = .55 + aRnd.x * aRnd.x * .75;
      // A shell of light travelling outward from the last place visited.
      float shell = distance(position, uPulseAt) - uPulse * 15.;
      float glow = exp(-shell * shell * .45) * (1. - smoothstep(.5, 1.7, uPulse));
      col = mix(col, vec3(1., .95, .8), glow); alpha = min(1., alpha + glow * .6); size *= 1. + glow * .7;
      vec3 p = position + .16 * sin(uTime * .35 + aRnd.x * 40. + vec3(0., 2., 4.));
      return uRot * (p - uCenter) * uZoom * uIntro + uShift;
    }
    if (k == 1) {
      float band = .5 + .5 * sin((aCloth.x + aCloth.y) * .9);
      col = vec3(.45, .53, .92); alpha = .07 + .15 * band * band; size = .5 + band * .75;
      return aCloth + vec3(0., 0., sin(aCloth.x * .35 + uTime * .5) * .7);
    }
    if (k == 2) {
      col = mix(vec3(.45, .62, 1.), vec3(1., .94, .8), smoothstep(.25, .8, aTone));
      alpha = .3 + .7 * aTone; size = .42 + aTone * .5;
      vec3 p = aFace;
      p.xz = mat2(cos(uTilt.x), -sin(uTilt.x), sin(uTilt.x), cos(uTilt.x)) * p.xz;
      return p * uFace + vec3(uFaceAt, 0.);
    }
    if (k == 3) {
      float h = aTerrain.y / 8.5;
      float line = smoothstep(.72, 1., abs(fract(h * 13.) * 2. - 1.));
      col = mix(vec3(.42, .52, .95), vec3(1., .83, .36), smoothstep(.12, .75, h));
      alpha = (.38 + .5 * line + .35 * h) * uQuiet; size = .62 + .5 * line;
      vec3 p = aTerrain;
      p.xz = mat2(cos(uYawT), -sin(uYawT), sin(uYawT), cos(uYawT)) * p.xz;
      float a = .3; p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz;
      return p + vec3(0., -7.6, -5.);
    }
    col = mix(vec3(1., .83, .36), vec3(1., .95, .82), aRnd.x); alpha = .85; size = .62;
    return aWords + vec3(uWordsAt, 0.);
  }

  void main() {
    vec3 ca, cb; float aa, ab, sa, sb;
    vec3 a = shape(uFrom, ca, aa, sa), b = shape(uTo, cb, ab, sb);
    float t = smoothstep(aRnd.x * .45, .55 + aRnd.x * .45, uT);
    vec3 p = mix(a, b, t);
    float lift = sin(t * 3.14159);
    p += lift * 1.6 * sin(aRnd.y * 50. + vec3(0., 2.1, 4.2) + p.yzx * .3);
    vec2 away = p.xy - uPointer.xy;
    float d = length(away);
    p.xy += away / max(d, .01) * uPointer.z * exp(-d * d * .55) * 1.1;
    // uBlast: where the visitor clicked, and seconds since.
    vec2 out2 = p.xy - uBlast.xy;
    float r = length(out2), front = r - uBlast.z * 14.;
    float hit = exp(-front * front * .22) * (1. - smoothstep(.15, 1.4, uBlast.z));
    p.xy += out2 / max(r, .01) * hit * (1. + 2.4 * aRnd.y);
    p.z += hit * 5. * aRnd.x;
    vColor = mix(ca, cb, t);
    vec4 mv = viewMatrix * vec4(p, 1.);
    vec4 clip = projectionMatrix * mv;
    float clear = mix(smoothstep(-.12, .3, clip.y / clip.w), smoothstep(-.25, .08, clip.x / clip.w), uWide);
    float depth = -mv.z;
    vAlpha = mix(aa, ab, t) * smoothstep(1., 6., depth) * (1. - smoothstep(34., 62., depth)) * uIntro;
    vAlpha *= mix(1., mix(.22, 1., clear), uCopy);
    gl_PointSize = max(1.2, mix(sa, sb, t) * uPx * ${CAM_Z}. / depth);
    gl_Position = clip;
  }`;
const fragment = /* glsl */ `
  varying vec3 vColor; varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - .5);
    gl_FragColor = vec4(vColor, vAlpha * (1. - smoothstep(.38, .5, d)));
    #include <colorspace_fragment>
  }`;
const nodeVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aSize, aHot;
  uniform mat3 uRot; uniform vec3 uCenter, uShift; uniform float uZoom, uIntro, uPx, uShow;
  varying vec3 vColor; varying float vAlpha, vHot;
  void main() {
    vec4 mv = viewMatrix * vec4(uRot * (position - uCenter) * uZoom * uIntro + uShift, 1.);
    vColor = aColor; vHot = aHot;
    vAlpha = uShow * uIntro * mix(.18, 1., aHot) * (1. - smoothstep(30., 50., -mv.z));
    gl_PointSize = aSize * uPx * mix(.8, 1.35, smoothstep(.6, 1., aHot)) * ${CAM_Z}. / -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;
const nodeFragment = /* glsl */ `
  varying vec3 vColor; varying float vAlpha, vHot;
  void main() {
    float d = length(gl_PointCoord - .5) * 2.;
    float core = 1. - smoothstep(.4, .47, d);
    float ring = smoothstep(.7, .76, d) * (1. - smoothstep(.88, .96, d)) * .75;
    float a = (core + ring) * vAlpha;
    if (a < .01) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.), core * .25), a);
    #include <colorspace_fragment>
  }`;

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

/** Throws if WebGL is unavailable; the page works without it. */
export function createSpace({ canvas, labels, onHover, onSelect, onBlast, reduced }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 100);
  camera.position.z = CAM_Z;
  const scene = new THREE.Scene();
  const small = window.innerWidth < 760;
  const N = small ? 10000 : 26000;

  const u = {
    uTime: { value: 0 }, uT: { value: 0 }, uIntro: { value: reduced ? 1 : 0 }, uPx: { value: 5 }, uDim: { value: 1 }, uZoom: { value: 1 }, uFace: { value: 1 }, uYawT: { value: 0 }, uCopy: { value: 0 }, uQuiet: { value: 1 }, uWide: { value: 1 },
    uFrom: { value: 0 }, uTo: { value: 1 }, uRot: { value: new THREE.Matrix3() }, uCenter: { value: new THREE.Vector3() }, uShift: { value: new THREE.Vector3() },
    uPointer: { value: new THREE.Vector3(99, 99, 0) }, uFaceAt: { value: new THREE.Vector2() }, uWordsAt: { value: new THREE.Vector2() }, uTilt: { value: new THREE.Vector2() }, uShow: { value: 1 }, uPulseAt: { value: new THREE.Vector3() }, uPulse: { value: 9 }, uBlast: { value: new THREE.Vector3(0, 0, 9) },
  };

  // Particles
  const geo = new THREE.BufferGeometry();
  const c0 = shapes.cloud(N);
  const rnd = Float32Array.from({ length: N * 2 }, Math.random);
  const attr = (name, arr, size) => geo.setAttribute(name, new THREE.BufferAttribute(arr, size));
  attr("position", c0.pos, 3); attr("aColor", c0.col, 3); attr("aRnd", rnd, 2);
  for (const k of ["aCloth", "aFace", "aTerrain", "aWords"]) attr(k, new Float32Array(c0.pos), 3);
  attr("aTone", new Float32Array(N).fill(0.4), 1);
  const material = (vs, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, transparent: true, depthTest: false, depthWrite: false });
  const dots = new THREE.Points(geo, material(vertex, fragment));
  dots.frustumCulled = false;
  scene.add(dots);

  // Items
  const nodeGeo = new THREE.BufferGeometry();
  const col = new THREE.Color();
  nodeGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(items.flatMap((i) => layout[i.id])), 3));
  nodeGeo.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(items.flatMap((i) => col.set(kinds[i.kind].color).toArray())), 3));
  nodeGeo.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(items.map((i) => (i.kind === "cert" ? 2.4 : LANDMARKS.includes(i.id) ? 5.4 : 3.8))), 1));
  const hot = new Float32Array(items.length).fill(0.6);
  nodeGeo.setAttribute("aHot", new THREE.BufferAttribute(hot, 1));
  const nodes = new THREE.Points(nodeGeo, material(nodeVertex, nodeFragment));
  nodes.frustumCulled = false;
  scene.add(nodes);

  // Lines from the query to its matches
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(30), 3));
  const lineMat = new THREE.LineBasicMaterial({ color: "#fff1cf", transparent: true, opacity: 0, depthTest: false });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  lines.frustumCulled = false;
  scene.add(lines);

  // Labels
  const makeLabel = (cls, html) => { const el = document.createElement("div"); el.className = cls; el.append(...html); labels.append(el); return el; };
  const span = (t) => { const s = document.createElement("span"); s.textContent = t; return s; };
  const labelEls = new Map(items.map((i) => [i.id, makeLabel("label", [span(i.title)])]));
  const queryLabel = makeLabel("label label-query", [span("Your search")]);
  const peakEls = PEAKS.map(([name, note]) => makeLabel("label label-peak", [span(name), span(note)]));
  const labelWidths = new Map();
  let peaks = null;

  const st = {
    sceneNow: 0, sceneGoal: 0, progress: 0, yaw: 0.5, pitch: 0.18, yawV: 0, pitchV: 0, zoom: 1, zoomGoal: 1, wheel: 1,
    center: new THREE.Vector3(), centerGoal: new THREE.Vector3(), results: [], query: null, hover: null, selected: null,
    pointer: { x: -1e4, y: -1e4, over: false }, push: 0, explore: false, dragging: false, covered: false, turnTo: null, faceY: 0, movedAt: 0, faceScroll: 0,
  };
  let W = 1, H = 1, halfW = 1, halfH = 1, wide = true, raf = 0, last = 0, start = 0, disposed = false;
  const shift = new THREE.Vector3(), v = new THREE.Vector3(), rot4 = new THREE.Matrix4(), euler = new THREE.Euler();

  let shapesOn = !small, live = !small;
  const buildWords = () => shapes.words(N, wide ? ["hatur nuhun"] : ["hatur", "nuhun"], halfW, halfH).then((p) => { if (!disposed) { geo.attributes.aWords.array.set(p); geo.attributes.aWords.needsUpdate = true; } });

  function resize() {
    const oldW = W;
    W = window.innerWidth; H = window.innerHeight; wide = W >= 900;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.6 : 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    halfH = CAM_Z * Math.tan((FOV * Math.PI) / 360); halfW = halfH * camera.aspect;
    u.uPx.value = renderer.getPixelRatio() * Math.max(4.2, Math.min(6.4, H / 150));
    u.uFace.value = wide ? 1.02 : Math.min(0.72, (halfW * 2) / 17);
    st.faceY = wide ? -0.4 : halfH * 0.42; u.uFaceAt.value.set(wide ? halfW * 0.44 : 0, st.faceY);
    u.uQuiet.value = wide ? 1 : 0.55; u.uWide.value = wide ? 1 : 0;
    u.uWordsAt.value.set(0, halfH * (wide ? 0.3 : 0.45));
    labelWidths.clear();
    if (Math.abs(oldW - W) > 1) {
      geo.attributes.aCloth.array.set(shapes.cloth(N, halfW, halfH)); geo.attributes.aCloth.needsUpdate = true;
      if (shapesOn) buildWords();
    }
    draw(0);
  }

  // Phones build the shapes further down the page a little later, so opening stays light.
  function buildShapes() {
    if (shapesOn && small) return;
    shapesOn = true;
    if (small) buildWords();
    shapes.face(N).then(({ pos, tone }) => {
      geo.attributes.aFace.array.set(pos); geo.attributes.aFace.needsUpdate = true;
      geo.attributes.aTone.array.set(tone); geo.attributes.aTone.needsUpdate = true;
    }).catch(() => {});
    shapes.terrain(N).then(({ pos, place }) => {
      geo.attributes.aTerrain.array.set(pos); geo.attributes.aTerrain.needsUpdate = true;
      peaks = PEAKS.map(([, , a, b]) => new THREE.Vector3(...place(a, b)));
    }).catch(() => {});
  }
  if (!small) buildShapes();

  const toWorld = (p, out) => out.copy(p).sub(u.uCenter.value).applyMatrix3(u.uRot.value).multiplyScalar(u.uZoom.value * u.uIntro.value).add(u.uShift.value);
  const toScreen = (p) => { p.project(camera); return [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H, p.z]; };
  const place = (el, x, y, on) => { if (!on && el.style.opacity === "0") return; el.style.opacity = on; if (on) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
  const itemPos = items.map((i) => new THREE.Vector3(...layout[i.id]));
  const screen = items.map(() => [0, 0, 0]);
  const queryPos = new THREE.Vector3();

  function layoutLabels(cloudness) {
    const boxes = [];
    const visible = cloudness > 0.6 && u.uIntro.value > 0.9;
    const wanted = visible ? [st.hover, st.selected, ...st.results, ...(st.results.length ? [] : LANDMARKS)].filter(Boolean) : [];
    const shown = new Set();
    for (const id of wanted) {
      if (shown.has(id)) continue;
      const i = items.findIndex((x) => x.id === id), el = labelEls.get(id), [x, y, z] = screen[i];
      if (!labelWidths.has(id)) labelWidths.set(id, el.offsetWidth);
      const w = labelWidths.get(id), must = id === st.hover || id === st.selected;
      const box = [x + 16, y - 13, x + 22 + w, y + 13];
      const clash = boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
      const behindCopy = !st.explore && wide && x < W * 0.44;
      const off = z > 1 || x < 8 || x + w > W - 8 || y < 60 || y > H - 24;
      if (off || ((clash || behindCopy || (!st.explore && !wide && !st.results.length)) && !must)) continue;
      if (!st.explore && !wide && y > H * 0.42) continue;
      boxes.push(box); shown.add(id);
      el.classList.toggle("label-strong", must || st.results.includes(id));
      place(el, x + (must || st.results.includes(id) ? 24 : 16), y - 12, 1);
    }
    for (const [id, el] of labelEls) if (!shown.has(id)) place(el, 0, 0, 0);
    if (st.query && visible) { const [x, y] = toScreen(toWorld(queryPos, v)); const clash = boxes.some((b) => x + 10 < b[2] && x + 100 > b[0] && y - 13 < b[3] && y + 13 > b[1]); place(queryLabel, x + 10, y - 12, !clash && (wide || st.explore) ? 1 : 0); } else place(queryLabel, 0, 0, 0);
  }

  function layoutPeaks(amount) {
    peakEls.forEach((el, i) => {
      if (!peaks || amount < 0.75 || !wide) return place(el, 0, 0, 0);
      v.copy(peaks[i]);
      const s = Math.sin(u.uYawT.value), c = Math.cos(u.uYawT.value), x = v.x * c + v.z * s, z = -v.x * s + v.z * c;
      // Same column-major maths as the shader, for the fixed tilt.
      const a = 0.3, y = v.y * Math.cos(a) - z * Math.sin(a), z2 = v.y * Math.sin(a) + z * Math.cos(a);
      const [sx, sy, sz] = toScreen(v.set(x, y - 7.6, z2 - 5));
      place(el, sx, sy - 44, sz < 1 && sx > W * 0.44 && sx < W - 100 ? 1 : 0);
    });
  }

  function draw(dt) {
    const busy = !reduced;
    if (busy) { u.uTime.value += dt; u.uPulse.value += dt; u.uBlast.value.z += dt; }
    st.sceneNow = reduced ? Math.round(st.sceneGoal) : damp(st.sceneNow, st.sceneGoal, 7, dt);
    const s = Math.min(SCENES.length - 1.0001, Math.max(0, st.sceneNow)), i = Math.floor(s);
    u.uFrom.value = SHAPE[SCENES[i]]; u.uTo.value = SHAPE[SCENES[i + 1]]; u.uT.value = s - i < 0.002 ? 0 : s - i > 0.998 ? 1 : s - i;
    if (!reduced && u.uIntro.value < 1) { const t = Math.min(1, (performance.now() - start) / 2400); u.uIntro.value = 1 - (1 - t) ** 4; }

    const cloudness = 1 - smooth(s);
    if (st.turnTo) {
      const d = Math.atan2(Math.sin(st.turnTo.yaw - st.yaw), Math.cos(st.turnTo.yaw - st.yaw));
      st.yaw += d * (1 - Math.exp(-3.2 * dt)); st.pitch = damp(st.pitch, st.turnTo.pitch, 3.2, dt);
    } else if (!st.dragging) {
      st.yaw += st.yawV * dt; st.pitch += st.pitchV * dt;
      st.yawV = damp(st.yawV, busy && !st.hover && !st.selected ? 0.05 : 0, 2.5, dt); st.pitchV = damp(st.pitchV, 0, 3, dt);
    }
    st.pitch = Math.max(-1.3, Math.min(1.3, st.pitch));
    rot4.makeRotationFromEuler(euler.set(st.pitch, st.yaw, 0)); u.uRot.value.setFromMatrix4(rot4);
    st.center.lerp(st.centerGoal, 1 - Math.exp(-3 * dt)); u.uCenter.value.copy(st.center);
    st.zoom = damp(st.zoom, st.zoomGoal * st.wheel, 4, dt); u.uZoom.value = st.zoom * (wide ? 0.88 : 0.6);
    if (st.explore) shift.set(0, wide ? 0 : halfH * 0.18, 0); else shift.set(wide ? halfW * (st.selected ? 0.08 : 0.42) : 0, wide ? 0 : halfH * 0.5, 0);
    if (dt === 0) u.uShift.value.copy(shift); else u.uShift.value.lerp(shift, 1 - Math.exp(-4 * dt));
    u.uDim.value = damp(u.uDim.value, st.results.length || st.selected ? 0.4 : 1, 5, dt);
    u.uShow.value = cloudness;
    // On phones the text sits below the portrait, so the portrait scrolls away with the page.
    if (!wide) u.uFaceAt.value.y = st.faceY + (st.faceScroll / H) * 2 * halfH;
    // Quieten the dots behind left-aligned copy: the introduction and the timeline.
    u.uCopy.value = damp(u.uCopy.value, !st.explore && (cloudness > 0.3 || (wide && s > 2.4 && s < 3.6)) ? 1 : 0, 5, dt || 1);
    u.uYawT.value = -0.35 + st.progress * 0.8;

    const p = st.pointer;
    // The dots close again once the pointer rests.
    st.push = damp(st.push, p.over && performance.now() - st.movedAt < 350 && !st.dragging && !reduced ? 1 : 0, 5, dt);
    const px = ((p.x / W) * 2 - 1) * halfW, py = (1 - (p.y / H) * 2) * halfH;
    u.uPointer.value.set(px, py, st.push * (cloudness > 0.5 ? 0.35 : 1));
    u.uTilt.value.x = damp(u.uTilt.value.x, p.over && !reduced ? (px / halfW) * 0.35 : 0, 3, dt);

    items.forEach((it, k) => {
      const goal = st.results.length || st.selected ? (st.results.includes(it.id) || it.id === st.selected || it.id === st.hover ? 1 : 0.12) : it.id === st.hover ? 1 : 0.6;
      hot[k] = damp(hot[k], goal, 8, dt || 1);
      if (cloudness > 0.3) screen[k] = toScreen(toWorld(itemPos[k], v));
    });
    nodeGeo.attributes.aHot.needsUpdate = true;
    lineMat.opacity = damp(lineMat.opacity, st.query ? 0.55 * cloudness : 0, 5, dt);
    if (st.query) {
      const a = lineGeo.attributes.position; const q = toWorld(queryPos, v).clone();
      for (let k = 0; k < 5; k++) { const id = st.results[k]; const e = id ? toWorld(itemPos[items.findIndex((x) => x.id === id)], v) : q; a.setXYZ(k * 2, q.x, q.y, q.z); a.setXYZ(k * 2 + 1, e.x, e.y, e.z); }
      a.needsUpdate = true;
    }
    layoutLabels(cloudness);
    layoutPeaks(Math.max(0, 1 - Math.abs(s - 3) * 2.2));
    if (live) renderer.render(scene, camera);
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!st.covered) draw(dt);
  }

  const pulse = (at) => { if (!reduced) { u.uPulseAt.value.copy(at); u.uPulse.value = 0; } };

  function aim(ids, zoom) {
    if (!ids.length) { st.centerGoal.set(0, 0, 0); st.zoomGoal = 1; st.turnTo = null; return; }
    const c = new THREE.Vector3();
    ids.forEach((id) => c.add(itemPos[items.findIndex((x) => x.id === id)]));
    c.divideScalar(ids.length);
    st.centerGoal.copy(c); st.zoomGoal = zoom; st.wheel = 1;
    // Turn the space so the target faces the visitor instead of hiding behind its neighbours.
    st.turnTo = { yaw: Math.atan2(-c.x, c.z || 0.01), pitch: Math.max(-0.7, Math.min(0.7, Math.atan2(c.y, Math.hypot(c.x, c.z)) * 0.6)) };
  }

  function pick(x, y, radius = 24) {
    if (st.sceneNow > 0.4) return null;
    let best = null, bd = radius;
    screen.forEach(([sx, sy, sz], i) => { const d = Math.hypot(sx - x, sy - y); if (sz < 1 && d < bd) { bd = d; best = items[i].id; } });
    return best;
  }

  const api = {
    setScene(goal, progress, covered, faceScroll) { if (goal > 0.02 && !shapesOn) buildShapes(); st.faceScroll = faceScroll; st.sceneGoal = goal; st.progress = progress; st.covered = covered; },
    pointer(x, y, over = true) { if (Math.hypot(x - st.pointer.x, y - st.pointer.y) > 1) st.movedAt = performance.now(); st.pointer = { x, y, over }; },
    hover(x, y) { const id = pick(x, y); if (id !== st.hover) { st.hover = id; onHover?.(id ? byId[id] : null); } return id; },
    drag(dx, dy) { st.turnTo = null; st.dragging = true; st.yaw += dx * 0.006; st.pitch += dy * 0.006; st.yawV = dx * 0.25; st.pitchV = dy * 0.25; },
    release() { st.dragging = false; },
    steer(x, y) { st.turnTo = null; st.yawV = x * 1.6; st.pitchV = y * 1.2; },
    click(x, y) { const id = pick(x, y, 30); onSelect?.(id ? byId[id] : null); return id; },
    blast(x, y) { onBlast?.(); if (!reduced) u.uBlast.value.set(((x / W) * 2 - 1) * halfW, (1 - (y / H) * 2) * halfH, 0); },
    zoomBy(f) { st.wheel = Math.max(0.6, Math.min(3.2, st.wheel * f)); },
    setExplore(on) { st.explore = on; if (!on) st.wheel = 1; },
    select(id) { st.selected = id; if (id) { aim([id], 1.75); pulse(itemPos[items.findIndex((x) => x.id === id)]); } else aim(st.results.slice(0, 3), 1.35); },
    showResults(list) {
      st.results = list.map((r) => r.id); st.selected = null; st.query = list.length > 0;
      if (list.length) {
        queryPos.set(0, 0, 0); let t = 0;
        for (const r of list) { const w = r.score ** 3; queryPos.addScaledVector(itemPos[items.findIndex((x) => x.id === r.id)], w); t += w; }
        queryPos.divideScalar(t);
        pulse(queryPos);
      }
      aim(st.results.slice(0, 3), 1.35);
    },
    dispose() { disposed = true; clearTimeout(later); cancelAnimationFrame(raf); window.removeEventListener("resize", resize); labels.replaceChildren(); geo.dispose(); nodeGeo.dispose(); lineGeo.dispose(); renderer.dispose(); },
  };
  window.addEventListener("resize", resize);
  resize();
  let later = 0;
  const begin = () => { if (disposed) return; live = true; start = last = performance.now(); raf = requestAnimationFrame(loop); };
  if (small) {
    // Compile shaders off the main thread where the browser can, then start.
    renderer.compileAsync(scene, camera).then(begin, begin);
    later = setTimeout(() => { if (!shapesOn) buildShapes(); }, 5000);
  } else begin();
  return api;
}
