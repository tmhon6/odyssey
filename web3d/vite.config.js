import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { gameVersion } from './version.mjs';

// Which build this is: the commit, and when it was built. Every page checks version.json (never
// cached) when it opens and when it comes back to the front, and if a newer build is out it loads
// itself again from a fresh address, so no device keeps playing an old version.
const sha = () => { try { return execSync('git rev-parse --short HEAD').toString().trim(); } catch { return 'dev'; } };
const BUILD = (process.env.GITHUB_SHA || '').slice(0, 7) || sha();
const BUILT_AT = new Date().toISOString();
const VERSION = gameVersion();   // e.g. 0.1.7, see version.mjs and release.json
const FRESH = `(function(){var B=${JSON.stringify(BUILD)},A=${JSON.stringify(BUILT_AT)},V=${JSON.stringify(VERSION)};window.ODYSSEY_BUILD={version:V,build:B,at:A};
function check(){fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(v){
if(!v||!v.build||v.build===B)return;var k='odyssey-fresh-'+v.build;try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1')}catch(e){}
var u=new URL(location.href);u.searchParams.set('v',v.build);location.replace(u.toString())}).catch(function(){})}
check();document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});
document.addEventListener('DOMContentLoaded',function(){var d=new Date(A);var t='Version '+V+' ('+B+') \u00b7 '+d.toLocaleDateString(undefined,{month:'short',day:'numeric'})+' '+d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
var stamp=function(){document.querySelectorAll('.copy').forEach(function(c){if(!c.querySelector('.ver')){var s=document.createElement('span');s.className='ver';s.style.cssText='display:block;opacity:.6;font-size:11px;margin-top:2px';s.textContent=t;c.appendChild(s)}})};stamp();setTimeout(stamp,1500)})})();`;
const fresh = {
  name: 'odyssey-fresh',
  transformIndexHtml: (html) => html.replace('<head>', `<head>\n  <meta http-equiv="Cache-Control" content="no-cache" />\n  <script>${FRESH}</script>`),
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: VERSION, build: BUILD, at: BUILT_AT }) }); },
};

// base './' so the build works from any folder, e.g. tmhon6.github.io/odyssey/3d/
// Each level is its own page: index.html is Level 1, then level2.html ... level18.html.
export default defineConfig({
  base: './',
  plugins: [fresh],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      // every levelN.html next to index.html is its own page
      input: Object.fromEntries([
        ['main', 'index.html'],
        ...readdirSync(import.meta.dirname).filter((f) => /^level\d+\.html$/.test(f)).map((f) => [f.replace('.html', ''), f]),
      ].map(([k, f]) => [k, resolve(import.meta.dirname, f)])),
    },
  },
});
