/* FRAGMENT_07 v0.7 — reproducción con enlaces oficiales y segmentos del continuous mix.
 * Los tiempos start/end son SOLO para el video SC II DELUXE continuous mix:
 * no indican duración de los másters oficiales ni alteran la catalogación.
 * Spotify usa el embed oficial. YouTube usa IFrame Player API para avanzar
 * entre cinco entradas, incluso cuando varias son segmentos del MISMO video.
 */
(() => {
 'use strict';
 const $ = id => document.getElementById(id);
 const make = (tag, cls, text) => {const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const config=window.FRAGMENT07_CONFIG||{};
 const pad=n=>String(n).padStart(2,'0');
 const stamp=s=>`${pad(Math.floor(s/60))}:${pad(s%60)}`;
 let selection=null, provider='spotify', currentId=null;
 let ytPlayer=null, ytQueue=[], ytIndex=0, ytMonitor=null, runId=0, ytApiPromise=null, switching=false;

 function spotifyEmbed(media){
   const raw=media.spotifyEmbed||media.spotify;
   if(typeof raw!=='string')return null;
   try{const u=new URL(raw);if(u.protocol!=='https:'||u.hostname!=='open.spotify.com')return null;
     const match=u.pathname.match(/^\/(?:intl-[a-z]{2}\/)?(?:embed\/)?(track|album)\/([a-zA-Z0-9]{10,})\/?$/);
     return match?{src:`https://open.spotify.com/embed/${match[1]}/${match[2]}`,kind:match[1]}:null;
   }catch(_){return null;}
 }
 function youtubeId(raw){
   if(typeof raw!=='string')return null;
   try{const u=new URL(raw);if(u.protocol!=='https:')return null;let id=null;
     if(['youtu.be','www.youtu.be'].includes(u.hostname))id=u.pathname.slice(1).split('/')[0];
     else if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(u.hostname))id=u.pathname==='/watch'?u.searchParams.get('v'):(u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)||[])[1];
     return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null;
   }catch(_){return null;}
 }
 function linksFor(track){
   const media=(config.trackLinks||{})[track.track_id]||{};
   const yt=youtubeId(media.youtube);
   const seg=media.youtubeSegment;
   const validSeg=yt&&seg&&Number.isInteger(seg.startSeconds)&&seg.startSeconds>=0&&Number.isInteger(seg.endSeconds)&&seg.endSeconds>seg.startSeconds;
   return {spotify:spotifyEmbed(media),youtube:yt,youtubeSegment:validSeg?seg:null};
 }
 function count(service){return selection?selection.playlist.filter(track=>linksFor(track)[service]).length:0;}
 function mixCount(){return selection?selection.playlist.filter(track=>linksFor(track).youtubeSegment).length:0;}
 function clearMonitor(){if(ytMonitor!==null){clearInterval(ytMonitor);ytMonitor=null;}}
 function clearPlayer(){
   runId++; clearMonitor();switching=false;
   if(ytPlayer){try{ytPlayer.destroy();}catch(_){/* player may still be initializing */}ytPlayer=null;}
   ytQueue=[];ytIndex=0;
   const host=$('music-player-embed');if(host)host.replaceChildren();
 }
 function highlightCurrent(){document.querySelectorAll('.music-track-button').forEach(btn=>btn.classList.toggle('active',btn.dataset.trackId===currentId&&btn.dataset.provider===provider));}
 function playSpotify(trackId){
   if(!selection)return;
   const track=selection.playlist.find(t=>t.track_id===trackId);if(!track)return;
   const spotify=linksFor(track).spotify;if(!spotify)return;
   clearPlayer(); currentId=trackId;
   const host=$('music-player-embed');
   const label=make('div','music-player-now',`▶ ${track.title} — ${spotify.kind==='album'?'lanzamiento completo':'canción'}`);
   const frame=make('iframe','music-spotify-frame');frame.src=spotify.src;frame.height='160';frame.loading='lazy';
   frame.title=`Spotify: ${track.title}`;frame.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
   frame.setAttribute('allowfullscreen','');frame.referrerPolicy='strict-origin-when-cross-origin';
   const note=make('p','music-player-note',spotify.kind==='album'
     ?'Este enlace abre el single/álbum completo de Spotify. Para guardar playlists necesitamos el enlace individual de la canción.'
     :'Reproductor oficial de Spotify. La reproducción disponible depende de Spotify y de la cuenta del oyente.');
   host.append(label,frame,note);highlightCurrent();
 }
 function youtubeApi(){
   if(window.YT&&typeof window.YT.Player==='function')return Promise.resolve(window.YT);
   if(ytApiPromise)return ytApiPromise;
   ytApiPromise=new Promise((resolve,reject)=>{
     const previous=window.onYouTubeIframeAPIReady;
     const fail=()=>{clearTimeout(timeout);ytApiPromise=null;reject(new Error('No se pudo cargar el reproductor de YouTube.'));};
     const timeout=setTimeout(fail,20000);
     window.onYouTubeIframeAPIReady=()=>{
       clearTimeout(timeout);
       if(typeof previous==='function')try{previous();}catch(_){/* unaffected */}
       if(window.YT?.Player)resolve(window.YT);else fail();
     };
     const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true;script.onerror=fail;
     document.head.append(script);
   });
   return ytApiPromise;
 }
 function videoFor(track){const info=linksFor(track);return {track,id:info.youtube,segment:info.youtubeSegment};}
 function setCurrent(item){
   currentId=item.track.track_id;
   const label=$('music-player-now');
   if(label)label.textContent=`▶ ${pad(ytIndex+1)} / ${pad(ytQueue.length)} — ${item.track.title}${item.segment?' · SC II DELUXE (continuous mix)':''}`;
   const details=$('music-player-segment');
   if(details)details.textContent=item.segment
     ?`Segmento del continuous mix: ${stamp(item.segment.startSeconds)}–${stamp(item.segment.endSeconds)}. No es la duración del máster oficial.`
     :'Video vinculado a la canción recomendada.';
   const external=$('music-youtube-external');
   if(external){
     const time=item.segment?.startSeconds;
     external.href=`https://www.youtube.com/watch?v=${item.id}${time!==undefined?`&t=${time}s`:''}`;
   }
   highlightCurrent();
 }
 function ytParameters(item){return {videoId:item.id,startSeconds:item.segment?.startSeconds||0,...(item.segment?{endSeconds:item.segment.endSeconds}:{})};}
 function advance(){
   if(switching||!ytPlayer||!ytQueue.length)return;
   switching=true;
   clearMonitor();
   if(ytIndex>=ytQueue.length-1){
     try{ytPlayer.pauseVideo();}catch(_){/* ignore */}
     const note=$('music-player-segment');if(note)note.textContent='Finalizó la selección de FRAGMENT_07.';
     switching=false;return;
   }
   ytIndex++;
   const item=ytQueue[ytIndex];setCurrent(item);
   try{ytPlayer.loadVideoById(ytParameters(item));}catch(_){const note=$('music-player-segment');if(note)note.textContent='No se pudo cargar este video.';}
   switching=false;
   startMonitor();
 }
 function startMonitor(){
   clearMonitor();
   if(!ytPlayer)return;
   // endSeconds can end playback directly, but polling is an extra guard for
   // browsers where YT.PlayerState.ENDED is not emitted for an excerpt.
   ytMonitor=setInterval(()=>{
     if(!ytPlayer||!ytQueue.length||switching)return;
     const item=ytQueue[ytIndex];if(!item?.segment)return;
     try{
       const t=ytPlayer.getCurrentTime();
       if(typeof t==='number'&&t>=item.segment.endSeconds-0.15)advance();
     }catch(_){/* player changed */}
   },300);
 }
 async function playYoutube(trackIds){
   if(!selection||!Array.isArray(trackIds))return;
   const queue=trackIds.map(id=>selection.playlist.find(t=>t.track_id===id)).filter(Boolean).map(videoFor).filter(x=>x.id);
   if(!queue.length)return;
   clearPlayer();const thisRun=runId;
   ytQueue=queue;ytIndex=0;currentId=queue[0].track.track_id;
   const host=$('music-player-embed');
   const label=make('div','music-player-now');label.id='music-player-now';
   const frame=make('iframe','music-youtube-frame');frame.id='f07-youtube-target';
   frame.title='YouTube: reproducción del fragmento';
   frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
   frame.setAttribute('allowfullscreen','');
   frame.referrerPolicy='strict-origin-when-cross-origin';
   const params=new URLSearchParams({enablejsapi:'1',playsinline:'1',rel:'0'});
   if(['https:','http:'].includes(location.protocol))params.set('origin',location.origin);
   if(queue[0].segment){params.set('start',String(queue[0].segment.startSeconds));params.set('end',String(queue[0].segment.endSeconds));}
   frame.src=`https://www.youtube.com/embed/${queue[0].id}?${params}`;
   const detail=make('p','music-player-note');detail.id='music-player-segment';
   const fallback=make('a','music-youtube-external','ABRIR EN YOUTUBE ↗');fallback.target='_blank';fallback.rel='noopener noreferrer';
   fallback.id='music-youtube-external';
   const note=make('p','music-player-note',location.protocol==='file:'
     ?'Para reproducir dentro de la web, abrí FRAGMENT_07 desde Vercel o un servidor HTTP local. file:// puede provocar el error 153 de YouTube.'
     :'YouTube: reproducción secuencial. Los timestamps del continuous mix se aplican solamente a esta web.');
   host.append(label,frame,detail,fallback,note);setCurrent(queue[0]);
   try{
     const YT=await youtubeApi();
     if(thisRun!==runId)return; // switched platform or started another track while loading
     ytPlayer=new YT.Player(frame.id,{
       width:'100%',height:'390',
       playerVars:{playsinline:1,rel:0,origin:location.origin},
       events:{
         onReady:event=>{
           if(thisRun!==runId)return;
           try{event.target.loadVideoById(ytParameters(ytQueue[0]));startMonitor();}
           catch(_){detail.textContent='No se pudo iniciar el video. Probá abrirlo directamente en YouTube.';}
         },
         onStateChange:event=>{
           if(thisRun!==runId)return;
           if(event.data===YT.PlayerState.ENDED)advance();
         },
         onError:event=>{
           if(thisRun!==runId)return;
           detail.textContent=event.data===153
             ?'Error 153: YouTube no recibió la identificación HTTP de esta página. Probá desde Vercel o abrí el video en YouTube.'
             :'YouTube no permite reproducir este video aquí (error '+event.data+'). Podés abrirlo en YouTube.';
           // No saltar automáticamente: el usuario debe poder ver el error.
         }
       }
     });
   }catch(err){if(thisRun===runId){frame.replaceWith(make('p','music-player-empty',err.message));}}
 }
 function renderProvider(){
   if(!selection)return;
   clearPlayer();currentId=null;
   const st=$('music-tab-spotify'),yt=$('music-tab-youtube');
   st.classList.toggle('selected',provider==='spotify');yt.classList.toggle('selected',provider==='youtube');
   st.setAttribute('aria-selected',String(provider==='spotify'));yt.setAttribute('aria-selected',String(provider==='youtube'));
   const content=$('music-provider-content');content.replaceChildren();
   const available=count(provider);const mix=provider==='youtube'?mixCount():0;
   content.append(make('p','music-status',`${available} / 05 canciones con fuente para ${provider==='spotify'?'Spotify':'YouTube'}${mix?` (${mix} desde SC II DELUXE continuous mix)`:''}.`));
   if(!available)content.append(make('p','music-player-empty','Todavía no hay enlaces configurados para esta selección.'));
   if(provider==='youtube'&&available){
     const play=make('button','music-play-sequence',`▶ REPRODUCIR ${pad(available)} CANCION${available===1?'':'ES'} EN ORDEN`);
     play.type='button';play.addEventListener('click',()=>playYoutube(selection.playlist.filter(t=>linksFor(t).youtube).map(t=>t.track_id)));
     content.append(play);
   }
   const list=make('div','music-track-list');
   selection.playlist.forEach((track,i)=>{
     const row=make('div','music-track-row');
     const info=linksFor(track);
     const label=make('span','music-track-title',`${pad(i+1)}  ${track.title}${provider==='youtube'&&info.youtubeSegment?' · MIX':''}`);
     const has=info[provider];
     if(has){
       const button=make('button','music-track-button',provider==='youtube'?'▶ VER FRAGMENTO':'▶ ESCUCHAR');
       button.type='button';button.dataset.trackId=track.track_id;button.dataset.provider=provider;
       button.addEventListener('click',()=>provider==='spotify'?playSpotify(track.track_id):playYoutube([track.track_id]));
       row.append(label,button);
     }else{
       const link=make('a','music-track-search','BUSCAR ↗');
       const query=encodeURIComponent(`Neo Toxic ${track.title}`);
       link.href=provider==='spotify'?`https://open.spotify.com/search/${query}`:`https://www.youtube.com/results?search_query=${query}`;
       link.target='_blank';link.rel='noopener noreferrer';row.append(label,link);
     }
     list.append(row);
   });
   content.append(list);
   if(mix)content.append(make('p','music-player-note','MIX = segmento del álbum continuo de SC II DELUXE, no un Art Track individual. Los timestamps solo se usan en esta web.'));
 }
 function render(result){
   const root=$('reproductor');if(!root||!Array.isArray(result?.playlist))return;
   selection=result;provider=count('youtube')>count('spotify')?'youtube':'spotify';
   root.replaceChildren();
   const heading=make('div','music-heading');heading.append(make('div','music-kicker','03 / REPRODUCCIÓN'),make('h2','music-title','Escuchá tu fragmento'));
   const tabs=make('div','music-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Plataforma');
   const st=make('button','music-tab','SPOTIFY');st.id='music-tab-spotify';st.type='button';st.setAttribute('role','tab');
   const yt=make('button','music-tab','YOUTUBE');yt.id='music-tab-youtube';yt.type='button';yt.setAttribute('role','tab');
   st.addEventListener('click',()=>{provider='spotify';renderProvider();});yt.addEventListener('click',()=>{provider='youtube';renderProvider();});tabs.append(st,yt);
   const content=make('div','music-provider-content');content.id='music-provider-content';
   const host=make('div','music-player-embed');host.id='music-player-embed';host.setAttribute('aria-live','polite');
   root.append(heading,make('p','music-lead','Elegí dónde escuchar las canciones de tu selección.'),tabs,content,host);
   renderProvider();
 }
 function play(trackId){
   if(!selection)return;const track=selection.playlist.find(t=>t.track_id===trackId);if(!track)return;
   const links=linksFor(track);
   if(links.spotify){provider='spotify';renderProvider();playSpotify(trackId);}
   else if(links.youtube){provider='youtube';renderProvider();playYoutube([trackId]);}
   $('reproductor')?.scrollIntoView({behavior:'smooth',block:'nearest'});
 }
 function reset(){clearPlayer();selection=null;currentId=null;$('reproductor')?.replaceChildren();}
 window.FRAGMENT07_PLAYER={render,play,reset};
})();
