(()=>{
 'use strict';
 const el=id=>document.getElementById(id);
 const bookFile='./local-family-v1';
 const scope=new URL('./',location.href).href;
 const menu=el('installMenu'),form=el('unlock'),txt=new TextEncoder();
 const bookCache='lp-books-'+scope;
 let installed=false, prompt=null, opening=false, ready=false, currentFile=null;
 el('pickFile').onclick=()=>el('bundle').click();
 el('bundle').onchange=()=>{
   const file=el('bundle').files[0];if(!file)return;
   currentFile=file;el('chosen').textContent=file.name;
   el('entryStatus').textContent=''
 };
 async function localFile(){
   if(currentFile)return currentFile;
   let copy=null;
   try{copy=await (await caches.open(bookCache)).match(bookFile)}catch{}
   if(copy)return copy.blob();
   throw Error('file')
 }
 async function part(file,kind){
   const header=new Uint8Array(await file.slice(0,12).arrayBuffer());
   if(new TextDecoder().decode(header.slice(0,8))!=='LPAD0001'||header.length!==12)throw Error('file');
   const end=12+new DataView(header.buffer).getUint32(8,true);
   if(end<40||end+28>file.size||file.size>250000000)throw Error('file');
   return kind==='apk'?file.slice(end):file.slice(12,end)
 }
 window.updateAppearance();
 const registering='serviceWorker' in navigator?navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).catch(()=>null):Promise.resolve(null);
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;el('installNow').hidden=false});
 addEventListener('appinstalled',()=>{installed=true;el('installNow').hidden=true;updateStatus()});
 el('installNow').onclick=async()=>{if(prompt){await prompt.prompt();prompt=null;el('installNow').hidden=true}};
 function updateStatus(){
   el('readyState').textContent=(installed?'Installed. ':'')+(ready?'Library saved for offline reading.':'The library opens online. Allow site storage for offline reading.')
 }
 window.launchpadDownloads=()=>{updateStatus();menu.showModal()};
 el('exitMenu').onclick=()=>menu.close();
 menu.onclose=()=>{el('appKey').value='';el('packageStatus').textContent=''};
 // Remember only a non-exportable reader key, never the family code or the APK key.
 async function stored(op,value){
   const db=await new Promise((resolve,reject)=>{
     const r=indexedDB.open('launchpad-reader@'+scope,1);
     r.onupgradeneeded=()=>r.result.createObjectStore('keys');
     r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
   });
   try{return await new Promise((resolve,reject)=>{
     const tx=db.transaction('keys',op==='get'?'readonly':'readwrite');
     const table=tx.objectStore('keys');
     const req=op==='put'?table.put(value,'reader'):op==='get'?table.get('reader'):table.delete('reader');
     tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error)
   })}finally{db.close()}
 }
 el('forgetReader').onclick=async()=>{
   try{
     window.stopHomeSync?.();
     await LaunchpadHome.erase();
     await caches.delete(bookCache);
     if(navigator.serviceWorker)(await navigator.serviceWorker.getRegistration())?.periodicSync?.unregister('launchpad-home').catch(()=>{})
   }catch{el('packageStatus').textContent='Clear this site’s storage in the browser to remove the saved key.';return}
   location.replace(scope)
 };
 async function derive(input,kind){
   const code=input.value.replace(/[-\s]/g,'').toLowerCase();
   if(!/^[0-9a-f]{32}$/.test(code)){input.focus();throw Error('code')}
   const raw=Uint8Array.from(code.match(/../g),byte=>parseInt(byte,16));
   const master=await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveKey']);
   return crypto.subtle.deriveKey({name:'HKDF',salt:txt.encode('Launchpad/1'),hash:'SHA-256',info:txt.encode(kind)},master,{name:'AES-GCM',length:256},false,['decrypt'])
 }
 async function openPayload(response,key,kind){
   const bytes=new Uint8Array(await response.arrayBuffer());
   if(bytes.length<30)throw Error('network');
   try{return await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:txt.encode(kind)},key,bytes.subarray(12))}
   catch{throw Error('code')}
 }
 function message(e){
   if(e.message==='cache')return 'The saved shelf could not open. Reopen Launchpad in this browser profile and use your original family code.';
   return e.message==='code'?'Check the family code and try again.':'Choose the complete Launchpad-Family.bin file from Downloads.'
 }
 async function download(input,status,button){
   if(opening)return;
   button.disabled=true;status.textContent='Checking code…';
   try{
     const key=await derive(input,'apk');
     status.textContent='Downloading the Android reader…';
     const data=await openPayload(await part(await localFile(),'apk'),key,'apk');
     const url=URL.createObjectURL(new Blob([data],{type:'application/vnd.android.package-archive'}));
     const a=document.createElement('a');a.href=url;a.download='LaunchpadReader.apk';document.body.append(a);a.click();a.remove();
     setTimeout(()=>URL.revokeObjectURL(url),60000);input.value='';
     status.textContent='Open LaunchpadReader.apk in Downloads to install or update.'
   }catch(e){status.textContent=message(e)}finally{button.disabled=false}
 }
 el('getApp').onclick=()=>download(el('family'),el('entryStatus'),el('getApp'));
 el('getPackage').onsubmit=e=>{e.preventDefault();download(el('appKey'),el('packageStatus'),el('getPackage').querySelector('button'))};
 async function unlock(saved){
   if(opening)return;
   opening=true;
   const status=el('entryStatus');
   el('startReading').disabled=true;el('getApp').disabled=true;
   try{
     const key=saved||await derive(el('family'),'reader');
     status.textContent='Opening your library…';
     let cache=null;
     try{cache=await caches.open(bookCache)}catch{}
     const file=await localFile();
     const plain=await openPayload(await part(file,'reader'),key,'reader');
     const data=JSON.parse(new TextDecoder().decode(plain));
     if(cache){
       try{
         if(currentFile)await cache.put(bookFile,new Response(file));
         ready=true;
         for(const item of await cache.keys())if(item.url!==new URL(bookFile,scope).href)await cache.delete(item)
       }catch{ready=false}
     }
     let persistFailed=false;
     if(!saved&&el('remember').checked)try{await stored('put',key)}catch{persistFailed=true}
     el('family').value='';
     const {art,pack}=data;
     // Large data URLs can exceed the browser's limit for a CSS custom property.
     function artwork(value){
       const text=atob(value.slice(value.indexOf(',')+1));
       const raw=new Uint8Array(text.length);
       for(let i=0;i<raw.length;i++)raw[i]=text.charCodeAt(i);
       return 'url("'+URL.createObjectURL(new Blob([raw],{type:'image/png'}))+'")'
     }
     document.documentElement.style.setProperty('--stockRocket',artwork(art.rocket));
     document.documentElement.style.setProperty('--stockBooks',artwork(art.books));
     let previous=null;
     if(window.indexedDB){
       const linked=await LaunchpadHome.get('link').catch(()=>null);
       if(linked){
         try{previous=await LaunchpadHome.saved(key)}catch{}
         if(!previous)throw Error('cache')
       }
     }
     window.PACK=previous?.pack||pack;
     const home=window.prepareHomeSync(key,previous?.version||'',registering);
     const main=document.querySelector('main');main.className='';
     document.querySelector('header').className='';
     const script=document.createElement('script');script.src='./reader.js';
     script.onload=async()=>{
       ready=ready&&!!(await registering);
       window.updateAppearance();
       home.start();
       if(persistFailed)notify('Enter your code next time. This browser blocked saving it.');
       else if(ready&&!saved)notify('Your books are ready offline.');
       else if(!ready)notify('Stay online to use this browser.')
     };
     script.onerror=()=>{main.innerHTML='<p>Reconnect and reopen the library to load the reader.</p>'};
     document.body.append(script)
   }catch(e){
     if(saved&&e.message==='code')await stored('delete').catch(()=>{});
     status.textContent=message(e);opening=false;
     el('startReading').disabled=false;el('getApp').disabled=false
   }
 }
 form.onsubmit=e=>{e.preventDefault();unlock()};
 (async()=>{
   try{
     if(!(await (await caches.open(bookCache)).match(bookFile)))return;
     if(!currentFile){
       el('chosen').textContent='Saved on this device';
       el('pickFile').textContent='Change file';
       el('directions').textContent='Your books are saved. Enter your family code to read or get the Android app.'
     }
     const key=await stored('get');if(key&&!currentFile)unlock(key)
   }catch{}
 })();
})();
