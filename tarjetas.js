/* FRAGMENT_07 v0.7 — tarjetas generadas localmente en Canvas (PNG).
 * Tres lenguajes gráficos con CRT; el perfil procede de las siete respuestas.
 * No usa API externa, datos personales ni fotografías de terceros.
 */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const make=(tag,cl,text)=>{const el=document.createElement(tag);if(cl)el.className=cl;if(text!==undefined)el.textContent=text;return el;};
  const DATA=window.FRAGMENT07_DATA;
  const ENGINE=window.FRAGMENT07_ENGINE;
  const emotionNames={melancolia:'MELANCOLÍA',ansiedad:'ANSIEDAD',intensidad:'INTENSIDAD',nostalgia:'NOSTALGIA',introspeccion:'INTROSPECCIÓN',esperanza:'ESPERANZA',vacio:'VACÍO'};
  const archetypes=[
    {name:'INTERFERENCIA',line:'La señal vibra entre pensamiento y tensión.',ideal:[45,90,63,38,75,32,43]},
    {name:'LATENCIA',line:'Lo que parece quieto todavía está ocurriendo.',ideal:[55,40,20,55,95,40,75]},
    {name:'SOBRECARGA',line:'Demasiada energía para permanecer inmóvil.',ideal:[28,89,96,25,40,30,38]},
    {name:'DERIVA',line:'Un recorrido a través de lo que permanece.',ideal:[90,25,35,78,80,38,50]},
    {name:'UMBRAL',line:'Entre la incertidumbre y la próxima luz.',ideal:[35,60,58,36,70,80,32]},
    {name:'FRACTURA',line:'Las partes dispersas también forman un pulso.',ideal:[75,63,84,40,50,14,90]},
    {name:'ECO',line:'Hay recuerdos que todavía tienen frecuencia.',ideal:[80,22,35,98,76,42,40]},
    {name:'PULSO',line:'Seguí la frecuencia de lo que está por venir.',ideal:[15,26,95,20,35,88,12]},
    {name:'ALIVIO PARCIAL',line:'Una pausa posible dentro de la intensidad.',ideal:[48,20,30,45,90,95,18]},
    {name:'VÉRTICE',line:'Todas las direcciones convergen en un punto.',ideal:[40,52,93,25,78,60,50]}
  ];
  const dims=['melancolia','ansiedad','intensidad','nostalgia','introspeccion','esperanza','vacio'];
  const C={bg:'#0c0d10',bg2:'#16171b',white:'#f1efeb',red:'#d53a34',muted:'#94979f',line:'#43444b'};
  let selection=null;
  let identity=null;
  let canvas=null;
  let currentStyle='dossier',currentFormat='story';
  let generation=0;
  function averageEmotions(result){
    const target=ENGINE.buildTarget(result.answers).target.emotions;
    const picks=result.playlist.map(t=>DATA.tracks.find(x=>x.id===t.track_id)).filter(Boolean);
    const values={};
    for(const dim of dims){
      const songAverage=picks.reduce((sum,t)=>sum+(t.emotions?.[dim]??50),0)/Math.max(picks.length,1);
      // 65% respuestas del oyente, 35% matiz de los 5 tracks; solo presentación.
      values[dim]=Math.round((target[dim]??songAverage)*.65+songAverage*.35);
    }
    return values;
  }
  function classify(result){
    const values=averageEmotions(result);
    const ranked=archetypes.map(x=>({x,score:dims.reduce((sum,key,i)=>sum+Math.pow(values[key]-x.ideal[i],2),0)}))
      .sort((a,b)=>a.score-b.score);
    // Detectar extremos expresivos antes de asignar el arquetipo por cercanía.
    // Se evita que SOBRECARGA y FRACTURA queden absorbidos por perfiles vecinos.
    let a=ranked[0].x;
    if(values.intensidad>=68 && values.ansiedad>=57 && values.intensidad+values.ansiedad>=132) a=archetypes[2];
    else if(values.vacio>=66 && values.melancolia>=45 && (values.intensidad>=45 || values.ansiedad>=43)) a=archetypes[5];
    const top=dims.slice().sort((l,r)=>values[r]-values[l]).slice(0,3);
    const id=DATA.questions.map(q=>result.answers[q.id]||'a').join('').toUpperCase();
    return {name:a.name,line:a.line,top:top.map(key=>({key,label:emotionNames[key],value:values[key]})),id:'F07-'+id,profile:values};
  }
  function seedFrom(result){const id=result.playlist.map(t=>t.track_id).join('|')+DATA.questions.map(q=>result.answers[q.id]).join('');let h=2166136261;for(let i=0;i<id.length;i++){h^=id.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
  function line(ctx,x1,y1,x2,y2,color,width=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  function font(size,bold=false){return `${bold?'bold ':''}${size}px ${bold?'"Press Start 2P", ':''}monospace`;}
  function text(ctx,str,x,y,size=18,color=C.white,bold=false,maxWidth=910){ctx.fillStyle=color;ctx.font=font(size,bold);ctx.textBaseline='alphabetic';ctx.fillText(String(str),x,y,maxWidth);}
  function fitText(ctx,str,x,y,maxW,start=44,min=18,bold=true,color=C.white){
    let fs=start;ctx.font=font(fs,bold);
    while(ctx.measureText(str).width>maxW&&fs>min){fs-=2;ctx.font=font(fs,bold);}
    text(ctx,str,x,y,fs,color,bold,maxW);
  }
  function background(ctx,w,h,style,rand){
    const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,style==='poster'?'#121317':'#090a0c');g.addColorStop(.55,'#18191e');g.addColorStop(1,'#070809');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='rgba(255,255,255,.07)';ctx.lineWidth=1;ctx.strokeRect(42,42,w-84,h-84);
    if(style==='dossier'){
      for(let i=0;i<14;i++)line(ctx,90+i*70,195,90+i*70,h-130,'rgba(245,245,245,.022)',1);
      for(let i=0;i<14;i++)line(ctx,74,220+i*96,w-75,220+i*96,'rgba(245,245,245,.022)',1);
      ctx.fillStyle=C.red;ctx.fillRect(42,42,7,h-84);
    }else if(style==='terminal'){
      ctx.fillStyle='#1c1215';ctx.fillRect(65,185,w-130,h-300);
      ctx.strokeStyle='rgba(213,58,52,.25)';ctx.strokeRect(70,190,w-140,h-310);
      for(let i=0;i<25;i++)line(ctx,90+i*38,200,90+i*38,h-140,'rgba(255,255,255,.023)');
    }else{
      ctx.fillStyle='#d53a34';ctx.fillRect(w-93,42,51,51);ctx.fillStyle='#f1efeb';ctx.fillRect(62,42,12,52);
      for(let i=0;i<5;i++)line(ctx,50,h*.42+i*60,w-50,h*.42+i*60,'rgba(245,245,245,.04)');
    }
    for(let i=0;i<630;i++){
      const x=Math.floor(rand()*w),y=Math.floor(rand()*h);ctx.fillStyle=rand()>.85?'rgba(213,58,52,.105)':'rgba(241,239,235,.038)';ctx.fillRect(x,y,1+rand()*3,1+rand()*3);
    }
  }
  function crt(ctx,w,h){
    ctx.save();ctx.globalAlpha=.38;
    for(let y=0;y<h;y+=5){ctx.fillStyle='rgba(0,0,0,.20)';ctx.fillRect(0,y,w,2);}
    const shade=ctx.createRadialGradient(w/2,h/2,h*.05,w/2,h/2,Math.max(w,h)*.80);
    shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.29)');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);ctx.restore();
  }
  function motif(ctx,style,top,bottom,profile,rand){
    const cx=540,cy=(top+bottom)/2,height=bottom-top;
    ctx.save();ctx.beginPath();ctx.rect(84,top,912,height);ctx.clip();
    // Forma abstracta generada a partir de las intensidades del perfil musical.
    if(style==='dossier'){
      line(ctx,95,cy,982,cy,'rgba(235,235,235,.17)',2);
      ctx.beginPath();ctx.strokeStyle=C.white;ctx.lineWidth=4;
      for(let i=0;i<=780;i+=3){
        const a=i/780;const t=i*.095;
        const energy=(profile.intensidad*.56+profile.ansiedad*.44)/100;
        const wave=Math.sin(t)*Math.cos(t*.24)*(.55+.45*Math.sin(t*.09))*(height*.38*energy);
        const x=145+i,y=cy+wave;
        i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
      }ctx.stroke();
      for(let i=0;i<33;i++){
        const x=165+i*24,yy=cy+(rand()-.5)*height*.58;
        line(ctx,x,yy-12,x,yy+12,'rgba(213,58,52,.58)',3);
      }
      text(ctx,'SPECTRUM / 07',105,bottom-14,20,C.muted,false);
    }else if(style==='terminal'){
      for(let k=0;k<12;k++){
        ctx.beginPath();ctx.strokeStyle=k%3===0?'rgba(213,58,52,.65)':'rgba(241,239,235,.15)';ctx.lineWidth=k%3===0?4:2;
        ctx.ellipse(cx,cy,145+k*17,Math.min(height*.47,65+k*20),k*.07,0,Math.PI*2);ctx.stroke();
      }
      ctx.fillStyle=C.red;ctx.fillRect(cx-8,cy-8,16,16);
      for(let i=0;i<30;i++){const y=top+rand()*height;line(ctx,90+rand()*100,y,wRand(rand),y,'rgba(255,255,255,.10)',1);}
      text(ctx,'[ EMOTIONAL TRACE DETECTED ]',107,bottom-13,17,C.muted);
    }else{
      for(let i=0;i<11;i++){
        const x=155+i*80;
        const level=i%3===0?profile.intensidad:i%3===1?profile.esperanza:profile.ansiedad;
        const maxBar=height*.8;
        ctx.fillStyle=i%3===0?C.red:'rgba(240,241,238,.85)';
        ctx.fillRect(x,cy+(maxBar*level/100)/2*-1,32,maxBar*level/100);
      }
      ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=2;
      ctx.strokeRect(130,top+18,824,height-36);
      text(ctx,'SIGNAL_07 / PERSONAL FREQUENCY',140,bottom-28,15,C.muted);
    }
    ctx.restore();
    function wRand(random){return 800+random()*150;}
  }
  function draw(){
    if(!selection||!canvas||!identity)return;
    const isStory=currentFormat==='story';const w=1080,h=isStory?1920:1080;
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const r=rng(seedFrom(selection));
    background(ctx,w,h,currentStyle,r);
    text(ctx,'F_07  /  NEO TOXIC',91,112,26,C.white,true);
    text(ctx,'ARCHIVE SYSTEM  //  2026',91,157,19,C.muted);
    text(ctx,'RESULT GENERATED',734,110,13,C.red,true,265);
    line(ctx,90,190,990,190,'rgba(241,239,235,.29)',2);
    // Mantener las tres estéticas originales. El título fijo identifica la tarjeta;
    // el arquetipo emocional personalizado pasa a ser un subtítulo.
    const name=identity.name;
    // El lienzo cuadrado requiere su propia grilla vertical: con la distribución
    // anterior, "REGISTRO EMOCIONAL" quedaba bajo el título de 60 px.
    // Reservar bandas independientes también para el arquetipo y la descripción.
    // Se mantienen colores, fuentes, motivos, efecto CRT y la composición original.
    const layout=isStory
      ? {kicker:255,title:342,subtitle:402,description:458,motifTop:515,motifBottom:1060}
      : {kicker:240,title:334,subtitle:398,description:448,motifTop:484,motifBottom:627};
    if(currentStyle==='poster'){
      text(ctx,'REGISTRO / 07',90,layout.kicker,22,C.red,true);
    }else if(currentStyle==='terminal'){
      text(ctx,'> REGISTRO EMOCIONAL :',90,layout.kicker-3,23,C.red);
    }else{
      text(ctx,'REGISTRO EMOCIONAL / '+identity.id,90,layout.kicker,19,C.red);
    }
    fitText(ctx,'MI FRAGMENTO',86,layout.title,915,60,38,true,C.white);
    fitText(ctx,name,90,layout.subtitle,915,33,20,true,C.red);
    fitText(ctx,identity.line,90,layout.description,845,23,16,false,C.muted);
    motif(ctx,currentStyle,layout.motifTop,layout.motifBottom,identity.profile,r);
    const sectionY=isStory?1162:682;
    text(ctx,'SELECCIÓN / 05 TRACKS',90,sectionY,22,C.red,true);
    line(ctx,90,sectionY+24,990,sectionY+24,'rgba(241,239,235,.32)',2);
    const gap=isStory?101:56;
    selection.playlist.forEach((t,i)=>{
      const y=sectionY+80+i*gap;
      text(ctx,String(i+1).padStart(2,'0'),90,y,isStory?30:24,C.red,true);
      const txt=t.title.length>33?t.title.slice(0,30)+'…':t.title;
      fitText(ctx,txt.toUpperCase(),172,y,800,isStory?30:24,isStory?19:16,false,C.white);
      if(isStory)text(ctx,t.release.toUpperCase().slice(0,46),173,y+34,18,C.muted);
      if(i!==4)line(ctx,90,y+gap-30,990,y+gap-30,'rgba(241,239,235,.13)');
    });
    const emoY=isStory?1780:1010;
    if(isStory){
      const e=identity.top.slice(0,2).map(v=>v.label).join(' / ');
      fitText(ctx,'FRECUENCIAS: '+e,90,emoY,900,20,16,false,C.muted);
      line(ctx,90,emoY+24,990,emoY+24,'rgba(241,239,235,.2)');
      text(ctx,'FRAGMENT07.VERCEL.APP',90,emoY+69,20,C.white,true);
      text(ctx,identity.id,775,emoY+69,18,C.red);
    }else{
      text(ctx,'FRAGMENT07.VERCEL.APP',90,1035,19,C.muted);
      text(ctx,identity.id,760,1035,18,C.red);
    }
    crt(ctx,w,h);
    canvas.setAttribute('aria-label',`Tarjeta ${currentStyle} con perfil ${identity.name} y cinco canciones`);
  }
  function updateLater(){const current=++generation;Promise.resolve(document.fonts?.ready).catch(()=>{}).then(()=>{if(current===generation)draw();});draw();}
  function render(result){
    selection=result;identity=classify(result);
    const host=$('fragment-card');if(!host)return;
    host.replaceChildren();
    host.append(make('p','card-kicker','05 / TARJETA PERSONAL'),make('h2','card-heading','MI FRAGMENTO'),make('p','card-subheading','Descargá una pieza creada a partir de tus siete respuestas y las cinco canciones seleccionadas.'));
    const idbox=make('div','card-archetype');idbox.append(make('strong',null,identity.name),make('span',null,identity.line));host.append(idbox);
    const controls=make('div','card-controls');
    function makeSelect(caption,options,value,handler){
      const label=make('label','card-control',caption);const select=make('select','card-select');
      for(const [id,name] of options){const option=make('option',null,name);option.value=id;select.append(option);}
      select.value=value;select.addEventListener('change',()=>handler(select.value));label.append(select);controls.append(label);
      return select;
    }
    makeSelect('ESTÉTICA',[['dossier','01 / ARCHIVO'],['terminal','02 / TERMINAL CRT'],['poster','03 / PÓSTER']],currentStyle,v=>{currentStyle=v;updateLater();});
    makeSelect('FORMATO',[['story','HISTORIA · 1080 × 1920'],['square','CUADRADO · 1080 × 1080']],currentFormat,v=>{currentFormat=v;updateLater();});
    host.append(controls);
    const shell=make('div','card-preview-shell');canvas=make('canvas','fragment-card-canvas');canvas.setAttribute('role','img');shell.append(canvas);host.append(shell);
    const actions=make('div','card-actions');const button=make('button','card-download','↓ DESCARGAR TARJETA PNG');button.type='button';
    button.addEventListener('click',()=>{
      if(!canvas||!selection)return;
      const link=document.createElement('a');const name=`FRAGMENT_07_${identity.name.replace(/\s+/g,'_')}_${currentStyle}_${currentFormat}.png`;
      function save(url){link.href=url;link.download=name;document.body.append(link);link.click();link.remove();}
      if(canvas.toBlob){canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);save(url);setTimeout(()=>URL.revokeObjectURL(url),5000);},'image/png');}
      else save(canvas.toDataURL('image/png'));
    });
    actions.append(button);host.append(actions);
    host.append(make('p','card-disclaimer','El nombre es una interpretación artística de las respuestas, no una evaluación psicológica. El efecto CRT se incluye en el PNG.'));
    updateLater();
  }
  function reset(){selection=null;identity=null;canvas=null;generation++;}
  window.FRAGMENT07_CARDS={render,reset,classify,getIdentity:()=>identity};
})();
