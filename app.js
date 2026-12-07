/* FRAGMENT_07 — interfaz sin bibliotecas externas. Funciona también abriendo index.html. */
(() => {
 'use strict';
 const data = window.FRAGMENT07_DATA;
 const engine = window.FRAGMENT07_ENGINE;
 const config = window.FRAGMENT07_CONFIG || {};
 if (!data || !engine) { document.body.textContent = 'No se pudo cargar el catálogo o el motor de recomendaciones.'; return; }
 const qCount = data.questions.length;
 const letters = ['a','b','c','d'];
 const answers = {};
 let index = 0;
 let lastResult = null;
 let transitioning = false;
 let resultTrackObserver = null;
 const historyKey = 'fragment07_history_v07';
 const $ = id => document.getElementById(id);
 const el = (tag, cls, text) => { const e=document.createElement(tag); if(cls)e.className=cls; if(text!=null)e.textContent=text; return e; };
 const escapeAttr = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const fmt = n => String(n).padStart(2,'0');
 const safeJsonParse = raw => { try { return JSON.parse(raw); } catch(_e){ return null; } };
 const currentCode = () => data.questions.map(q=>answers[q.id] || '').join('');
 function loadHistory(){
   // localStorage puede estar restringido (modo privado o políticas del navegador).
   try {
     const parsed = safeJsonParse(window.localStorage.getItem(historyKey));
     return Array.isArray(parsed) ? parsed.filter(item => item && /^[abcd]{7}$/.test(item.code || '')).slice(0,3) : [];
   } catch(_e) { return []; }
 }
 function saveHistory(result){
   if(!result) return;
   const code = currentCode();
   if(!/^[abcd]{7}$/.test(code)) return;
   const entry = {
     code,
     headline: result.headline || 'MI FRAGMENTO',
     subtitle: result.subtitle || '',
     tracks: Array.isArray(result.playlist) ? result.playlist.slice(0,3).map(t => t.title) : [],
     createdAt: new Date().toISOString()
   };
   const next = [entry, ...loadHistory().filter(item => item.code !== code)].slice(0,3);
   try { window.localStorage.setItem(historyKey, JSON.stringify(next)); } catch(_e) {}
 }
 function openHistoryEntry(code){
   if(!/^[abcd]{7}$/.test(code)) return;
   data.questions.forEach((q,i)=>{ answers[q.id] = code[i]; });
   index = 0;
   switchPanel('experience');
   try { renderResult(engine.recommend({...answers}), false); }
   catch(err){ showToast(err?.message || 'No se pudo recuperar ese fragmento.'); }
 }
 function createHistoryList(list,items){
   list.replaceChildren();
   items.forEach((item,idx)=>{
     const button = el('button','history-item');
     button.type = 'button';
     button.addEventListener('click',()=>openHistoryEntry(item.code));
     const top = el('span','history-item-top', `FRAGMENTO ${fmt(idx+1)}`);
     const title = el('strong','history-item-title', item.headline || 'MI FRAGMENTO');
     const meta = el('span','history-item-meta', (item.tracks || []).join(' · ') || 'Volver a abrir selección');
     const arrow = el('span','history-item-arrow','↗');
     button.append(top,title,meta,arrow);
     list.append(button);
   });
 }
 function renderHistory(){
   const items=loadHistory();
   const block=$('history-block');
   const list=$('history-list');
   if(block && list){
     block.hidden=!items.length;
     createHistoryList(list,items);
   }
   const area=$('result-history-area');
   const resultList=$('result-history-list');
   const count=$('result-history-count');
   if(area && resultList){
     area.hidden=!items.length;
     createHistoryList(resultList,items);
     if(count)count.textContent=`${fmt(items.length)} / 03`;
   }
 }
 function collapseResultHistory(){
   const btn=$('result-history-toggle');
   const list=$('result-history-list');
   if(btn && list){ btn.setAttribute('aria-expanded','false'); list.hidden=true; }
 }
 function setupTrackReveal(list){
   if(resultTrackObserver){ resultTrackObserver.disconnect(); resultTrackObserver=null; }
   if(!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const rows=[...list.querySelectorAll('.track')];
   const observer=new IntersectionObserver(entries=>{
     for(const entry of entries){
       if(!entry.isIntersecting)continue;
       entry.target.classList.remove('track-reveal-pending');
       entry.target.classList.add('track-reveal-visible');
       observer.unobserve(entry.target);
     }
   },{threshold:0.10,rootMargin:'0px 0px -12px 0px'});
   resultTrackObserver=observer;
   rows.forEach((row,i)=>{
     row.style.setProperty('--reveal-delay',`${i*65}ms`);
     row.classList.add('track-reveal-pending');
     observer.observe(row);
   });
 }
 const spotifyArtist='https://open.spotify.com/intl-es/artist/3pwwZMRAKhhgDO5XsQcEg8';
 const validHttpUrl = (s,domain) => {try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)&&(!domain || (u.hostname===domain || u.hostname.endsWith('.'+domain))) ? u.href : null;}catch(_){return null;}};
 function setupArtist() {
   const link=$('artist-link');
   const artistUrl=validHttpUrl(config.artistWebsite);
   link.href=artistUrl || spotifyArtist;
   link.setAttribute('aria-label',artistUrl?'Visitar enlaces oficiales de Neo Toxic':'Visitar Spotify de Neo Toxic');
   const logo=$('artist-logo');
   if(typeof config.artistLogo==='string' && /^(assets\/[^?#]+\.(png|webp|svg|jpe?g))$/i.test(config.artistLogo)){
     logo.onload=()=>{logo.hidden=false;};logo.onerror=()=>{logo.hidden=true;};logo.src=config.artistLogo;
   }
 }
 function mediaFor(item){return (config.trackLinks && typeof config.trackLinks==='object' && config.trackLinks[item.track_id]) || {};}
 function youtubeId(raw){
   try{const u=new URL(raw);const host=u.hostname.toLowerCase();let id=null;
     if(host==='youtu.be' || host==='www.youtu.be')id=u.pathname.slice(1).split('/')[0];
     else if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(host))id=u.pathname==='/watch'?u.searchParams.get('v'):(u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)||[])[1];
     return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null;
   }catch(_){return null;}
 }
 function spotifyEmbedUrl(raw){
   if(typeof raw!=='string')return null;
   try{
     const u=new URL(raw);
     if(u.protocol!=='https:' || u.hostname!=='open.spotify.com')return null;
     if(!/^\/embed\/(album|track|playlist|episode)\/[a-zA-Z0-9]+\/?$/.test(u.pathname))return null;
     return u.href;
   }catch(_){return null;}
 }
 function closeOtherPreviews(){
   document.querySelectorAll('.track-preview').forEach(n=>n.remove());
   document.querySelectorAll('.preview-toggle').forEach(b=>{
     b.textContent=b.dataset.label||'▶ VER PREVIEW';
     b.setAttribute('aria-expanded','false');
   });
 }
 function showPreview(btn,row,media,title){
   const open=row.querySelector('.track-preview');
   if(open){
     open.remove();btn.textContent=btn.dataset.label||'▶ VER PREVIEW';
     btn.setAttribute('aria-expanded','false');return;
   }
   closeOtherPreviews();
   const spotifySrc=spotifyEmbedUrl(media.spotifyEmbed);
   const youtubeVideo=spotifySrc?null:youtubeId(media.youtube);
   if(!spotifySrc&&!youtubeVideo)return;
   const wrap=el('div','track-preview');
   const frame=el('iframe');
   frame.loading='lazy';
   frame.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
   frame.setAttribute('allowfullscreen','');
   frame.referrerPolicy='strict-origin-when-cross-origin';
   if(spotifySrc){
     frame.src=spotifySrc;
     frame.className='spotify-frame';
     frame.height='152';
     frame.title=`Reproductor oficial de Spotify del lanzamiento ${title}`;
     wrap.append(frame,el('div','preview-caption','Reproductor oficial de Spotify. Puede requerir iniciar sesión para escuchar más de una vista previa.'));
   }else{
     const s=Number.isInteger(media.previewStart)&&media.previewStart>=0?media.previewStart:0;
     const e=Number.isInteger(media.previewEnd)&&media.previewEnd>s?media.previewEnd:s+30;
     const params=new URLSearchParams({start:String(s),end:String(e),rel:'0'});
     if(['https:','http:'].includes(location.protocol))params.set('origin',location.origin);
     frame.src=`https://www.youtube.com/embed/${youtubeVideo}?${params}`;
     frame.title=`Vista previa de ${title}, desde YouTube`;
     wrap.append(frame,el('div','preview-caption','Fragmento de YouTube. La reproducción depende de la disponibilidad y los permisos del video.'));
   }
   row.append(wrap);
   btn.textContent='✕ CERRAR REPRODUCTOR';
   btn.setAttribute('aria-expanded','true');
 }

 const focusTop = () => {};

 let currentPanel = 'experience';
 let panelBeforeArchive = 'experience';
 function switchPanel(panel){
   if(currentPanel==='random'&&panel!=='random')window.FRAGMENT07_RANDOM?.cancel();
   currentPanel=panel;
   const isExp=panel==='experience',isAbout=panel==='about',isRandom=panel==='random',isArchive=panel==='archive';
   const aboutBtn=$('about-open-btn'),randomBtn=$('random-open-btn');
   aboutBtn.classList.toggle('active',isAbout);
   randomBtn.classList.toggle('active',isRandom);
   aboutBtn.setAttribute('aria-expanded',String(isAbout));
   randomBtn.setAttribute('aria-expanded',String(isRandom));
   for(const [name,id] of [['experience','experience-panel'],['about','about-panel'],['random','random-panel'],['archive','archive-panel']]){
     const view=$(id);view.hidden=name!==panel;view.classList.toggle('active',name===panel);
   }
   // La galería ocupa el ancho completo; el USB y el quiz vuelven sin perder su estado.
   document.querySelector('.main-layout').classList.toggle('archive-open',isArchive);
   if(isArchive){
     const frame=$('archive-iframe');
     if(!frame.hasAttribute('src')) frame.src=frame.dataset.src;
     setStateText('ARCHIVO');
   }else if(isRandom){setStateText('AZAR');window.FRAGMENT07_RANDOM?.open();}
   else if(isAbout)setStateText('ARCHIVO');
   else setStateText($('result-view').hidden ? 'EN PROCESO' : 'COMPLETADO');
 }
 function openArchive(){
   if(currentPanel==='archive')return;
   panelBeforeArchive=currentPanel;
   switchPanel('archive');
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   window.scrollTo({top:0,behavior:reduced?'auto':'smooth'});
 }
 function closeArchive(){
   switchPanel(panelBeforeArchive==='archive'?'experience':panelBeforeArchive);
   window.scrollTo({top:0,behavior:'auto'});
 }
 function setStateText(s) { $('visual-state').textContent=s; }
 function showToast(message) {const t=$('toast');t.textContent=message;t.hidden=false;clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>{t.hidden=true;},2800);}
 function updateUrl() {
   const filled = data.questions.every(q=>letters.includes(answers[q.id]));
   const hash=filled ? 'fragment='+data.questions.map(q=>answers[q.id]).join('') : '';
   try {history.replaceState(null,'',location.pathname+location.search+(hash?'#'+hash:''));}catch(_e){}
 }
 function renderQuestion() {
   $('intro-view').hidden=true;$('result-view').hidden=true;$('questions-view').hidden=false;
   $('questions-view').classList.remove('is-exiting','is-entering');
   const q=data.questions[index];
   $('step-label').textContent=`PREGUNTA ${fmt(index+1)} / ${fmt(qCount)}`;
   $('percent-label').textContent=Math.round((index+1)/qCount*100)+'%';
   $('progressbar').setAttribute('aria-valuenow',index+1);
   $('progress-fill').style.width=`${(index+1)/qCount*100}%`;
   $('question-index').textContent=`${fmt(index+1)} — ${fmt(qCount)}`;
   $('question-heading').textContent=q.text;
   const choices=$('choices');choices.replaceChildren();
   q.options.forEach((o,k)=>{
     const b=el('button','choice');b.type='button';b.setAttribute('aria-pressed',String(answers[q.id]===o.id));
     if(answers[q.id]===o.id)b.classList.add('selected');
     b.append(el('span','choice-code',fmt(k+1)),el('span','choice-text',o.text),el('span','choice-arrow',answers[q.id]===o.id?'●':'↗'));
     b.addEventListener('click',()=>{
       answers[q.id]=o.id;
       [...choices.children].forEach((node,j)=>{
         const active=j===k;node.classList.toggle('selected',active);
         node.setAttribute('aria-pressed',String(active));
         node.querySelector('.choice-arrow').textContent=active?'●':'↗';
       });
       $('next-btn').disabled=false;
       b.classList.remove('chosen-now');void b.offsetWidth;b.classList.add('chosen-now');
     });
     choices.append(b);
   });
   $('back-btn').disabled=index===0;
   $('next-btn').disabled=!answers[q.id];
   $('next-btn').firstChild.textContent=index===qCount-1?'VER MI FRAGMENTO ':'CONTINUAR ';
   setStateText('EN PROCESO');
   const qwrap=document.querySelector('.question-wrap');qwrap.classList.remove('changing');void qwrap.offsetWidth;qwrap.classList.add('changing');
   // Fade de entrada explícito después de cambiar el contenido; así no depende de la animación inicial .screen.
   if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
     void $('questions-view').offsetWidth;
     $('questions-view').classList.add('is-entering');
   }
 }
 function spotifySearch(title) {
   const query='Neo Toxic '+title;
   return 'https://open.spotify.com/search/'+encodeURIComponent(query);
 }
 function youtubeSearch(title) {return 'https://www.youtube.com/results?search_query='+encodeURIComponent('Neo Toxic '+title);}
 function renderResult(result, remember = true) {
   lastResult=result;
   $('intro-view').hidden=true;$('questions-view').hidden=true;$('result-view').hidden=false;
   setStateText('COMPLETADO');
   const list=$('playlist');list.replaceChildren();
   result.playlist.forEach((item,i)=>{
     const row=el('article','track');row.append(el('div','track-no',fmt(i+1)));
     const info=el('div','track-main');
     info.append(el('div','track-title',item.title),el('div','track-release',item.release+' · '+item.variant));
     info.append(el('p','track-reason',item.reason));
     const right=el('div','track-right');
     const score=el('span','affinity');score.append(el('strong',null,`${item.compatibility}%`),document.createTextNode(' AFINIDAD'));
     const media=mediaFor(item);
     const links=el('div','track-links');
     const spotify=el('a',null,'SPOTIFY ↗');spotify.href=validHttpUrl(media.spotify,'spotify.com') || spotifySearch(item.title);spotify.target='_blank';spotify.rel='noopener noreferrer';spotify.title=validHttpUrl(media.spotify,'spotify.com')?'Abrir el lanzamiento oficial en Spotify':'Buscar esta canción en Spotify';
     const youtube=el('a',null,'YOUTUBE ↗');
     const youtubeExact=(youtubeId(media.youtube) && validHttpUrl(media.youtube)) || null;
     const mixSegment=media.youtubeSegment;
     youtube.href=youtubeExact && mixSegment && Number.isInteger(mixSegment.startSeconds) ? `${youtubeExact}&t=${mixSegment.startSeconds}s` : (youtubeExact || youtubeSearch(item.title));
     youtube.target='_blank';youtube.rel='noopener noreferrer';
     youtube.title=youtubeExact?(mixSegment?'Abrir el continuous mix desde el segmento de esta canción':'Abrir el video oficial en YouTube'):'Buscar esta canción en YouTube';
     links.append(spotify,youtube);right.append(score,links);
     // Abrir el reproductor integrado solamente para enlaces oficiales confirmados.
     const exactSpotify=typeof media.spotifyEmbed==='string' && spotifyEmbedUrl(media.spotifyEmbed);
     const directTrack=validHttpUrl(media.spotify,'spotify.com') && /open\.spotify\.com\/track\/[a-zA-Z0-9]+/.test(media.spotify);
     if(exactSpotify || directTrack || youtubeId(media.youtube)) {
       const listen=el('button','preview-toggle','▶ ESCUCHAR AQUÍ');listen.type='button';
       listen.addEventListener('click',()=>window.FRAGMENT07_PLAYER?.play(item.track_id));
       info.append(listen);
     }
     row.append(info,right);list.append(row);
   });
   window.FRAGMENT07_PLAYER?.render(result);
   window.FRAGMENT07_EXPORT?.render(result);
   window.FRAGMENT07_CARDS?.render(result);
   updateUrl();
   if(remember)saveHistory(result);
   renderHistory();
   collapseResultHistory();
   setupTrackReveal(list);
 }
 function showIntro() {
   $('questions-view').hidden=true;$('result-view').hidden=true;$('intro-view').hidden=false;
   $('intro-view').classList.remove('is-exiting');
   setStateText('LISTO');
   renderHistory();
 }
 function startQuiz() {
   if(transitioning)return;
   $('intro-view').classList.add('is-exiting');
   const delay=window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240;
   transitioning=true;
   setTimeout(()=>{renderQuestion();transitioning=false;},delay);
 }
 function goNext() {
   const q=data.questions[index];if(!answers[q.id]||transitioning)return;
   transitioning=true;
   $('next-btn').disabled=true;
   $('questions-view').classList.remove('is-entering');
   $('questions-view').classList.add('is-exiting');
   const delay=window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240;
   setTimeout(()=>{
     if(index===qCount-1) {
        try {renderResult(engine.recommend({...answers}));} catch(err) {
          $('questions-view').classList.remove('is-exiting');
          $('next-btn').disabled=false;
          showToast(err.message||'Error al calcular el fragmento.');
        }
     } else {index++;renderQuestion();}
     transitioning=false;
   },delay);
 }
 function reset() {window.FRAGMENT07_PLAYER?.reset();window.FRAGMENT07_CARDS?.reset();Object.keys(answers).forEach(k=>delete answers[k]);index=0;lastResult=null;transitioning=false;updateUrl();showIntro();}
 $('start-btn').addEventListener('click',startQuiz);
 $('next-btn').addEventListener('click',goNext);
 $('about-open-btn').addEventListener('click',()=>switchPanel(currentPanel==='about' ? 'experience' : 'about'));
 $('random-open-btn').addEventListener('click',()=>switchPanel(currentPanel==='random' ? 'experience' : 'random'));
 $('random-close-btn').addEventListener('click',()=>switchPanel('experience'));
 $('random-next-btn').addEventListener('click',()=>window.FRAGMENT07_RANDOM?.roll());
 $('about-close-btn').addEventListener('click',()=>switchPanel('experience'));
 ['archive-home-btn','archive-about-btn','archive-footer-btn'].forEach(id => $(id)?.addEventListener('click',openArchive));
 $('archive-close-btn').addEventListener('click',closeArchive);
 $('back-btn').addEventListener('click',()=>{if(!transitioning&&index>0){index--;renderQuestion();}});
 $('repeat-btn').addEventListener('click',reset);
 $('result-history-toggle').addEventListener('click',()=>{
   const list=$('result-history-list');
   const button=$('result-history-toggle');
   const opening=list.hidden;
   list.hidden=!opening;
   button.setAttribute('aria-expanded',String(opening));
 });
 $('copy-btn').textContent = location.protocol==='file:' ? 'COPIAR TRACKLIST ↗' : 'COPIAR ENLACE ↗';
 $('copy-btn').addEventListener('click', async ()=>{
   const local=location.protocol==='file:';
   const text=local && lastResult ? 'FRAGMENT_07 — '+lastResult.headline+'\n'+lastResult.playlist.map(t=>fmt(t.position)+'. '+t.title+' — '+t.release).join('\n')+'\n'+lastResult.closing : location.href;
   const msg=local ? 'Tracklist copiada. El enlace público estará disponible al publicar la web.' : 'Enlace copiado: contiene las 7 respuestas.';
   try { if(navigator.clipboard?.writeText) {await navigator.clipboard.writeText(text);showToast(msg);return;}}catch(_e){}
   const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();let success=false;try{success=document.execCommand('copy')}catch(_e){}t.remove();
   if(success)showToast(msg);else prompt('Copiá este contenido:',text);
 });
 $('download-btn').addEventListener('click',()=>{
    if(!lastResult)return;
    const r=lastResult;
    const lines=['FRAGMENT_07 — NEO TOXIC',r.headline,r.subtitle,'',...r.playlist.map(t=>`${fmt(t.position)}. ${t.title} — ${t.release} (${t.compatibility}% de afinidad)
    ${t.reason}`),'',r.closing,'','La afinidad es una coincidencia musical estimada, no un diagnóstico.'];
    const blob=new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const link=el('a');link.href=url;link.download='mi_fragmento_07.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
 });
 setupArtist();
 renderHistory();
 switchPanel('experience');
 // Enlace #fragment=abcdefg permite abrir directamente una recomendación compartida.
 const matched=location.hash.match(/^#fragment=([abcd]{7})$/);
 if(matched) {
    data.questions.forEach((q,i)=>{answers[q.id]=matched[1][i];});
    try {renderResult(engine.recommend({...answers}));}catch(err){reset();}
 } else {showIntro();}
})();
