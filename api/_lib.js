/* FRAGMENT_07 v0.7 — Spotify-only OAuth (Vercel Functions). */
'use strict';
const crypto = require('node:crypto');
const tracks = require('../enlaces_musicales_v0_7.json').tracks;
const COOKIE='f07_oauth';
const SCOPE='playlist-modify-private';
function origin() {
  const raw=process.env.FRAGMENT07_BASE_URL;
  if (!raw) throw new Error('Falta FRAGMENT07_BASE_URL en Vercel.');
  const url=new URL(raw);
  if(url.pathname!=='/' || url.search || url.hash || (url.protocol!=='https:' && !(url.protocol==='http:' && url.hostname==='127.0.0.1')))
    throw new Error('FRAGMENT07_BASE_URL debe ser un origen HTTPS válido (o 127.0.0.1 para desarrollo).');
  return url.origin;
}
function credentials() {
  const client=process.env.SPOTIFY_CLIENT_ID;
  const secret=process.env.SPOTIFY_CLIENT_SECRET;
  return client && secret && process.env.FRAGMENT07_STATE_SECRET && process.env.FRAGMENT07_BASE_URL ? {client,secret} : null;
}
function select(ids) {
  if (!Array.isArray(ids) || ids.length!==5 || new Set(ids).size!==5)
    throw new Error('La playlist debe tener exactamente cinco canciones diferentes.');
  return ids.map(id=>{
    if (typeof id!=='string' || !/^[a-z0-9_]+$/.test(id) || !Object.hasOwn(tracks,id)) throw new Error('Pista desconocida.');
    const url=new URL(tracks[id].spotify || '');
    const match=url.hostname==='open.spotify.com' && url.protocol==='https:' && url.pathname.match(/^\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]{22})\/?$/);
    if (!match) throw new Error('Falta identificador Spotify de canción '+id);
    return 'spotify:track:'+match[1];
  });
}
function key() {
  const str=process.env.FRAGMENT07_STATE_SECRET;
  if(!str || str.length<32)throw new Error('FRAGMENT07_STATE_SECRET debe contener por lo menos 32 caracteres aleatorios.');
  return str;
}
function sign(payload) {
  const body=Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature=crypto.createHmac('sha256',key()).update(body).digest('base64url');
  return body+'.'+signature;
}
function verify(raw) {
  if(typeof raw!=='string' || raw.length>1500)throw new Error('Estado OAuth inválido.');
  const parts=raw.split('.');if(parts.length!==2)throw new Error('Estado OAuth inválido.');
  const expected=crypto.createHmac('sha256',key()).update(parts[0]).digest();
  const got=Buffer.from(parts[1],'base64url');
  if(got.length!==expected.length || !crypto.timingSafeEqual(got,expected))throw new Error('Firma OAuth inválida.');
  const state=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'));
  if(!Number.isFinite(state.ts) || state.ts>Date.now()+120000 || Date.now()-state.ts>600000)throw new Error('Autorización vencida.');
  if(typeof state.nonce!=='string' || !/^[a-f0-9]{32}$/.test(state.nonce))throw new Error('Nonce inválido.');
  select(state.ids);
  return state;
}
function cookieValue(req) {
  const all=(req.headers.cookie || '').split(';').map(v=>v.trim());
  const pair=all.find(s=>s.startsWith(COOKIE+'='));
  return pair ? pair.slice(COOKIE.length+1) : null;
}
function cookie(nonce,clear=false) {
  const secure=origin().startsWith('https:') ? '; Secure' : '';
  return `${COOKIE}=${clear?'':nonce}; Path=/api; HttpOnly; SameSite=Lax${secure}; Max-Age=${clear?'0':'600'}`;
}
function redirect(res,destination,headers={}) {
  res.writeHead(302,{'Location':destination,'Cache-Control':'no-store',...headers});res.end();
}
function json(res,status,data) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(data));
}
function callbackURL(){return origin()+'/api/playlist-callback';}
function finishURL({status='error',playlistURL='',error='',fragment=''}) {
  const link=new URL(origin());
  link.searchParams.set('f07_playlist',status);
  link.searchParams.set('f07_provider','spotify');
  if(playlistURL)link.searchParams.set('f07_url',playlistURL);
  if(error)link.searchParams.set('f07_error',error);
  if(/^[abcd]{7}$/.test(fragment))link.hash='fragment='+fragment;
  return link.href;
}
async function remote(url,options) {
  const response=await fetch(url,{...options,signal:AbortSignal.timeout(14000)});
  const text=await response.text();let body={};
  try{body=JSON.parse(text);}catch(_){/* no response body */}
  if(!response.ok) {const err=new Error('Spotify respondió con el código '+response.status);err.status=response.status;throw err;}
  return body;
}
module.exports={SCOPE,COOKIE,origin,credentials,select,sign,verify,cookieValue,cookie,redirect,json,callbackURL,finishURL,remote};
