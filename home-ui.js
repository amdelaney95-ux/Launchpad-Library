(()=>{
 'use strict';
 const api=LaunchpadHome, el=id=>document.getElementById(id);
 const hint=new URLSearchParams(location.hash.slice(1)).get('home');
 if(hint)history.replaceState(null,'',location.pathname+location.search);
 const panel=el('homePanel'),host=el('homeHost'),submit=el('homeConnect'),pause=el('homePause');
 window.prepareHomeSync=(master,localVersion,registering)=>{
   let link=null,working=false,halted=false,channel=null,timer=0,lastTry=0,mode='setup';
   const states={setup:'Connect to home PC',busy:'Checking for books',ready:'Up to date',saved:'Books saved offline',paused:'Sync paused',retry:'Offline · will retry'};
   function display(status,detail){
     mode=status;
     const button=el('webSync');
     if(button){
       button.title=states[status];button.setAttribute('aria-label','Home Wi-Fi sync · '+states[status]);
       button.dataset.state=status
     }
     el('homeStatus').textContent=detail||states[status];
     el('homeLast').textContent=link?'Web reader '+link.id.slice(0,6).toUpperCase()+' · Last sync '+new Date(link.at).toLocaleString():'';
     pause.hidden=!link||!!link.paused;
     pause.disabled=host.disabled=submit.disabled=working;
     submit.textContent=working?'Checking…':link?.paused?'Resume sync':link&&host.value.trim()===link.host?'Sync now':'Connect to PC'
   }
   window.launchpadSyncButton=()=>{
     const button=document.createElement('button');
     button.id='webSync';button.className='round appearanceTools';
     button.title=states[mode];button.dataset.state=mode;
     button.setAttribute('aria-label','Home Wi-Fi sync · '+button.title);
     button.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.2"><path d="M2 8a16 16 0 0 1 20 0M5.5 12a10.5 10.5 0 0 1 13 0M9 16a5.2 5.2 0 0 1 6 0M12 20h.01"/></svg>';
     button.onclick=()=>{host.value=link?.host||host.value;panel.showModal()};
     return button
   };
   function reportError(e){
     if(e.name==='QuotaExceededError')return 'Storage is full. Your last saved books are safe. Free space, then try again.';
     if(e.message==='address')return 'Enter the four-part private address shown in Parent Studio, without a port.';
     if(e.message==='family')return 'That PC uses a different family code. Check the address in Parent Studio.';
     if(e.message==='refused')return 'Check the clock on both devices and try again. Your books are still saved.';
     return 'Home PC unavailable. Keep it awake on the same Wi-Fi and allow local network access in Chrome or Edge. Your saved books still work.'
   }
   async function loadCommitted(){
     link=await api.get('link');
     if(!link&&localVersion){location.reload();return}
     if(link&&localVersion!==link.version){
       const rec=await api.saved(master);
       if(rec&&rec.version===link.version){localVersion=rec.version;window.applyHomeShelf(rec.pack)}
     }
   }
   async function check(manual=false){
     if(working||halted||!manual&&(document.hidden||Date.now()-lastTry<4000))return;
     working=true;lastTry=Date.now();
     let result;
     try{
       const address=manual?api.homeAddress(host.value):undefined;
       await loadCommitted();
       if(!manual&&(!link||link.paused)){result=[link?'paused':'setup'];return}
       display('busy');
       const next=await api.sync(master,window.PACK,address,(n,total)=>display('busy','Saving pictures and audio · '+n+' of '+total));
       if(!next||halted)return;
       link=next.link;
       if(next.pack){localVersion=link.version;window.applyHomeShelf(next.pack)}
       else if(localVersion!==link.version)await loadCommitted();
       channel?.postMessage('updated');
       if(manual){
         host.value=link.host;
         try{
           const reg=await registering;
           if(reg?.periodicSync&&await api.get('reader'))await reg.periodicSync.register('launchpad-home',{minInterval:15*60*1000})
         }catch{}
       }
       result=['ready','Up to date. Your assigned stories are saved on this device.']
     }catch(e){
       result=[link?'retry':'setup',reportError(e)]
     }finally{
       working=false;
       if(!halted)display(...(result||['saved']))
     }
   }
   const wake=()=>{check()};
   el('exitHome').onclick=()=>panel.close();
   el('homeForm').onsubmit=e=>{e.preventDefault();check(true)};
   host.oninput=()=>{submit.textContent=host.value.trim()===link?.host?(link.paused?'Resume sync':'Sync now'):'Connect to PC'};
   pause.onclick=async()=>{
     if(!link||working)return;
     link={...link,paused:true,revision:crypto.randomUUID()};
     await api.put('link',link);
     channel?.postMessage('updated');display('paused','Automatic checks are paused. Your books stay on this device.')
   };
   window.stopHomeSync=()=>{halted=true;clearInterval(timer);channel?.postMessage('locked');channel?.close()};
   async function start(){
     try{
       await loadCommitted();
       if(self.BroadcastChannel){
         channel=new BroadcastChannel('launchpad-home@'+location.pathname.replace(/index\.html$/,''));
         channel.onmessage=async e=>{
           if(e.data==='locked'){halted=true;location.reload();return}
           if(!working){await loadCommitted();display(link?.paused?'paused':'ready')}
         }
       }
       host.value=hint||link?.host||'';
       display(link?.paused?'paused':link?'saved':'setup');
       if(hint&&hint!==link?.host){panel.showModal()}
       else if(link&&!link.paused)wake();
       addEventListener('online',wake);addEventListener('focus',wake);
       document.addEventListener('visibilitychange',wake);
       addEventListener('hashchange',()=>{
         const updated=new URLSearchParams(location.hash.slice(1)).get('home');
         if(!updated||halted||working)return;
         history.replaceState(null,'',location.pathname+location.search);
         host.value=updated;display(mode);if(!panel.open)panel.showModal()
       });
       timer=setInterval(wake,30000)
     }catch{display('setup','Allow site storage to connect this browser. You can still read the imported books.')}
   }
   return {start}
 }
})();
