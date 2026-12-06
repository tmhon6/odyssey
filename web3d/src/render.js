// How the picture is made. One golden-morning atmosphere drives everything: the sky dome, the haze
// that distant things melt into, and the soft sky light inside the rooms all use the same colours, so
// the world sits together. A low warm sun throws long shadows and pools of light through the windows;
// inside, the rooms are lit mostly by that sun and a few warm lamps, so there are real darks.
// The picture then gets bloom on bright light only, a film-like grade (cool shadows, warm highlights,
// a little more contrast and colour) and ACES tone mapping.
// Ideas from golden-line (MIT, © StarKnightt): one shared atmosphere for sky, fog and environment light,
// HDR light with ACES tone mapping, bloom only on real light, a soft sun with a wide halo.
// The code here is our own.
import * as THREE from 'three/webgpu';
import {
  pass, uniform, vec2, vec3, vec4, float, mix, smoothstep, pow, max, dot, normalize, exp, length,
  positionLocal, positionWorld, positionWorldDirection, cameraPosition, screenUV, texture, output, Fn,
  mrt, normalView, builtinAOContext, luminance, time, hash, screenCoordinate, floor,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';

// The way the sunlight travels: low in the morning sky, behind the house and a little to the left,
// so it pours in through the back windows and lays long patches across the floors.
export const SUN_DIR = new THREE.Vector3(0.22, -0.52, 1).normalize();
export const LAYER_SHADOW_ONLY = 1;                                       // casts shadows, never drawn

// Quality levels. Phones start at "medium" and drop to "low" by themselves if frames are slow.
// `ao` is the size of the ambient-occlusion pass (0 = off): the soft darkening where things meet.
// `leaves` is how full the trees are. `lamps` is how many lamps really light the room around them.
export const QUALITY = {
  high: { label: 'High', ratio: 2, post: true, samples: 4, shadow: 4096, motes: 1, ao: 1, leaves: 1, lamps: 6, dof: true },
  // Phones: no ambient occlusion or lens blur, which turn speckly at phone resolutions.
  medium: { label: 'Medium', ratio: 1.5, post: true, samples: 4, shadow: 2048, motes: 1, ao: 0, leaves: 0.7, lamps: 3, dof: false },
  low: { label: 'Low', ratio: 1, post: false, samples: 0, shadow: 1024, motes: 0, ao: 0, leaves: 0.45, lamps: 0 },
};
export const QUALITY_ORDER = ['high', 'medium', 'low'];

// -- the atmosphere ---------------------------------------------------------------------------
// sRGB colours, turned to linear by THREE.Color.
const C = (h) => new THREE.Color(h);
const ATMOS = {
  zenith: C('#2f63b4'),          // a deep, clear blue overhead
  mid: C('#86b2e0'),
  horizonSun: C('#ffd3a0'),      // the horizon under the sun: warm gold
  horizonAway: C('#d7d9dc'),     // the other way: pale and cool
  glow: C('#ffc27a'),            // the glare round a low sun
  hazeSun: C('#eec596'),
  hazeAway: C('#c9c6c0'),
  cloudLit: C('#fff4e4'),
  cloudShade: C('#9fa9c2'),
  ground: C('#6d5a3e'),          // light thrown up by the sunny ground (for the environment light)
  sun: C('#ffc68a'),
};
const col = (c) => vec3(c.r, c.g, c.b);
const toSun = () => vec3(-SUN_DIR.x, -SUN_DIR.y, -SUN_DIR.z);
const sunFlat = () => normalize(vec2(-SUN_DIR.x, -SUN_DIR.z));

// A small tiling noise picture (three layers in r, g, b) for the clouds.
let noiseTex = null;
function cloudNoise() {
  if (noiseTex) return noiseTex;
  const N = 256;
  const data = new Uint8Array(N * N * 4);
  let s = 1234567;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const layer = (cells) => {
    const g = Array.from({ length: cells * cells }, rnd);
    const at = (x, y) => g[((y % cells) + cells) % cells * cells + (((x % cells) + cells) % cells)];
    return (u, v) => {
      let sum = 0, amp = 0.5, norm = 0, c = 1;
      for (let o = 0; o < 4; o++) {
        const x = u * cells * c, y = v * cells * c;
        const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
        const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
        const a = at(xi, yi), b = at(xi + 1, yi), cc = at(xi, yi + 1), d = at(xi + 1, yi + 1);
        sum += (a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy) * amp;
        norm += amp; amp *= 0.5; c *= 2;
      }
      return sum / norm;
    };
  };
  const L = [layer(4), layer(8), layer(16)];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      for (let k = 0; k < 3; k++) data[i + k] = Math.round(L[k](x / N, y / N) * 255);
      data[i + 3] = 255;
    }
  }
  noiseTex = new THREE.DataTexture(data, N, N);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.minFilter = THREE.LinearMipmapLinearFilter;
  noiseTex.generateMipmaps = true;
  noiseTex.needsUpdate = true;
  return noiseTex;
}

// The colour of the air looking along rd: what far-off things fade into.
const hazeColor = Fn(([rd]) => {
  const flat = normalize(rd.xz.add(vec2(1e-5, 0)));
  const side = pow(max(dot(flat, sunFlat()), 0), 3);
  const base = mix(col(ATMOS.hazeAway), col(ATMOS.hazeSun), side).toVar();
  const mu = max(dot(rd, toSun()), 0);
  base.addAssign(col(ATMOS.glow).mul(pow(mu, 8).mul(0.25).add(pow(mu, 48).mul(0.4))));
  return base;
});

// Sky light toward a direction. `disc` draws the sun, `ground` paints the lower half as sunny land
// (for the environment light).
function makeSky({ disc, clouds, ground }) {
  const noise = texture(cloudNoise());
  const density = (p) => noise.sample(p).r.mul(0.62).add(noise.sample(p.mul(2.9).add(vec2(0.31, 0.77))).g.mul(0.28))
    .add(noise.sample(p.mul(8.3)).b.mul(0.1));
  return Fn(([dirIn]) => {
    const rd = normalize(dirIn).toVar();
    const up = max(rd.y, 0).toVar();
    const flat = normalize(rd.xz.add(vec2(1e-5, 0)));
    const side = pow(max(dot(flat, sunFlat()).mul(0.5).add(0.5), 0), 3).toVar();
    const horizon = mix(col(ATMOS.horizonAway), col(ATMOS.horizonSun), side);
    const c = mix(horizon, col(ATMOS.mid), smoothstep(0.0, 0.25, up)).toVar();
    c.assign(mix(c, col(ATMOS.zenith), smoothstep(0.1, 0.85, up)));
    const mu = max(dot(rd, toSun()), 0).toVar();
    c.addAssign(col(ATMOS.glow).mul(pow(mu, 5).mul(0.22).add(pow(mu, 30).mul(0.45)).add(pow(mu, 260).mul(1.2))));
    c.addAssign(col(ATMOS.glow).mul(exp(up.mul(-12)).mul(side).mul(0.2)));

    if (clouds) {
      // Fair-weather clouds: shape from the noise, lit by comparing the density a step toward the sun.
      const proj = rd.xz.div(up.add(0.12)).toVar();
      const drift = vec2(time.mul(0.0011), time.mul(0.0004));
      const p = proj.mul(0.085).add(drift).toVar();
      const d0 = density(p).toVar();
      const d1 = density(p.add(sunFlat().mul(0.014)));
      const body = smoothstep(0.49, 0.66, d0).toVar();
      const lit = d0.sub(d1).mul(7).add(0.5).clamp(0, 1);
      const thin = body.mul(body.oneMinus()).mul(4);
      const cloud = mix(col(ATMOS.cloudShade), col(ATMOS.cloudLit), lit).toVar();
      cloud.addAssign(col(ATMOS.glow).mul(pow(mu, 8).mul(thin).mul(1.6).add(pow(mu, 3).mul(0.12))));
      c.assign(mix(c, cloud, body.mul(smoothstep(0.015, 0.2, up)).mul(0.9)));
    }

    // Meet the haze exactly at the horizon, so land and sky never show a seam.
    c.assign(mix(hazeColor(rd), c, smoothstep(0.0, 0.08, up)));
    if (ground) c.assign(mix(c, col(ATMOS.ground), smoothstep(0.0, 0.2, rd.y.negate())));

    if (disc) {
      // No hard disc: a white-hot core melting into a wide halo, the way a lens sees a low sun.
      const ang = length(rd.sub(toSun())).toVar();
      const core = exp(ang.mul(ang).mul(-1 / (0.012 * 0.012))).mul(30);
      const halo = exp(ang.mul(-1 / 0.022)).mul(2.4).add(exp(ang.mul(-1 / 0.09)).mul(0.4));
      c.addAssign(col(ATMOS.sun).mul(core.add(halo)));
    }
    return c;
  });
}

export function createSky(scene, renderer) {
  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  mat.colorNode = makeSky({ disc: true, clouds: true, ground: false })(positionLocal);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(110, 48, 24), mat);
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  scene.add(dome);
  scene.background = ATMOS.horizonAway.clone();

  // Haze: nothing for the first stretch, so the house keeps its full contrast, then the air
  // thickens toward the colour of the sky behind (warm toward the sun, cool away from it).
  scene.fogNode = Fn(() => {
    const v = positionWorld.sub(cameraPosition).toVar();
    const dist = length(v).toVar();
    const rd = v.div(max(dist, 1e-4));
    const depth = max(dist.sub(40), 0).mul(0.0055);
    const T = exp(vec3(0.85, 1.0, 1.2).mul(depth).negate()).toVar();
    // A thin sunlit air even across the house, so the far side of a room is a little softer and
    // paler than the near side: painters' aerial perspective, and it makes the rooms feel deep.
    const near = max(dist.sub(10), 0).mul(0.005).min(0.07);
    T.mulAssign(near.oneMinus());
    return vec4(output.rgb.mul(T).add(hazeColor(rd).mul(T.oneMinus())), output.a);
  })();

  // The same sky, blurred, lights everything softly and gives the reflections.
  try {
    const envScene = new THREE.Scene();
    envScene.backgroundNode = makeSky({ disc: false, clouds: true, ground: true })(positionWorldDirection);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromScene(envScene, 0, 0.1, 50, { size: 128 });
    scene.environment = target.texture;
    scene.environmentIntensity = 0.62;
  } catch (err) {
    console.warn('No sky light:', err.message);
  }
  return dome;
}

export function createLights(scene) {
  // Soft light from the sky (cool) and back up from the floor (warm): enough that kids can see into
  // every corner, while the sun still makes clear shadows.
  const hemi = new THREE.HemisphereLight('#cddaf2', '#8f6a44', 0.56);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(ATMOS.sun, 8.2);
  sun.castShadow = true;
  sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 80;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2.5;
  sun.shadow.camera.layers.enable(LAYER_SHADOW_ONLY);
  scene.add(sun, sun.target);
  // A faint warm light from where we stand, so faces are never lost in the dark.
  const fill = new THREE.DirectionalLight('#ffe6cc', 0.38);
  scene.add(fill, fill.target);
  return {
    sun, hemi, fill,
    follow(x, y, z = 0) {
      sun.target.position.set(x, y, z);
      sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, -40);
      fill.target.position.set(x, y, z - 2);
      fill.position.set(x - 3, y + 6, z + 14);
    },
    setShadowSize(n) {
      if (sun.shadow.mapSize.x === n) return;
      sun.shadow.mapSize.set(n, n);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    },
  };
}

// The post effects, aiming for a filmed, painterly look rather than a flat game picture:
// ambient occlusion in corners and under things; a lens that keeps Minu sharp and lets the near and
// far parts of the house melt softly; a wide warm glow round bright light (like halation on film);
// then the grade: a gentle S-curve, cool shadows and warm highlights, a little more colour, a soft
// oval vignette. (No film grain: on a phone it just looks noisy.) (The tone mapping comes after this, in the renderer.)
// iPhones and iPads draw with WebGL 2: Safari's WebGPU is new and still trips over some of
// the effects here. (An iPad says it is a Mac; it gives itself away by having a touch screen.)
export const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Safari on a Mac also gets WebGL 2: its WebGPU drew some scenes (the night rooms) as a blank screen.
export const IS_SAFARI = /Safari\//.test(navigator.userAgent) && !/Chrome|Chromium|CriOS|FxiOS|Edg\//.test(navigator.userAgent);
export const useWebGL = (params) => params.has('webgl') || ((IS_IOS || IS_SAFARI) && !params.has('webgpu'));

// The pixel ratio to draw at: the quality's, but never more than about 2.2 million pixels in
// all. A big tablet screen at 1.5x is three times that, which runs an iPad out of memory.
export function pixelRatioFor(q) {
  const area = Math.max(1, window.innerWidth * window.innerHeight);
  return Math.max(0.75, Math.min(window.devicePixelRatio || 1, q.ratio, Math.sqrt(2.2e6 / area)));
}

export function createPipeline(renderer, scene, camera, samples, aoScale = 0, depthOfField = false) {
  const pipeline = new THREE.RenderPipeline(renderer);
  const scenePass = pass(scene, camera, { samples });
  if (aoScale > 0) {
    // A quick pass for depth and facing, then the occlusion, which only dims the soft sky
    // light (never the sun), as in real life.
    const pre = pass(scene, camera);
    pre.setMRT(mrt({ output: normalView }));
    const aoPass = ao(pre.getTextureNode('depth'), pre.getTextureNode(), camera);
    aoPass.resolutionScale = aoScale;
    aoPass.radius.value = 0.7;
    aoPass.distanceExponent.value = 1.5;
    aoPass.scale.value = 1.3;
    aoPass.samples.value = aoScale < 1 ? 12 : 16;
    scenePass.contextNode = builtinAOContext(aoPass.getTextureNode().sample(screenUV).r);
  }
  let color = scenePass.getTextureNode('output');
  // A soft blur on what is far from the focus (Minu), like a real lens: it gives the rooms depth.
  const focus = uniform(12), range = uniform(6);
  if (depthOfField) color = dof(color, scenePass.getViewZNode(), focus, range, uniform(1.15));
  const glow = bloom(color, 0.26, 0.7, 1.3);
  const grade = Fn(() => {
    // the glow is a little warmer than the light it comes from, as on film
    const lit = color.add(glow.mul(vec3(1.12, 0.97, 0.8))).rgb;
    // an S-curve around middle grey, in linear light: richer darks, the highlights rolled softly
    const mid = float(0.18);
    const c = pow(max(lit.div(mid), 0), vec3(1.07)).mul(mid).toVar();
    // split toning: shadows lean blue-teal, highlights lean warm gold
    const l = luminance(c);
    const shadowTint = vec3(0.95, 0.99, 1.07), highTint = vec3(1.06, 1.0, 0.9);
    const k = smoothstep(0.02, 0.6, l);
    c.assign(c.mul(mix(shadowTint, highTint, k)));
    // a touch more colour in the middle tones
    c.assign(mix(vec3(luminance(c)), c, 1.14));
    // an oval vignette that only darkens the far corners
    const d = screenUV.sub(0.5).mul(vec2(1.0, 1.25));
    const v = float(1).sub(smoothstep(0.32, 0.9, length(d)).mul(0.3));
    return max(c.mul(v), 0);
  });
  pipeline.outputNode = vec4(grade(), float(1));
  return {
    pipeline, render: () => pipeline.render(), dispose: () => pipeline.dispose?.(),
    // how far the camera is from what it looks at
    setFocus(d) { focus.value = d; range.value = Math.max(4.5, d * 0.55); },
  };
}
