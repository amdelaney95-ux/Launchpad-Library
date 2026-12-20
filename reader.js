'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
let pack=window.PACK;
const device=pack&&pack.format===1?window.LaunchpadShelf:null;
let db=pack||{}, view='library', filter='All stories', search='', favoritesOnly=false;
const main=$('main'), reader=$('#reader'), modal=$('#modal');
const esc=t=>String(t??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 moon:'M20.9 13.3A9 9 0 0 1 10.7 3.1a9 9 0 1 0 10.2 10.2Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 wifi:'M2 8a16 16 0 0 1 20 0M5.5 12a10.5 10.5 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 20h.01',
 library:'M3 5q5-2 9 1v14q-4-3-9-1zm18 0q-5-2-9 1v14q4-3 9-1z',
 card:'M5 8h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2v-9q0-2 2-2zm2-4h10M7 13h3m-3 4h6',
 studio:'m3 21 3-1 12-12-2-2L4 18zm9-11 2 2M6 2v6M3 5h6m10 8v6m-3-3h6M19 2v2m-1-1h2',
 plus:'M5 12h14M12 5v14',search:'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 heart:'M20.5 5.5A5.5 5.5 0 0 0 12 6a5.5 5.5 0 0 0-8.5-.5C.2 9 3 14 12 21c9-7 11.8-12 8.5-15.5Z',
 play:'M6 4q0-2 2-.9l13 7.7q1.8 1.2 0 2.4L8 20.9Q6 22 6 20Z',
 pause:'M5 4h5v16H5zm9 0h5v16h-5z',
 clock:'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
 headphones:'M3 16v-4a9 9 0 0 1 18 0v4M7 13H3v5q0 2 2 2h2zm10 0h4v5q0 2-2 2h-2z',
 close:'M6 6l12 12M18 6 6 18',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 check:'M4 12l5 5L20 6',download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
 arrow:'M5 12h14m-6-6 6 6-6 6',repeat:'M4 12a8 8 0 1 1 2 5M4 5v7h7',
 star:'M12 2 15 8.4 22 9.5 17 14.5 18 21 12 18 6 21 7 14.5 2 9.5 9 8.4Z',
 tablet:'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2M11 18h2',
 sound:'M3 9h4l5-4v14l-5-4H3zm13 0q3 3 0 6m3-10q7 7 0 14',
 edit:'M4 20l4-1L21 6l-3-3L5 16zm10-13 3 3',layers:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
 grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
};
function icon(n,size=20,fill=false){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(fill||['play','pause','star'].includes(n)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(n==='play'||n==='pause'?0:2)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'}
const rocketLogo='<svg aria-hidden="true" viewBox="0 0 58 58" width="49" height="49"><path fill="#ffb525" d="M10 32C4 35 4 43 1 50q17-1 20-12z"/><path fill="#ffdd72" d="M11 37 7 45l9-4z"/><path fill="#24355e" d="M14 21Q4 19 1 31l12-1zm16 16 1 14q11-6 9-17z"/><path fill="#f75b40" d="M9 32Q22 6 52 3q1 26-28 40Z"/><path fill="#c83a32" d="m24 43-6-4Q41 31 52 3q1 26-28 40Z"/><path d="M33 8q7 4 14 14" stroke="#ffdb96" stroke-width="3" fill="none"/><circle cx="29" cy="23" r="8" fill="#fff8e5"/><circle cx="29" cy="23" r="5.2" fill="#2d4471"/><circle cx="30" cy="21" r="1.7" fill="#99dffa"/><path fill="#ffb525" d="m12 3 1.5 5 5 1-5 1.5L12 16l-1.5-5.5L5 9l5.5-1zm37 28 1.5 4.5L55 37l-4.5 1.2L49 43l-1.5-4.8L43 37l4.5-1.5z"/></svg>';
const covers={rocket:'Space',dino:'Dinosaurs',dig:'Construction',egypt:'History',fox:'Bedtime',van:'Phonics',ship:'History'};
const categories=['All stories','Space','Dinosaurs','Construction','History','Bedtime','Phonics'];
const art=c=>'<div aria-hidden="true" class="art '+c+'"><i></i></div>';
// Each story uses a single picture sheet where possible. Keep long data URLs out
// of the generated page markup, and load only sheets used in the current view.
const loadedPictures=new Map();
function pictureURL(key){
 if(!pack)return '/picture/'+key;
 if(!device)return pack.pictures?.[key];
 const digest=pack.pictures?.[key];
 if(!digest)return '';
 if(!loadedPictures.has(digest))loadedPictures.set(digest,device.picture(digest));
 return loadedPictures.get(digest)
}
function jacket(s){
 // Newly illustrated stories can use their own first scene until a cover is supplied.
 const ref=s.front||s.frames?.[0];
 if(typeof ref==='object'&&ref?.webp)return 'data:image/webp;base64,'+ref.webp;
 if(!/^p[a-f0-9]{32}:0$/.test(ref))return '';
 return pictureURL(ref.split(':')[0])
}
function bookArt(s){
 const src=jacket(s);
 return src?'<div class="art jacket" aria-hidden="true"><img draggable="false" alt="" src="'+esc(src)+'"></div>':art(s.cover)
}
function scene(ref,alt){
 const el=document.createElement('div');
 el.className='scene';
 if(alt){el.setAttribute('role','img');el.setAttribute('aria-label',alt)}
 else el.setAttribute('aria-hidden','true');
 if(!ref)return el;
 const custom=typeof ref==='object';
 const [key,index]=custom?['',0]:ref.split(':');
 const grid=db.layouts?.[key];
 const img=document.createElement('img');img.alt='';img.draggable=false;
 if(custom)img.src='data:image/webp;base64,'+ref.webp;
 else img.src=pictureURL(key)||'';
 if(grid){
   const [x,y]=grid, col=+index%(x.length-1),row=Math.floor(+index/(x.length-1));
   const dx=x[col+1]-x[col],dy=y[row+1]-y[row];
   el.style.aspectRatio=String(dx*.95/(dy*.94));
   if(dx/dy<1.2)el.classList.add('square');
   const left=x[col]+dx*.025,top=y[row]+dy*.03;
   const scaleX=100/(dx*.95),scaleY=100/(dy*.94);
   Object.assign(img.style,{width:x[x.length-1]*scaleX+'%',height:y[y.length-1]*scaleY+'%',left:-left*scaleX+'%',top:-top*scaleY+'%'})
 }else img.style.objectFit=alt?'contain':'cover';
 el.append(img);
 return el
}
const story=id=>db.stories.find(x=>x.id===id);
const format=t=>Math.floor((t||0)/60)+':'+String(Math.floor((t||0)%60)).padStart(2,'0');
const audioSource=value=>device&&value?device.clip(value):value;
const audioURL=s=>audioSource(s.url)||'/audio/'+s.id+'?v='+s.audio;
let fav=new Set();
try{fav=new Set(JSON.parse(localStorage.getItem('launchpad.favorites')||'[]'))}catch{}
function toggleFav(id){
 if(fav.has(id))fav.delete(id);else fav.add(id);
 try{localStorage.setItem('launchpad.favorites',JSON.stringify([...fav]))}catch{}
 shelf()
}
function heart(s){return '<button class="round heart '+(fav.has(s.id)?'liked':'')+'" data-fav="'+s.id+'" aria-pressed="'+fav.has(s.id)+'" aria-label="Favorite '+esc(s.title)+'">'+icon('heart',19,fav.has(s.id))+'</button>'}
let toastTimer;
function notify(t){const el=$('#notice');el.textContent=t; el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),4200)}
function appearanceButton(){
 return '<button type="button" class="round appearance" data-appearance>'+icon('moon',21)+icon('sun',22)+'</button>'
}
function head(){
 const buttons=[['library','Library'],['card','Story Box'],['studio','Parent Studio']];
 $('header').innerHTML='<div class="wrap bar"><button class="brand" data-view="library">'+rocketLogo+'<span>Launchpad <em>Library</em></span></button>'+
 (pack?(device?'<button class="chip" id="syncInfo">'+icon('wifi')+'Saved offline</button>':'<span class="sub">'+icon('library')+' Read along</span>'):'<nav>'+buttons.map(([v,t])=>'<button data-view="'+v+'" class="'+(v===view?'active':'')+'">'+icon(v)+t+'</button>').join('')+'</nav><button class="btn coral" data-new>'+icon('plus')+'New story</button>')+'</div>';
 const bar=$('header .bar');
 const group=document.createElement('div');group.className='barTools';
 group.append(bar.lastElementChild);bar.append(group);
 if(window.launchpadDownloads){
   const options=document.createElement('button');
   options.className='round appearanceTools';options.title='Install and downloads';options.setAttribute('aria-label',options.title);
   options.innerHTML=icon('download',21);options.onclick=window.launchpadDownloads;
   group.replaceChildren(options)
   if(window.launchpadSyncButton)group.prepend(window.launchpadSyncButton())
 }
 group.insertAdjacentHTML('beforeend',appearanceButton());window.updateAppearance();
 if(device){
   $('#syncInfo').onclick=()=>{
     const last=Number(device.checked());
     notify('Tablet '+device.code()+' · '+(last?'Last Wi-Fi check '+new Date(last).toLocaleString():'Open Launchpad on your home Wi-Fi to sync.'))
   };
   syncBadge()
 }
}
function library(){
 const items=db.stories.filter(x=>x.approved||x.sample);
 const feature=items.find(s=>s.cover==='rocket')||items[0];
 main.className='wrap';
 if(!feature){main.innerHTML='<div class="empty">Your story shelf is waiting for a story.</div>';return}
 const intro=feature.id==='rocket'?'A tiny star has fallen from the sky. Can one little rocket find a way to bring it home?':feature.pages[0];
 main.innerHTML='<section class="hero '+(feature.cover==='rocket'&&!feature.front?'':'other')+'">'+bookArt(feature)+'<div class="heroCopy"><div class="eyebrow">'+icon('star',16)+' Featured story</div><h1 class="'+(feature.title.length>26?'long':'')+'">'+esc(feature.title)+'</h1><p>'+esc(intro)+'</p><div class="row"><button class="btn yellow" data-listen="'+feature.id+'">'+icon('play')+'Listen</button><button class="btn glass" data-read="'+feature.id+'">'+icon('library')+'Read along</button></div></div></section>'+
 '<section class="shelf"><div class="heading"><h2>Story shelf<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><path d="m4 11 3-8m4 12 8-8m-4 15 10-2" stroke="#ffb329" stroke-width="4" stroke-linecap="round"/></svg></h2><div class="tools"><label class="search">'+icon('search',19)+'<input id="search" type="search" placeholder="Search stories" aria-label="Search stories" value="'+esc(search)+'"></label><button id="favorites" class="chip" aria-pressed="'+favoritesOnly+'">'+icon('heart',18,favoritesOnly)+'Favorites</button></div></div>'+
 '<div class="filters">'+categories.filter(c=>c==='All stories'||items.some(s=>s.category===c)).map(c=>'<button class="chip" data-filter="'+c+'" aria-pressed="'+(filter===c)+'">'+(c==='All stories'?icon('grid',16):'')+c+'</button>').join('')+'</div><div id="books"></div></section>'+
 (pack||!items.some(x=>!x.approved)?'':'<p class="footnote">This PC also shows starter previews. Only approved stories go to tablets and the Story Box.</p>');
 $('#search').oninput=e=>{search=e.target.value;shelf()};
 $('#favorites').onclick=()=>{favoritesOnly=!favoritesOnly;library()};
 shelf()
}
function shelf(){
 const items=db.stories.filter(s=>(s.approved||s.sample)&&(!favoritesOnly||fav.has(s.id))&&(filter==='All stories'||filter===s.category)&&[s.title,s.category,s.source].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
 const featured=$('.hero [data-read]')?.dataset.read;
 if(items.length>1&&featured)items.sort((a,b)=>Number(a.id===featured)-Number(b.id===featured));
 $('#books').innerHTML=items.length?items.map(s=>'<article class="book"><button class="bookOpen" data-front="'+s.id+'">'+bookArt(s)+'<div class="bookText"><strong>'+esc(s.title)+'</strong><span class="meta"><span class="dot '+s.cover+'"></span><span class="shelfCategory">'+esc(s.category)+'</span><i></i> '+icon('clock',15)+'<time>'+format(Math.round(s.seconds))+'</time></span></div></button>'+heart(s)+'<button class="round miniPlay" data-listen="'+s.id+'" aria-label="Listen to '+esc(s.title)+'">'+icon('play',18)+'</button></article>').join(''):'<div class="empty"><h3>'+ (favoritesOnly&&!fav.size?'Tap a heart to save a favorite.':'No stories match that search.')+'</h3><button class="btn pale" data-view="library">Show all stories</button></div>'
}
function navigate(v){
 view=v;head();if(v==='library'){search='';filter='All stories';favoritesOnly=false;library()}else if(v==='studio')studio();else cards();window.scrollTo(0,0)
}
let player,wordAudio,stopAt=0,frame;
function stop(){
 cancelAnimationFrame(frame);if(player){
   player.onplay=player.onpause=player.onended=player.onerror=player.onloadedmetadata=null;
   player.pause();player=null
 }
 wordAudio?.pause();stopAt=0
}
reader.onclose=()=>{stop();loadedPictures.clear();if(device)checkShelf()};
function openCover(s){
 stop();
 $('audio',modal)?.pause();
 reader.className='reader frontPage';
 reader.setAttribute('aria-label',s.title+' cover');
 reader.innerHTML='<button class="round" id="leave" aria-label="Close cover">'+icon('close')+'</button>'+
  bookArt(s)+(s.front?'':'<h2>'+esc(s.title)+'</h2>')+
  '<div class="frontMenu"><span>'+s.pages.length+' pages &nbsp; · &nbsp; '+format(Math.round(s.seconds))+'</span>'+
  '<div class="row"><button class="btn dark" data-listen="'+s.id+'">'+icon('headphones',19)+'Listen</button>'+
  '<button autofocus class="btn coral" data-read="'+s.id+'">'+icon('library',19)+'Read along</button></div></div>';
 $('#leave',reader).onclick=()=>reader.close();
 if(!reader.open)reader.showModal();
 reader.scrollTop=0;
 $('[data-read]',reader).focus({preventScroll:true})
}
function openBook(s,reading=true,auto=true){
 stop();
 let page=-1, index=-1,finished=false;
 const a=player=new Audio(audioURL(s));a.preload='auto';
 reader.className='reader';
 reader.innerHTML='<div class="readerHead"><button class="round" id="leave" aria-label="Close player">'+icon('close')+'</button><div class="switch"><button data-mode="0">'+icon('headphones',18)+'Listen</button><button data-mode="1">'+icon('library',18)+'Read along</button></div><button id="speed" class="round" aria-label="Playback speed">1×</button></div><div class="spread"><div class="portrait">'+art(s.cover)+'</div><div class="page"><span class="eyebrow" id="pageNum"></span><h2>'+esc(s.title)+'</h2><div id="words"></div><p id="hint"></p></div></div><div class="controls"><div class="row timeline"><span id="now">0:00</span><input type="range" min="0" step=".05" value="0" max="'+s.seconds+'" aria-label="Story position"><span>'+format(Math.round(s.seconds))+'</span></div><div class="transport"><button id="prev" class="round" aria-label="Previous page">'+icon('back',26)+'</button><button id="toggle" class="round coral" aria-label="Play">'+icon('play',30)+'</button><button id="next" class="round" aria-label="Next page">'+icon('next',26)+'</button></div></div>';
 const right=document.createElement('div');right.className='readerTools';
 right.innerHTML=appearanceButton();right.append($('#speed',reader));
 $('.readerHead',reader).append(right);window.updateAppearance();
 reader.setAttribute('aria-label','Story player');
 if(!reader.open)reader.showModal();
 reader.scrollTop=0;
 $('#leave',reader).focus({preventScroll:true});
 const here=sel=>$(sel,reader);
 const strip=document.createElement('div');
 const illustrated=s.frames?.length===s.pages.length;
 if(illustrated){
   strip.className='pictureStrip';strip.setAttribute('aria-label','Storyboard');
   const front=document.createElement('button');
   front.setAttribute('aria-label','View front cover');
   front.innerHTML=bookArt(s);front.onclick=()=>openCover(s);strip.append(front);
   s.frames.forEach((ref,i)=>{
     const b=document.createElement('button');
     b.setAttribute('aria-label','Go to page '+(i+1));
     b.append(scene(ref));b.onclick=()=>jump(s.starts[i]);strip.append(b)
   });
   here('.portrait').append(strip)
 }
 const wordURL=w=>pack?pack.sounds[w]:db.words.includes(w)?'/words/'+w:'';
 const help=document.createElement('div');
 help.className='blending';here('.page').append(help);
 function soundOut(w){
    a.pause();stopAt=0;wordAudio?.pause();
    const clip=wordAudio=new Audio(audioSource(wordURL('blend-'+w)));
    clip.onended=()=>{
       if(clip!==wordAudio||a!==player||!a.paused||!wordURL(w))return;
       wordAudio=new Audio(audioSource(wordURL(w)));wordAudio.play().catch(()=>{})
    };
    clip.play().catch(()=>{here('#hint').textContent='Try tapping the word in the story.'})
 }
 function sync(){
    const t=a.currentTime;
    if(stopAt&&t>=stopAt){a.pause();stopAt=0}
    let n=0;while(n<s.pages.length-1&&s.starts[n+1]<=t+.01)n++;
    if(n!==page){
      page=n;index=-1;
      if(illustrated){
        const panel=scene(s.frames[n],'Picture for page '+(n+1));
        here('.portrait').firstElementChild.replaceWith(panel);
        const current=strip.children[n+1];
        strip.querySelector('[aria-current]')?.removeAttribute('aria-current');
        current.setAttribute('aria-current','page');
        strip.scrollLeft=current.offsetLeft-(strip.clientWidth-current.offsetWidth)/2
      }
      here('#pageNum').textContent='Page '+(page+1)+' of '+s.pages.length;
      here('#words').innerHTML=s.pages[n].split(/\s+/).map((w,i)=>'<button class="word" data-word="'+i+'">'+esc(w)+'</button>').join(' ');
      here('#words').scrollTop=0;
      help.replaceChildren();
      const parts=s.pages[page].toLowerCase().match(/[a-z]+/g)||[];
      for(const word of [...new Set(parts)].filter(w=>wordURL('blend-'+w)).slice(0,3)){
         const button=document.createElement('button');
         button.className='chip';button.innerHTML=icon('sound',16)+'Sound out '+word;
         button.onclick=()=>soundOut(word);help.append(button)
      }
      here('#prev').disabled=n===0&&t<.1;
      here('#next').disabled=n===s.pages.length-1;
    }
    const times=s.marks[page];
    let j=-1;while(j+1<times.length&&times[j+1]<=t+.02)j++;
    if(j!==index){
      here('.lit')?.classList.remove('lit');index=j;
      const w=here('[data-word="'+index+'"]');w?.classList.add('lit');
      if(w&&reading){
        const box=here('#words'),wr=w.getBoundingClientRect(),br=box.getBoundingClientRect();
        if(wr.bottom>br.bottom||wr.top<br.top)box.scrollTop+=wr.top-br.top-box.clientHeight*.3
      }
    }
    here('#now').textContent=format(a.ended?Math.round(s.seconds):t);here('input').value=t;
    here('input').style.setProperty('--progress',(100*t/s.seconds)+'%');
    here('#prev').disabled=page===0&&t<.1;
 }
 function tick(){sync();if(a===player&&!a.paused)frame=requestAnimationFrame(tick)}
 function mode(value){
    reading=value;reader.classList.toggle('listen',!reading);
    $$('[data-mode]',reader).forEach(el=>el.setAttribute('aria-pressed',Boolean(+el.dataset.mode)===reading));
    here('#hint').textContent=reading?'Tap a word to hear it.':s.voice+'  ·  '+s.pages.length+' pages';
    index=-2;sync()
 }
 function go(){
    wordAudio?.pause();finished=false;stopAt=0;
    a.play().catch(e=>{if(e.name!=='AbortError'&&player===a)here('#hint').textContent='Tap play to start the audio.'})
 }
 function jump(t){
    wordAudio?.pause();stopAt=0;finished=false;a.currentTime=Math.max(0,t);sync()
 }
 function control(){
    const button=here('#toggle');
    button.innerHTML=icon(finished?'repeat':a.paused?'play':'pause',30);
    button.setAttribute('aria-label',finished?'Replay':a.paused?'Play':'Pause')
 }
 a.onplay=()=>{control();cancelAnimationFrame(frame);tick()};
 a.onpause=()=>{control();sync()};
 a.onended=()=>{finished=true;control()};
 a.onloadedmetadata=sync;
 a.onerror=()=>{here('#hint').textContent='Audio could not load. Reopen this story.'};
 here('#leave').onclick=()=>reader.close();
 here('input').oninput=e=>jump(+e.target.value);
 here('#toggle').onclick=()=>{if(!a.paused)a.pause();else{if(finished)jump(0);go()}};
 here('#prev').onclick=()=>jump(s.starts[Math.max(0,page-1)]);
 here('#next').onclick=()=>jump(s.starts[Math.min(page+1,s.pages.length-1)]);
 here('#speed').onclick=e=>{a.playbackRate=a.playbackRate===1?.8:a.playbackRate===.8?1.2:1;e.currentTarget.textContent=a.playbackRate+'×'};
 $$('[data-mode]',reader).forEach(e=>e.onclick=()=>mode(Boolean(+e.dataset.mode)));
 here('#words').onclick=e=>{
    const b=e.target.closest('[data-word]');if(!b)return;
    const n=+b.dataset.word,w=b.textContent.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g,'');
    a.pause();jump(s.marks[page][n]);
    const src=audioSource(wordURL(w));
    if(src){wordAudio=new Audio(src);wordAudio.play().catch(()=>{})}
    else{go();stopAt=s.marks[page][n+1]||s.starts[page+1]||s.seconds}
 };
 mode(reading);if(auto)go()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const d=b.dataset;
 if(d.view)navigate(d.view);
 if(d.filter){filter=d.filter;$$('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.filter===filter));shelf()}
 if(d.fav)toggleFav(d.fav);
 if(d.front)openCover(story(d.front));
 if(d.listen||d.read)openBook(story(d.listen||d.read),!!d.read);
 if('new' in d)editor();
});
let shelfVersion;
function syncBadge(){
 const el=$('#syncInfo');if(!el)return;
 const state=device.status();
 const label=({saving:'Saving stories…',retry:'Will retry',current:'Up to date'})[state]||'Saved offline';
 if(el.dataset.label!==label){
   el.dataset.label=label;
   el.innerHTML=icon(state==='current'?'check':'wifi',18)+label
 }
}
function checkShelf(first=false){
 syncBadge();
 if(reader.open)return;
 const version=device.version();
 if(!version||version===shelfVersion)return;
 const raw=device.catalog();
 shelfVersion=version;
 if(!raw)return;
 const next=JSON.parse(raw);
 replaceShelf(next,first)
}
function replaceShelf(next,first=false){
 const added=next.stories.filter(s=>!story(s.id));
 loadedPictures.clear();pack=db=next;
 if(first)return;
 if(!db.stories.some(s=>s.category===filter))filter='All stories';
 const editing=document.activeElement===$('#search');
 const caret=editing&&document.activeElement.selectionStart;
 library();
 if(editing&&$('#search')){$('#search').focus({preventScroll:true});$('#search').setSelectionRange(caret,caret)}
 notify(added.length===1?'New story · '+added[0].title:added.length?added.length+' new stories saved':'Story shelf updated')
}
if(window.launchpadDownloads){
 let pending=null;
 window.applyHomeShelf=next=>{
   if(reader.open){pending=next;return}
   pending=null;window.PACK=next;replaceShelf(next)
 };
 reader.addEventListener('close',()=>{if(pending)window.applyHomeShelf(pending)})
}
if(pack){
 if(device){checkShelf(true);setInterval(checkShelf,2000)}
 head();library()
}
