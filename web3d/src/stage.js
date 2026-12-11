// The parts every 3D level shares: the renderer (WebGPU, or WebGL 2 when that is all there is),
// the picture quality (with the same High / Medium / Low levels as Level 1, remembered between
// levels), the post effects, resizing, and the frame loop that steps down quality on a slow phone.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { createPipeline, pixelRatioFor, useWebGL, QUALITY, QUALITY_ORDER } from './render.js';
import { upgradeTextures } from './textures.js';

export const params = new URLSearchParams(location.search);
export const $ = (id) => document.getElementById(id);
export const coarse = matchMedia('(pointer: coarse)').matches;

export async function createStage({ canvas, fov = 45, near = 0.1, far = 160, exposure = 1.3, onQuality = () => {}, onResize = () => {} }) {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: useWebGL(params) });
  const fallBack = () => {
    if (params.has('webgl')) return;
    params.set('webgl', '1');
    location.replace(`${location.pathname}?${params}`);
  };
  renderer.onDeviceLost = fallBack;
  await renderer.init();
  if (renderer.backend.isWebGPUBackend) {
    renderer.backend.device?.addEventListener?.('uncapturederror', (e) => {
      console.warn('WebGPU error, switching to WebGL 2:', e.error?.message);
      fallBack();
    });
  }
  const gpuName = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, near, far);

  const stage = { renderer, scene, camera, gpuName, W: 1, H: 1, quality: null, qName: null, post: null, pixelRatio: 1, fallBack };

  function resize() {
    stage.W = window.innerWidth; stage.H = window.innerHeight;
    renderer.setSize(stage.W, stage.H, false);
    camera.aspect = stage.W / stage.H;
    camera.updateProjectionMatrix();
    onResize(stage);
  }
  window.addEventListener('resize', resize);
  stage.resize = resize;

  let qName = params.get('q');
  if (!QUALITY[qName]) {
    try { qName = localStorage.getItem('odyssey-quality'); } catch { qName = null; }
  }
  if (!QUALITY[qName]) qName = params.has('low') ? 'low' : coarse ? 'medium' : 'high';
  stage.applyQuality = (name, remember = false) => {
    stage.qName = name;
    const q = stage.quality = QUALITY[name];
    if (remember) { try { localStorage.setItem('odyssey-quality', name); } catch { /* fine */ } }
    stage.post?.dispose();
    stage.post = null;
    if (q.post) {
      try { stage.post = createPipeline(renderer, scene, camera, q.samples, q.ao, q.dof); } catch (err) { console.warn('No post effects:', err.message); }
    }
    stage.pixelRatio = pixelRatioFor(q);
    renderer.setPixelRatio(stage.pixelRatio);
    onQuality(q, name);
    resize();
    return q.label;
  };
  stage.nextQuality = () => stage.applyQuality(QUALITY_ORDER[(QUALITY_ORDER.indexOf(stage.qName) + 1) % QUALITY_ORDER.length], true);
  stage.applyQuality(qName);

  // The frame loop: update(dt, t) moves things, then the picture is drawn. If the phone struggles,
  // draw fewer pixels, then drop a quality level.
  stage.run = (update, { busy = () => true } = {}) => {
    let last = performance.now(), t = 0, slow = 0, frames = 0, checkT = 0, gpuErrors = 0;
    renderer.setAnimationLoop((now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      update(dt, t);
      if (t > 3) upgradeTextures(3);     // sharpen the surfaces a little at a time
      try {
        if (stage.post) stage.post.render(); else renderer.render(scene, camera);
      } catch (err) {
        console.error(err);
        if (renderer.backend.isWebGPUBackend && ++gpuErrors > 2) fallBack();
      }
      frames++; checkT += dt;
      if (dt > 0.024) slow++;
      if (checkT > 3) {
        if (slow / frames > 0.4 && busy()) {
          if (stage.pixelRatio > 1) {
            stage.pixelRatio = Math.max(1, stage.pixelRatio - 0.25);
            renderer.setPixelRatio(stage.pixelRatio);
            resize();
          } else if (stage.qName !== 'low' && !params.has('q')) {
            stage.applyQuality(QUALITY_ORDER[QUALITY_ORDER.indexOf(stage.qName) + 1]);
          }
        }
        slow = frames = checkT = 0;
      }
    });
  };
  return stage;
}

// Full screen on the first tap on a phone (like Legend of Octo), and a ⛶ button to toggle it.
export function fullScreen(button) {
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req && button) button.hidden = true;
  if (button) {
    button.onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else if (req) req.call(el);
    };
  }
  return () => {
    if (!req || document.fullscreenElement || !coarse) return;
    Promise.resolve(req.call(el)).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  };
}

// What happened earlier in the day (Level 1's time, Level 12's bout), for Appa's questions.
export function loadMemory() {
  try { return JSON.parse(sessionStorage.getItem('odyssey-memory')) || {}; } catch { return {}; }
}
export function saveMemory(more) {
  const m = { ...loadMemory(), ...more };
  try { sessionStorage.setItem('odyssey-memory', JSON.stringify(m)); } catch { /* fine */ }
  return m;
}

// Where a point in the world shows on the screen, in CSS pixels.
const tmp = new THREE.Vector3();
export function screenOf(camera, W, H, x, y, z) {
  tmp.set(x, y, z).project(camera);
  return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, on: tmp.z < 1 && Math.abs(tmp.x) <= 1 && Math.abs(tmp.y) <= 1 };
}
