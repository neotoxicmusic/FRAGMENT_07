(() => {
  'use strict';
  const releases = window.FRAGMENT07_ARCHIVE;
  if (!Array.isArray(releases) || releases.length !== 11) {
    document.body.textContent = 'No fue posible cargar el archivo histórico.';
    return;
  }
  const rooms = {
    origins: { order: '01', name: 'ORÍGENES', years: '2015—2020', label: 'PRE-CRISIS' },
    crisis:  { order: '02', name: 'CRISIS', years: '2021—2024', label: 'ERA CRISIS' },
    caos:    { order: '03', name: 'CAOS Y ALIVIO', years: '2026', label: 'CAOS Y ALIVIO' }
  };
  const $ = (id) => document.getElementById(id);
  const roomButtons = [...document.querySelectorAll('.room-button')];
  const stage = $('stage');
  const exhibits = $('exhibits');
  const timeline = $('timeline');
  const dialog = $('coverDialog');
  const byRoom = Object.fromEntries(Object.keys(rooms).map(key => [key, releases.filter(r => r.room === key)]));
  let room = 'origins';
  let activeIndex = 0;
  let dragStart = null;
  let lastFocused = null;
  let suppressGalleryClickUntil = 0;
  const viewerStage = $('viewerStage');
  const viewerObject = $('viewerObject');
  const viewer = { pitch: -7, yaw: -20, x: 0, y: 0, scale: 1, mode: 'rotate', hd: false, pointer: null };
  const ps1Cover = path => path.replace('assets/covers/','assets/ps1/');
  const clamp = (x,min,max) => Math.max(min, Math.min(max,x));
  function renderViewer(){
    viewerObject.style.transform=`translate3d(${viewer.x}px,${viewer.y}px,0) rotateX(${viewer.pitch}deg) rotateY(${viewer.yaw}deg) scale(${viewer.scale})`;
    $('viewerZoomCaption').textContent=`${Math.round(viewer.scale*100)}%`;
    $('viewerShadow').style.transform=`translateX(${viewer.x*.17}px) scale(${(1+(viewer.scale-1)*.24).toFixed(3)})`;
  }
  function setViewerMode(mode){
    viewer.mode = mode === 'move' ? 'move' : 'rotate';
    $('viewerRotate').classList.toggle('active',viewer.mode==='rotate');
    $('viewerMove').classList.toggle('active',viewer.mode==='move');
    $('viewerRotate').setAttribute('aria-pressed',String(viewer.mode==='rotate'));
    $('viewerMove').setAttribute('aria-pressed',String(viewer.mode==='move'));
    $('viewerModeLabel').textContent=viewer.mode==='rotate'?'ROTACIÓN ACTIVA':'DESPLAZAMIENTO ACTIVO';
    viewerStage.classList.toggle('is-moving',viewer.mode==='move');
  }
  function resetViewer(){
    viewer.pitch=-7; viewer.yaw=-20; viewer.x=0; viewer.y=0; viewer.scale=1;
    viewer.pointer=null;
    viewerStage.classList.remove('is-dragging');
    setViewerMode('rotate'); renderViewer();
  }
  function zoomViewer(factor){ viewer.scale=clamp(viewer.scale*factor,.65,1.75);renderViewer(); }
  function setViewerHD(hd){
    viewer.hd=!!hd;
    const item=currentRelease();
    $('dialogImage').src=viewer.hd?item.cover:ps1Cover(item.cover);
    $('viewerOriginal').setAttribute('aria-pressed',String(viewer.hd));
    $('viewerOriginal').classList.toggle('active',viewer.hd);
    $('viewerOriginal').textContent=viewer.hd?'PS1 PIXELADO':'HD ORIGINAL';
  }

  const dateDisplay = iso => {
    const [y,m,d] = iso.split('-');
    return `${d}/${m}/${y}`;
  };
  const dateAbbrev = iso => {
    const [y,m,d] = iso.split('-');
    const months = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
    return `${d} ${months[Number(m)-1]} ${y}`;
  };
  const currentList = () => byRoom[room];
  const currentRelease = () => currentList()[activeIndex];

  function constructTimeline() {
    const fragment = document.createDocumentFragment();
    for (const r of releases) {
      const btn = document.createElement('button');
      btn.type='button'; btn.className='timeline-node'; btn.dataset.id=r.id;
      btn.title=`${r.title} — ${dateDisplay(r.date)}`;
      btn.setAttribute('aria-label',`Ir a ${r.title}, ${dateDisplay(r.date)}`);
      const dot = document.createElement('span'); dot.className='timeline-dot'; dot.setAttribute('aria-hidden','true');
      const yr = document.createElement('span'); yr.textContent=r.date.slice(0,4);
      const num = document.createElement('span'); num.className='timeline-num'; num.textContent=r.id;
      btn.append(dot,yr,num);
      btn.addEventListener('click',() => chooseRelease(r.id));
      fragment.appendChild(btn);
    }
    timeline.appendChild(fragment);
  }

  function buildExhibits() {
    exhibits.replaceChildren();
    const fragment=document.createDocumentFragment();
    for (let i=0;i<currentList().length;i++) {
      const release=currentList()[i];
      const button=document.createElement('button');
      button.type='button'; button.className='artpiece'; button.dataset.index=String(i);
      button.setAttribute('aria-label',`Seleccionar ${release.title}, ${dateDisplay(release.date)}`);
      const mat=document.createElement('span');mat.className='art-mat';
      const img=document.createElement('img');img.src=release.cover;img.alt=`Portada original de ${release.title}`;img.draggable=false;
      img.src=ps1Cover(release.cover);
      img.loading=Math.abs(i-activeIndex)<2?'eager':'lazy';
      mat.append(img);
      const plaque=document.createElement('span');plaque.className='plaque';
      const no=document.createElement('span');no.textContent=`№ ${release.id}`;
      const label=document.createElement('strong');label.textContent=release.title;
      plaque.append(no,label);
      button.append(mat,plaque);
      button.addEventListener('click',() => { if(performance.now()<suppressGalleryClickUntil)return; selectIndex(i); showCover(); });
      fragment.appendChild(button);
    }
    exhibits.appendChild(fragment);
  }

  function positionExhibits() {
    const width=stage.clientWidth;
    const spread=width<420?133:width<600?155:width<800?180:Math.min(225,width*.29);
    const children=[...exhibits.children];
    children.forEach((card,i)=>{
      const delta=i-activeIndex;
      const distance=Math.abs(delta);
      const seen=distance<=2;
      const offset=delta*spread;
      const depth=-distance*145;
      const tilt=delta===0?0:(delta<0?34:-34);
      const rise=distance*8;
      const scale=delta===0?1:.93;
      card.style.transform=`translate(-50%,-50%) translate3d(${offset}px, ${rise}px, ${depth}px) rotateY(${tilt}deg) scale(${scale})`;
      card.style.opacity=!seen? '0' : distance===0?'1':distance===1?'0.78':'0.42';
      card.style.zIndex=String(10-distance);
      card.classList.toggle('is-current',delta===0);
      card.classList.toggle('is-hidden',!seen);
      card.setAttribute('aria-hidden',seen?'false':'true');
      card.tabIndex=seen?0:-1;
      card.style.filter=distance===2?'brightness(.7)':'none';
    });
  }

  function updateInfo() {
    const release=currentRelease();
    const roomData=rooms[room];
    $('infoCover').src=ps1Cover(release.cover);
    $('infoCover').alt=`Portada original de ${release.title}`;
    $('infoId').textContent=`Nº ${release.id}`;
    $('infoEra').textContent=`${roomData.label} / ${roomData.years}`;
    $('infoTitle').textContent=release.title;
    $('infoDate').textContent=dateAbbrev(release.date);
    $('infoType').textContent=release.type.toLocaleUpperCase('es-AR');
    $('infoNote').textContent=release.note;
    $('pieceCounter').textContent=`${String(activeIndex+1).padStart(2,'0')} / ${String(currentList().length).padStart(2,'0')}`;
    $('prevBtn').disabled=activeIndex===0;
    $('nextBtn').disabled=activeIndex===currentList().length-1;
    for (const node of timeline.children) {
      const selected=node.dataset.id===release.id;
      node.classList.toggle('selected',selected);
      if(selected)node.setAttribute('aria-current','true');else node.removeAttribute('aria-current');
    }
  }

  function selectIndex(i) {
    if(i<0 || i>=currentList().length) return;
    activeIndex=i;
    positionExhibits();updateInfo();
  }

  function changeRoom(id,index=0) {
    if(!rooms[id])return;
    room=id;
    activeIndex=Math.max(0,Math.min(index,currentList().length-1));
    for (const button of roomButtons) {
      const selected=button.dataset.room===room;
      button.classList.toggle('active',selected);
      if(selected)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');
    }
    $('roomIndex').textContent=`ERA ${rooms[room].order} / 03`;
    $('roomTitle').textContent=rooms[room].name;
    $('roomPeriod').textContent=rooms[room].years;
    buildExhibits();positionExhibits();updateInfo();
  }
  function chooseRelease(id) {
    const release=releases.find(r=>r.id===id);
    if(!release)return;
    const targetIndex=byRoom[release.room].indexOf(release);
    if(release.room!==room)changeRoom(release.room,targetIndex);
    else selectIndex(targetIndex);
  }
  function showCover() {
    const release=currentRelease();
    if(dialog.open)return;
    lastFocused=document.activeElement;
    $('dialogImage').alt=`Portada de ${release.title} en visor 3D`;
    $('dialogTitle').textContent=release.title.toLocaleUpperCase('es-AR');
    $('dialogDate').textContent=dateDisplay(release.date);
    $('viewerBackTitle').textContent=release.title.toLocaleUpperCase('es-AR');
    $('viewerBackDate').textContent=`${release.date.slice(0,4)} / ARCHIVE_3D`;
    resetViewer();
    setViewerHD(false);
    dialog.showModal();
    viewerStage.focus({preventScroll:true});
  }

  $('viewerRotate').addEventListener('click',()=>setViewerMode('rotate'));
  $('viewerMove').addEventListener('click',()=>setViewerMode('move'));
  $('viewerReset').addEventListener('click',resetViewer);
  $('viewerZoomIn').addEventListener('click',()=>zoomViewer(1.15));
  $('viewerZoomOut').addEventListener('click',()=>zoomViewer(1/1.15));
  $('viewerOriginal').addEventListener('click',()=>setViewerHD(!viewer.hd));
  viewerStage.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse' && event.button!==0)return;
    viewer.pointer={id:event.pointerId,x:event.clientX,y:event.clientY,pan:viewer.mode==='move'||event.shiftKey};
    // La captura puede fallar en eventos sintéticos o tras una cancelación del navegador.
    try { viewerStage.setPointerCapture(event.pointerId); } catch(_e) {}
    viewerStage.classList.add('is-dragging');
    event.preventDefault();
  });
  viewerStage.addEventListener('pointermove',event=>{
    const ptr=viewer.pointer;
    if(!ptr||ptr.id!==event.pointerId)return;
    const dx=event.clientX-ptr.x,dy=event.clientY-ptr.y;
    ptr.x=event.clientX;ptr.y=event.clientY;
    if(ptr.pan){
      const boundX=Math.max(45,viewerStage.clientWidth*.28),boundY=Math.max(40,viewerStage.clientHeight*.26);
      viewer.x=clamp(viewer.x+dx,-boundX,boundX);
      viewer.y=clamp(viewer.y+dy,-boundY,boundY);
    }else{
      viewer.yaw=(viewer.yaw+dx*.5)%360;
      viewer.pitch=clamp(viewer.pitch-dy*.45,-85,85);
    }
    renderViewer();
  });
  function endViewerPointer(event){
    if(viewer.pointer?.id===event.pointerId){viewer.pointer=null;viewerStage.classList.remove('is-dragging');}
  }
  viewerStage.addEventListener('pointerup',endViewerPointer);
  viewerStage.addEventListener('pointercancel',endViewerPointer);
  viewerStage.addEventListener('lostpointercapture',()=>{viewer.pointer=null;viewerStage.classList.remove('is-dragging');});
  viewerStage.addEventListener('wheel',event=>{event.preventDefault();zoomViewer(event.deltaY<0?1.08:1/1.08);},{passive:false});
  viewerStage.addEventListener('dblclick',resetViewer);
  dialog.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_','0','r','R'].includes(event.key))return;
    event.preventDefault();
    const delta=event.key==='ArrowLeft'?-12:event.key==='ArrowRight'?12:event.key==='ArrowUp'?-12:12;
    if(event.key==='0'||event.key.toLowerCase()==='r')resetViewer();
    else if(event.key==='+'||event.key==='=')zoomViewer(1.1);
    else if(event.key==='-'||event.key==='_')zoomViewer(1/1.1);
    else if(viewer.mode==='move'||event.shiftKey){
      if(event.key==='ArrowLeft'||event.key==='ArrowRight')viewer.x=clamp(viewer.x+delta,-170,170);
      else viewer.y=clamp(viewer.y+delta,-130,130);
    } else if(event.key==='ArrowLeft'||event.key==='ArrowRight')viewer.yaw=(viewer.yaw+delta)%360;
    else viewer.pitch=clamp(viewer.pitch-delta,-85,85);
    renderViewer();
  });

  roomButtons.forEach(btn=>btn.addEventListener('click',()=>changeRoom(btn.dataset.room)));
  $('prevBtn').addEventListener('click',()=>selectIndex(activeIndex-1));
  $('nextBtn').addEventListener('click',()=>selectIndex(activeIndex+1));
  $('detailBtn').addEventListener('click',showCover);
  $('dialogClose').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',(ev)=>{if(ev.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{viewer.pointer=null;viewerStage.classList.remove('is-dragging');lastFocused?.focus?.();});
  window.addEventListener('keydown',(event)=>{
    if(dialog.open)return;
    const focused=document.activeElement;
    if(focused && ['INPUT','TEXTAREA','SELECT'].includes(focused.tagName))return;
    if(event.key==='ArrowRight'){event.preventDefault();selectIndex(activeIndex+1);}
    if(event.key==='ArrowLeft'){event.preventDefault();selectIndex(activeIndex-1);}
  });
  stage.addEventListener('pointerdown',ev=>{if(ev.pointerType==='mouse'&&ev.button!==0)return;dragStart={x:ev.clientX,y:ev.clientY};});
  stage.addEventListener('pointerup',ev=>{
    if(!dragStart)return;
    const dx=ev.clientX-dragStart.x,dy=ev.clientY-dragStart.y;
    dragStart=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){suppressGalleryClickUntil=performance.now()+350;selectIndex(activeIndex+(dx<0?1:-1));}
  });
  stage.addEventListener('pointercancel',()=>dragStart=null);
  window.addEventListener('resize',positionExhibits,{passive:true});
  constructTimeline();changeRoom('origins');
})();
