/* Motor compartido con la demo Node.js, adaptado para navegador. */
/**
 * FRAGMENT_07 · motor determinista de recomendaciones (v0.1)
 * Sin dependencias externas. Node 18+.
 *
 * Uso:
 *   node motor.js
 *   node motor.js respuestas.json
 *   node motor.js respuestas.json > resultado.json
 */
'use strict';
const model = window.FRAGMENT07_DATA;

const DEFAULT_ANSWERS = { q1:'c', q2:'c', q3:'c', q4:'d', q5:'c', q6:'a', q7:'d' };

function checkAnswers(answers) {
  if (!answers || typeof answers!=='object' || Array.isArray(answers)) {
    throw new Error('Se necesitan siete respuestas en un objeto JSON.');
  }
  const qIDs = model.questions.map(q=>q.id);
  if (Object.keys(answers).length!==qIDs.length || Object.keys(answers).some(k=>!qIDs.includes(k))) {
    throw new Error('Se requieren exactamente las preguntas q1 a q7, sin campos adicionales.');
  }
  for (const q of model.questions) {
    if (!q.options.some(o=>o.id===answers[q.id])) {
      throw new Error(`Respuesta inválida en ${q.id}. Opciones: a, b, c, d.`);
    }
  }
}

function buildTarget(answers) {
  const sums={emotions:{},sound:{}}, exposures={emotions:{},sound:{}};
  for (const q of model.questions) {
    const opt=q.options.find(o=>o.id===answers[q.id]);
    for (const group of ['emotions','sound']) {
      const w=q.domain_weights[group];
      for (const [dim, val] of Object.entries(opt.targets[group])) {
        sums[group][dim]=(sums[group][dim]||0)+w*val;
        exposures[group][dim]=(exposures[group][dim]||0)+w;
      }
    }
  }
  const target={emotions:{},sound:{}};
  for (const group of ['emotions','sound']) {
    for (const [dim,sum] of Object.entries(sums[group])) target[group][dim]=sum/exposures[group][dim];
  }
  return {target,exposures};
}

function similarity(trackVals,targetVals,weights) {
  let numerator=0,denominator=0;
  for (const [dim,value] of Object.entries(targetVals)) {
    const weight=weights[dim];
    if (typeof trackVals?.[dim]!=='number' || !weight) continue;
    numerator+=weight*(100-Math.abs(trackVals[dim]-value));
    denominator+=weight;
  }
  return denominator>0 ? numerator/denominator : 50;
}

function score(t,profile) {
  const emotional=similarity(t.emotions,profile.target.emotions,profile.exposures.emotions);
  const sonic=similarity(t.sound,profile.target.sound,profile.exposures.sound);
  return {emotional,sonic,total:0.6*emotional+0.4*sonic};
}

function soundSimilarity(a,b) {
  const dims=model.dimensions.sound;
  return dims.reduce((s,key)=>s+(100-Math.abs(a.sound[key]-b.sound[key])),0)/(100*dims.length);
}

function getFive(answers) {
  checkAnswers(answers);
  const profile=buildTarget(answers);
  const excludedIds=new Set(model.config.excluded_from_recommendations);
  const candidates=model.tracks.filter(t=>t.status==='scored' && t.emotions && t.sound && !excludedIds.has(t.id));
  if (new Set(candidates.map(t=>t.composition_id)).size<5) throw new Error('No hay cinco composiciones elegibles.');
  const ranked=candidates.map(t=>({track:t,score:score(t,profile)})).sort((a,b)=>b.score.total-a.score.total || a.track.id.localeCompare(b.track.id));
  const picked=[];
  while(picked.length<model.config.playlist_length) {
    let best=null;
    for(const item of ranked) {
      const t=item.track;
      if(picked.some(p=>p.track.composition_id===t.composition_id)) continue;
      const maxSimilar=picked.length?Math.max(...picked.map(p=>soundSimilarity(p.track,t))):0;
      const diversityPenalty=6*Math.max(0,(maxSimilar-0.72)/0.28);
      const releasePenalty=picked.filter(p=>p.track.release===t.release).length*1.2;
      const effective=item.score.total-diversityPenalty-releasePenalty;
      if(!best || effective>best.effective+1e-9 || Math.abs(effective-best.effective)<1e-9 && t.id<best.track.id) {
        best={...item,effective,diversityPenalty,releasePenalty};
      }
    }
    if(!best) throw new Error('No se pudieron encontrar cinco composiciones distintas.');
    picked.push(best);
  }
  return {profile,chosen:orderPlaylist(picked)};
}

function permutations(items) {
  if(items.length<=1)return [items];
  const result=[];
  for(let i=0;i<items.length;i++)for(const rest of permutations([...items.slice(0,i),...items.slice(i+1)]))result.push([items[i],...rest]);
  return result;
}

function orderPlaylist(picked) {
  const energies=picked.map(p=>p.track.sound.energia);
  const lo=Math.min(...energies),hi=Math.max(...energies),delta=hi-lo;
  const arc=[lo,lo+0.5*delta,hi,lo+0.65*delta,lo+0.25*delta];
  const preferred=model.config.preferred_sequences;
  let best=null,bestValue=Infinity;
  for(const order of permutations(picked)) {
    let cost=0;
    for(let i=0;i<order.length;i++) {
      cost+=Math.abs(order[i].track.sound.energia-arc[i]);
      if(i>0)cost+=0.10*Math.abs(order[i].track.sound.energia-order[i-1].track.sound.energia);
    }
    for(const [first,second] of preferred) {
      const i=order.findIndex(p=>p.track.id===first),j=order.findIndex(p=>p.track.id===second);
      if(i>=0 && j>=0 && j===i+1)cost-=16;
    }
    const lexical=order.map(p=>p.track.id).join('|');
    if(cost<bestValue-1e-9 || Math.abs(cost-bestValue)<1e-9 && lexical<best.map(p=>p.track.id).join('|')) {
      bestValue=cost;best=order;
    }
  }
  return best;
}

function compactProfile(group) {
  return Object.fromEntries(Object.entries(group).map(([k,v])=>[k,Math.round(v)]));
}

function describe(track, target) {
  const match=[];
  for(const [dim, desired] of Object.entries(target.emotions)) {
    if(desired>=65 && track.emotions[dim]>=60 && Math.abs(desired-track.emotions[dim])<=35)match.push(dim.replaceAll('_',' '));
  }
  for(const [dim, desired] of Object.entries(target.sound)) {
    if(desired>=65 && track.sound[dim]>=60 && Math.abs(desired-track.sound[dim])<=35)match.push(dim.replaceAll('_',' '));
  }
  // Describir compatibilidad del sonido y la intención musical, no diagnosticar al oyente.
  return match.length ? `Conecta con las preferencias que expresaste por ${match.slice(0,2).join(' y ')}.` :
    'Aporta un contraste musical compatible con el conjunto de respuestas.';
}

function recommend(answers) {
  const {profile,chosen}=getFive(answers);
  return {
    project:model.metadata.project,
    headline:model.metadata.headline,
    subtitle:model.metadata.subtitle,
    version:model.metadata.version,
    answers,
    target_profile:{emotions:compactProfile(profile.target.emotions),sound:compactProfile(profile.target.sound)},
    playlist:chosen.map((c,index)=>({
      position:index+1,
      track_id:c.track.id,
      title:c.track.title,
      release:c.track.release,
      variant:c.track.variant,
      composition_id:c.track.composition_id,
      compatibility:Math.round(c.score.total),
      reason:describe(c.track,profile.target),
      tags:c.track.tags.slice(0,3)
    })),
    closing:model.metadata.closing,
    explanation:'Las puntuaciones miden coincidencia entre elecciones y perfiles musicales; no son diagnósticos ni juicios sobre la persona.',
    note:'Catálogo y pesos son una primera versión editable; perfiles sonoros estimativos, pendientes de calibración con el artista.'
  };
}

window.FRAGMENT07_ENGINE = { recommend, checkAnswers, buildTarget };
