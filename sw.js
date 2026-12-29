// The game files on this site are locked. This helper unlocks them on your own device while you play, after you sign in.
const DB=()=>new Promise((ok,no)=>{const r=indexedDB.open('ats-lock',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
const get=async k=>{const d=await DB();return new Promise((ok,no)=>{const q=d.transaction('k').objectStore('k').get(k);q.onsuccess=()=>{ok(q.result);d.close();};q.onerror=()=>no(q.error);});};
let mem=null,at=0;const ROOT=new URL('./',self.location.href).href,GAME=ROOT+'g/',CN='ats-files-1';
const T={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',json:'application/json',webp:'image/webp',png:'image/png',jpg:'image/jpeg',glb:'model/gltf-binary',mp3:'audio/mpeg',txt:'text/plain; charset=utf-8',woff2:'font/woff2'};
async function state(fresh){if(mem&&!fresh&&Date.now()-at<6e5)return mem;const[key,man]=await Promise.all([get('key'),get('man')]);at=Date.now();return mem=key&&man?{key,man}:null;}
const open=async(key,b)=>crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12));
async function locked(name){let c=null;try{c=await caches.open(CN);const h=await c.match(ROOT+'d/'+name);if(h)return h.arrayBuffer();}catch(e){}
 let r;for(let i=0;i<3;i++){try{r=await fetch(ROOT+'d/'+name);if(r.ok)break;}catch(e){if(i===2)throw e;}await new Promise(k=>setTimeout(k,500*(i+1)));}if(!r||!r.ok)return null;const b=await r.arrayBuffer();if(c)try{await c.put(ROOT+'d/'+name,new Response(b));}catch(e){}return b;}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='refresh')e.waitUntil((async()=>{const s=await state(true);try{const c=await caches.open(CN),keep=new Set(Object.values(s?s.man:{}));for(const q of await c.keys())if(!keep.has(q.url.split('/').pop()))await c.delete(q);}catch(x){}e.ports[0]&&e.ports[0].postMessage(!!s);})());});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),h=u.origin+u.pathname;if(e.request.method!=='GET'||!h.startsWith(GAME))return;
 e.respondWith((async()=>{const s=await state();if(!s)return e.request.mode==='navigate'?Response.redirect(ROOT,302):new Response('locked',{status:403});
  let p=decodeURIComponent(h.slice(GAME.length));if(!p||p.endsWith('/'))p+='index.html';const n=s.man[p];if(!n)return new Response('not found',{status:404});
  const b=await locked(n);if(!b)return new Response('missing',{status:502});let d;try{d=await open(s.key,b);}catch(x){return e.request.mode==='navigate'?Response.redirect(ROOT,302):new Response('locked',{status:403});}
  const H={'content-type':T[p.split('.').pop().toLowerCase()]||'application/octet-stream','cache-control':'no-store'},R=/^bytes=(\d+)-(\d*)$/.exec(e.request.headers.get('range')||'');
  if(R){const a=+R[1],z=R[2]?Math.min(+R[2],d.byteLength-1):d.byteLength-1;return new Response(d.slice(a,z+1),{status:206,headers:{...H,'content-range':`bytes ${a}-${z}/${d.byteLength}`}});}
  return new Response(d,{headers:H});})());});
