/* FRAGMENT_07 v0.7 — RANDOM FRAGMENT: catálogo activo, emociones del motor,
 * embeds oficiales y segmentos SC II DELUXE exclusivos del continuous mix. */
(() => {
  'use strict';
  const data=window.FRAGMENT07_DATA;
  const links=window.FRAGMENT07_CONFIG?.trackLinks||{};
  const excluded=new Set(data.config.excluded_from_recommendations||[]);
  const eligible=data.tracks.filter(t=>t.status==='scored'&&t.emotions&&t.sound&&!excluded.has(t.id));
  const label={melancolia:'MELANCOLÍA',ansiedad:'ANSIEDAD',intensidad:'INTENSIDAD',nostalgia:'NOSTALGIA',introspeccion:'INTROSPECCIÓN',esperanza:'ESPERANZA',vacio:'VACÍO EMOCIONAL'};
  let selected=null;
  let opened=false;
  const $=id=>document.getElementById(id);
  const node=(tag,cl,text)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(text!==undefined)n.textContent=text;return n;};
  const stamp=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  function trackId(url){
    try{const u=new URL(url);if(u.protocol!=='https:'||u.hostname!=='open.spotify.com')return null;
      return u.pathname.match(/^\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]{22})\/?$/)?.[1]||null;
    }catch(_){return null;}
  }
  function ytId(url){
    try{const u=new URL(url);if(u.protocol!=='https:')return null;
      let id=null;
      if(['youtu.be','www.youtu.be'].includes(u.hostname))id=u.pathname.slice(1).split('/')[0];
      else if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(u.hostname)) id=u.pathname==='/watch'?u.searchParams.get('v'):(u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)||[])[1];
      return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null;
    }catch(_){return null;}
  }
  function emotions(track){
    return Object.entries(track.emotions||{})
      .filter(([key,val])=>Object.prototype.hasOwnProperty.call(label,key)&&typeof val==='number')
      .sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3);
  }
  function buttonLink(text,url){
    const a=node('a','random-link',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function frame(src,title,cl,height){
    const f=node('iframe',cl);f.src=src;f.title=title;f.loading='lazy';f.referrerPolicy='strict-origin-when-cross-origin';
    f.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';f.setAttribute('allowfullscreen','');
    f.height=String(height);return f;
  }
  function render(track){
    selected=track;
    const host=$('random-result');if(!host)return;
    host.replaceChildren();
    const media=links[track.id]||{};
    const sId=trackId(media.spotify),yId=ytId(media.youtube);
    const seg=media.youtubeSegment;
    const validSeg=yId&&seg&&Number.isInteger(seg.startSeconds)&&Number.isInteger(seg.endSeconds)&&seg.endSeconds>seg.startSeconds;
    const header=node('div','random-track-id');
    header.append(node('span',null,'SEÑAL ENCONTRADA / '+String(eligible.length).padStart(2,'0')+' ENTRADAS'),node('span',null,'NEO TOXIC // '+track.year));
    const title=node('h2','random-track-title',track.title);
    const release=node('p','random-release',`${track.release} · ${track.variant||'Original'}`);
    const emotionTitle=node('h3','random-emotions-title','CARGA EMOCIONAL PREDOMINANTE');
    const chips=node('div','random-emotions');
    emotions(track).forEach(([key,val],i)=>{
      const chip=node('span','random-emotion');
      chip.append(node('b',null,String(i+1).padStart(2,'0')+' / '+label[key]),node('small',null,`${val} / 100`));
      chips.append(chip);
    });
    host.append(header,title,release,emotionTitle,chips);
    const grid=node('div','random-players-grid');
    const spotify=node('section','random-provider');
    spotify.append(node('h3',null,'SPOTIFY / PREVIEW'));
    if(sId){
      spotify.append(frame(`https://open.spotify.com/embed/track/${sId}`,`Spotify: ${track.title}`,'random-spotify-iframe',152));
      spotify.append(buttonLink('ABRIR EN SPOTIFY ↗',media.spotify));
    }else spotify.append(node('p','random-unavailable','Sin enlace individual de Spotify.'));
    const youtube=node('section','random-provider');
    youtube.append(node('h3',null,'YOUTUBE / PREVIEW'));
    if(yId){
      const extra=validSeg?`?start=${seg.startSeconds}&end=${seg.endSeconds}&rel=0&playsinline=1`:'?rel=0&playsinline=1';
      youtube.append(frame('https://www.youtube-nocookie.com/embed/'+yId+extra,`YouTube: ${track.title}`,'random-youtube-iframe',240));
      youtube.append(buttonLink('ABRIR EN YOUTUBE ↗',validSeg?`https://www.youtube.com/watch?v=${yId}&t=${seg.startSeconds}s`:media.youtube));
      if(validSeg)youtube.append(node('p','random-mix-note',`SC II DELUXE / CONTINUOUS MIX · ${stamp(seg.startSeconds)}–${stamp(seg.endSeconds)} · Este corte no corresponde a la duración oficial.`));
    }else youtube.append(node('p','random-unavailable','Este track aún no tiene video vinculado.'));
    grid.append(spotify,youtube);host.append(grid);
  }
  function indexRandom(max){
    if(window.crypto?.getRandomValues){const value=new Uint32Array(1);window.crypto.getRandomValues(value);return value[0]%max;}
    return Math.floor(Math.random()*max);
  }
  function roll(){
    if(!eligible.length)return;
    let next=eligible[indexRandom(eligible.length)];
    if(eligible.length>1&&next.id===selected?.id){const at=eligible.findIndex(t=>t.id===next.id);next=eligible[(at+1+indexRandom(eligible.length-1))%eligible.length];}
    render(next);
  }
  function open(){if(!opened){opened=true;roll();}}
  window.FRAGMENT07_RANDOM={open,roll,eligibleCount:eligible.length,getSelected:()=>selected,selectForTest:id=>{const track=eligible.find(t=>t.id===id);if(track)render(track);}};
})();
