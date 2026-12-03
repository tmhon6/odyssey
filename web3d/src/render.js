// How the picture is made: a golden morning sky that also lights the scene, one warm sun with soft
// shadows, then bloom on the bright light only, a gentle warm grade and a vignette.
// Ideas from golden-line (MIT, © StarKnightt): HDR light with ACES tone mapping, bloom only on real
// light, and the sky doubling as the environment light. The code here is our own.
import * as THREE from 'three/webgpu';
import {
  pass, uniform, vec3, vec4, float, mix, smoothstep, pow, max, dot, normalize, positionLocal, positionWorldDirection, screenUV, length,
  mrt, normalView, builtinAOContext, luminance,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';

// Toward the sun: low in the morning sky, behind the house and to the left, so it shines in the windows.
export const SUN_DIR = new THREE.Vector3(0.18, -0.7, 1).normalize();   // the way the light travels
export const LAYER_SHADOW_ONLY = 1;                                       // casts shadows, never drawn

// Quality levels. Phones start at "medium" and drop to "low" by themselves if frames are slow.
// `ao` is the size of the ambient-occlusion pass (0 = off): the soft darkening where things meet.
// `leaves` is how full the trees are.
export const QUALITY = {
  high: { label: 'High', ratio: 2, post: true, samples: 4, shadow: 2048, motes: 1, ao: 1, leaves: 1 },
  medium: { label: 'Medium', ratio: 1.5, post: true, samples: 4, shadow: 1024, motes: 1, ao: 0.5, leaves: 0.7 },
  low: { label: 'Low', ratio: 1, post: false, samples: 0, shadow: 1024, motes: 0, ao: 0, leaves: 0.45 },
};
export const QUALITY_ORDER = ['high', 'medium', 'low'];

const SKY = {
  zenith: new THREE.Color('#5d9be3'),
  horizon: new THREE.Color('#ffd9a8'),
  glow: new THREE.Color('#fff1c4'),
  below: new THREE.Color('#c8a27a'),
};

// Sky colour for a direction: blue overhead, peach at the horizon, a warm glow round the sun.
function skyNode(dirNode) {
  const d = normalize(dirNode);
  const toSun = vec3(-SUN_DIR.x, -SUN_DIR.y, -SUN_DIR.z);
  const up = max(d.y, 0);
  const base = mix(vec3(SKY.horizon.r, SKY.horizon.g, SKY.horizon.b), vec3(SKY.zenith.r, SKY.zenith.g, SKY.zenith.b), pow(up, 0.55));
  const ground = vec3(SKY.below.r, SKY.below.g, SKY.below.b);
  const withGround = mix(ground, base, smoothstep(-0.12, 0.02, d.y));
  const s = max(dot(d, toSun), 0);
  const glow = vec3(SKY.glow.r, SKY.glow.g, SKY.glow.b);
  return withGround.add(glow.mul(pow(s, 6).mul(0.55).add(pow(s, 300).mul(6))));
}

export function createSky(scene, renderer) {
  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  mat.colorNode = skyNode(positionLocal);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(110, 32, 16), mat);
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  scene.add(dome);
  scene.background = SKY.horizon.clone();
  scene.fog = new THREE.Fog(new THREE.Color('#ead5b8'), 38, 150);

  // The same sky, blurred, lights everything a little and gives soft reflections.
  try {
    const envScene = new THREE.Scene();
    envScene.backgroundNode = skyNode(positionWorldDirection);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromScene(envScene, 0, 0.1, 50, { size: 128 });
    scene.environment = target.texture;
    scene.environmentIntensity = 0.32;
  } catch (err) {
    console.warn('No sky light:', err.message);
  }
  return dome;
}

export function createLights(scene) {
  const hemi = new THREE.HemisphereLight('#ffeedd', '#8a6448', 0.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffc98a', 4.6);
  sun.castShadow = true;
  sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  sun.shadow.camera.layers.enable(LAYER_SHADOW_ONLY);
  scene.add(sun, sun.target);
  // A soft warm light from where we stand, so faces in the open rooms are never in the dark.
  const fill = new THREE.DirectionalLight('#ffe2c0', 0.55);
  scene.add(fill, fill.target);
  return {
    sun, hemi, fill,
    follow(x, y, z = 0) {
      sun.target.position.set(x, y, z);
      sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, -30);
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

// The post effects: ambient occlusion in the corners and under things, bloom on light brighter
// than white, a gentle warm grade and a soft vignette.
export function createPipeline(renderer, scene, camera, samples, aoScale = 0) {
  const pipeline = new THREE.RenderPipeline(renderer);
  const scenePass = pass(scene, camera, { samples });
  let aoPass = null;
  if (aoScale > 0) {
    // A quick pass for depth and facing, then the occlusion, which only dims the soft sky
    // light (never the sun), as it would in real life.
    const pre = pass(scene, camera);
    pre.setMRT(mrt({ output: normalView }));
    aoPass = ao(pre.getTextureNode('depth'), pre.getTextureNode(), camera);
    aoPass.resolutionScale = aoScale;
    aoPass.radius.value = 0.6;
    aoPass.distanceExponent.value = 1.4;
    aoPass.scale.value = 1.15;
    aoPass.samples.value = aoScale < 1 ? 12 : 16;
    scenePass.contextNode = builtinAOContext(aoPass.getTextureNode().sample(screenUV).r);
  }
  const color = scenePass.getTextureNode('output');
  const glow = bloom(color, 0.28, 0.5, 1.05);
  const warmth = uniform(new THREE.Vector3(1.05, 1.0, 0.9));
  const lit = color.add(glow).rgb;
  // a touch less colour than the raw render, like film
  const graded = mix(vec3(luminance(lit)), lit, 0.9).mul(warmth);
  const r = length(screenUV.sub(0.5)).mul(1.35);
  const vignette = float(1).sub(pow(r, 2.6).mul(0.35));
  pipeline.outputNode = vec4(graded.mul(vignette), float(1));
  return { pipeline, render: () => pipeline.render(), dispose: () => pipeline.dispose?.() };
}
