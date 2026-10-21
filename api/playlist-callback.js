'use strict';
const crypto=require('node:crypto');
const {credentials,select,verify,cookieValue,cookie,redirect,callbackURL,finishURL,remote}=require('./_lib');
async function createPlaylist(token,uris) {
  const headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'};
  const playlist=await remote('https://api.spotify.com/v1/me/playlists',{
    method:'POST',headers,
    body:JSON.stringify({name:'FRAGMENT_07 — Neo Toxic',description:'Cinco canciones elegidas por vos en FRAGMENT_07 · Neo Toxic',public:false})
  });
  if(!/^[A-Za-z0-9]+$/.test(playlist.id || ''))throw new Error('Spotify no devolvió un ID de playlist válido.');
  const link=playlist.external_urls?.spotify || 'https://open.spotify.com/playlist/'+playlist.id;
  try {
    await remote('https://api.spotify.com/v1/playlists/'+encodeURIComponent(playlist.id)+'/items',{
      method:'POST',headers,body:JSON.stringify({uris})
    });
    return {status:'ok',url:link};
  }catch(_){return {status:'partial',url:link};}
}
module.exports=async(req,res)=>{
  let state=null;
  try {
    if(req.method!=='GET')return res.status(405).end('Método no permitido');
    const url=new URL(req.url,'https://fragment07.invalid');
    state=verify(url.searchParams.get('state'));
    const session=cookieValue(req);
    const valid=session && Buffer.byteLength(session)===Buffer.byteLength(state.nonce) && crypto.timingSafeEqual(Buffer.from(session),Buffer.from(state.nonce));
    if(!valid)throw new Error('La sesión OAuth no coincide.');
    const headers={'Set-Cookie':cookie('',true)};
    if(url.searchParams.has('error'))return redirect(res,finishURL({status:'error',error:'denied',fragment:state.fragment}),headers);
    const code=url.searchParams.get('code');
    if(!code || code.length>4096)throw new Error('No llegó un código válido desde Spotify.');
    const creds=credentials();if(!creds)throw new Error('Spotify OAuth no configurado.');
    const params=new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:callbackURL()});
    const token=await remote('https://accounts.spotify.com/api/token',{
      method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Authorization':'Basic '+Buffer.from(creds.client+':'+creds.secret).toString('base64')},body:params
    });
    if(!token.access_token)throw new Error('Spotify no devolvió un token temporal.');
    const uris=select(state.ids);
    const result=await createPlaylist(token.access_token,uris);
    return redirect(res,finishURL({status:result.status,playlistURL:result.url,fragment:state.fragment}),headers);
  } catch (_) {
    try {return redirect(res,finishURL({status:'error',error:'failed',fragment:state?.fragment || ''}),{'Set-Cookie':cookie('',true)});}
    catch (_){return res.status(500).end('Error de configuración del servidor.');}
  }
};
