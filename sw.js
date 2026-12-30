const base=self.registration.scope, enc=new TextEncoder();
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
async function getKey(id){
 const c=id&&await clients.get(id);
 if(!c)return null;
 return new Promise(resolve=>{
 const m=new MessageChannel();m.port1.onmessage=e=>resolve(e.data);
 c.postMessage("key",[m.port2]);setTimeout(()=>resolve(null),2000);
 });
}
self.addEventListener("fetch",e=>{
 if(!e.request.url.startsWith(base))return;
 const name=decodeURIComponent(e.request.url.slice(base.length).split('?')[0]);
 if(!/^(goods|materials)\//.test(name))return;
 e.respondWith((async()=>{
 let k=await getKey(e.clientId);
 if(!k && e.request.mode==='navigate'){
 for(const c of await clients.matchAll({type:'window'})){
 if(c.url.split(/[?#]/)[0]===base && c.frameType==='top-level' && (k=await getKey(c.id)))break;
 }}
 if(!k)return new Response('请先登录',{status:401});
 const path=enc.encode(name);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',path)),x=>x.toString(16).padStart(2,'0')).join('');
 const r=await fetch(base+'data/'+hash+'.bin',{cache:'no-cache'});
 if(!r.ok)return r;
 const bytes=new Uint8Array(await r.arrayBuffer());
 const buf=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:path},k,bytes.slice(12));
 const type=name.endsWith('.js')?'application/javascript':name.endsWith('.csv')?'text/csv':'text/html';
 let stream=new Response(buf).body.pipeThrough(new DecompressionStream('gzip'));
 if(type==='text/html'){
 let html=await new Response(stream).text();
 stream=html.replace(/<html[^>]*>/i,h=>h+'<script src="../bridge.js"></script>');
 }
 return new Response(stream,{headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'}});
 })());
});


