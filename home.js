/* This module runs in the page and, on supporting installed browsers, its worker.
   A published reader never carries a local IP, a Wi-Fi credential or a family key. */
self.LaunchpadHome=(()=>{
 'use strict';
 const scope=new URL('./',self.location.href).href;
 const encoder=new TextEncoder(),decoder=new TextDecoder();
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
 const join=(...parts)=>{
   const a=new Uint8Array(parts.reduce((n,b)=>n+b.byteLength,0));
   let i=0;for(const b of parts){a.set(new Uint8Array(b.buffer||b,b.byteOffset||0,b.byteLength),i);i+=b.byteLength}return a
 };
 const prefix='Launchpad/browser/1/';
 const labels=(what,more=new Uint8Array())=>join(encoder.encode(prefix+what),more);
 function homeAddress(host){
   const octets=String(host||'').trim().split('.');
   if(octets.length!==4||octets.some(s=>!/^(0|[1-9]\d{0,2})$/.test(s)||+s>255))throw Error('address');
   const [a,b]=octets.map(Number);
   if(!(a===10||a===172&&b>=16&&b<=31||a===192&&b===168))throw Error('address');
   return octets.join('.')
 }
 async function transact(mode,op){
   const db=await new Promise((ok,fail)=>{
     const req=indexedDB.open('launchpad-reader@'+scope,1);
     req.onupgradeneeded=()=>req.result.createObjectStore('keys');
     req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error)
   });
   try{return await new Promise((ok,fail)=>{
     const tx=db.transaction('keys',mode);
     const reply=op(tx.objectStore('keys'),tx);
     tx.oncomplete=()=>ok(reply?.result);tx.onabort=()=>fail(tx.error||Error('stopped'))
   })}finally{db.close()}
 }
 const get=name=>transact('readonly',store=>store.get(name));
 const put=(name,value)=>transact('readwrite',store=>store.put(value,name));
 const erase=()=>transact('readwrite',store=>store.clear());
 async function save(previous,config,record){
   await transact('readwrite',(store,tx)=>{
     const r=store.get(previous?'link':'connecting');
     r.onsuccess=()=>{
       if(previous?r.result?.revision!==previous.revision:r.result!==config.id){tx.abort();return}
       store.delete('connecting');store.put(config,'link');if(record)store.put(record,'shelf')
     }
   })
 }
 async function open(key,bytes,context){
   const packet=new Uint8Array(bytes);
   return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:packet.subarray(0,12),additionalData:context},key,packet.subarray(12)))
 }
 async function seal(key,raw,context){
   const iv=random(12);
   return join(iv,await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:context},key,raw))
 }
 async function session(master,envelope){
   const keys=await open(master,envelope.wrapped,labels('hello',envelope.challenge));
   if(keys.length!==64)throw Error('key');
   const key=part=>crypto.subtle.importKey('raw',part,'AES-GCM',false,['encrypt','decrypt']);
   return {transport:await key(keys.subarray(0,32)),local:await key(keys.subarray(32))}
 }
 async function saved(master){
   const row=await get('shelf');if(!row)return null;
   const {local}=await session(master,row.envelope);
   return JSON.parse(decoder.decode(await open(local,row.bytes,labels('cache'))))
 }
 async function connect(host,master,id){
   const url='http://'+homeAddress(host)+':8770/lp/';
   async function send(path,bytes){
     const controller=new AbortController();
     const timer=setTimeout(()=>controller.abort(),path==='hello'?15000:35000);
     try{
       const r=await fetch(url+path,{method:'POST',body:bytes,mode:'cors',credentials:'omit',redirect:'error',
         cache:'no-store',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/octet-stream'},
         targetAddressSpace:'local',signal:controller.signal});
       if(!r.ok)throw Error(r.status===403?'refused':'network');
       return new Uint8Array(await r.arrayBuffer())
     }finally{clearTimeout(timer)}
   }
   const challenge=random(16),envelope={challenge,wrapped:await send('hello',challenge)};
   let keys;
   try{keys=await session(master,envelope)}catch{throw Error('family')}
   async function exchange(message){
     const request=await seal(keys.transport,encoder.encode(JSON.stringify({...message,id,ts:Math.floor(Date.now()/1000)})),labels('request'));
     return open(keys.transport,await send('sync',request),labels('reply',request.subarray(0,12)))
   }
   return {exchange,envelope,local:keys.local}
 }
 function asBytes(url){
   const str=atob(url.slice(url.indexOf(',')+1)),out=new Uint8Array(str.length);
   for(let i=0;i<out.length;i++)out[i]=str.charCodeAt(i);return out
 }
 function encoded(data,mime){
   let raw='';
   for(let i=0;i<data.length;i+=16384)raw+=String.fromCharCode(...data.subarray(i,i+16384));
   return 'data:'+mime+';base64,'+btoa(raw)
 }
 const digest=async bytes=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
 async function materialize(manifest,old,version,exchange,onStep){
   const found=new Map(),requests=new Map();
   if(old){
     const files=[...old.stories.map(s=>s.url),...Object.values(old.pictures||{}),...Object.values(old.sounds||{})];
     for(const url of files)if(url)found.set(await digest(asBytes(url)),url)
   }
   function add(obj,attr,mime){
     const key=obj[attr];
     if(!/^[a-f0-9]{64}$/.test(key))throw Error('media');
     if(found.has(key)){obj[attr]=found.get(key);return}
     if(!requests.has(key))requests.set(key,[]);
     requests.get(key).push(raw=>{obj[attr]=encoded(raw,mime)})
   }
   for(const story of manifest.stories){
     if(!story.approved||story.pages.length!==story.marks.length||story.frames.length!==story.pages.length)throw Error('story');
     for(const ref of [...story.frames,story.front].filter(Boolean)){
       if(!manifest.pictures?.[ref.split(':')[0]])throw Error('picture')
     }
     add(story,'url','audio/mpeg')
   }
   for(const name of Object.keys(manifest.sounds||{}))add(manifest.sounds,name,'audio/mpeg');
   for(const name of Object.keys(manifest.pictures||{}))add(manifest.pictures,name,'image/webp');
   const todo=Array.from(requests.keys());let done=0;
   async function worker(){
     while(todo.length){
       const key=todo.pop(),bytes=await exchange({op:'media',version,key});
       if(await digest(bytes)!==key)throw Error('integrity');
       for(const assign of requests.get(key))assign(bytes);
       onStep?.(++done,requests.size)
     }
   }
   await Promise.all([worker(),worker(),worker()]);
   delete manifest.format;return manifest
 }
 async function pull(master,base,host,onStep){
   const previous=await get('link');
   if(previous?.paused&&!host)return null;
   if(!previous&&!host)return null;
   const address=homeAddress(host||previous.host);
   // Keep the same device ID on retry if Wi-Fi drops during the first download.
   const id=previous?.id||await get('connecting')||hex(random(16));
   if(!previous)await put('connecting',id);
   const {exchange,envelope,local}=await connect(address,master,id);
   const existing=previous?.version||'';
   const response=await exchange({op:'shelf',version:existing});
   const version=decoder.decode(response.subarray(0,64));
   if(!/^[a-f0-9]{64}$/.test(version))throw Error('version');
   const link={host:address,id,version,at:Date.now(),revision:hex(random(12))};
   if(response.length===64){
     if(version!==existing)throw Error('unexpected');
     await save(previous,link);return {link}
   }
   const body=response.subarray(64);
   if(await digest(body)!==version)throw Error('catalog');
   const earlier=base||((await saved(master))?.pack);
   const pack=await materialize(JSON.parse(decoder.decode(body)),earlier,version,exchange,onStep);
   const bytes=await seal(local,encoder.encode(JSON.stringify({version,pack})),labels('cache'));
   // Commit the complete encrypted replacement and its receipt ID in one transaction.
   await save(previous,link,{envelope,bytes});
   try{await exchange({op:'shelf',version})}catch{} // Report again on the next poll if interrupted.
   return {link,pack}
 }
 function sync(...args){
   return self.navigator?.locks?.request?navigator.locks.request('launchpad-sync@'+scope,()=>pull(...args)):pull(...args)
 }
 return {get,put,erase,homeAddress,saved,sync}
})();
