'use strict';
const crypto=require('node:crypto');
const {SCOPE,credentials,select,sign,cookie,redirect,json,callbackURL}=require('./_lib');
module.exports=(req,res)=>{
  try {
    if(req.method!=='GET')return json(res,405,{error:'Método no permitido'});
    const url=new URL(req.url,'https://fragment07.invalid');
    if(url.searchParams.get('provider')!=='spotify')return json(res,400,{error:'Solo está habilitada la exportación a Spotify.'});
    const ids=(url.searchParams.get('ids') || '').split(',');
    select(ids);
    const creds=credentials();
    if(!creds)return json(res,503,{error:'Falta configurar OAuth de Spotify en Vercel.'});
    const fragment=url.searchParams.get('fragment') || '';
    if(fragment && !/^[abcd]{7}$/.test(fragment))return json(res,400,{error:'Fragmento no válido.'});
    const nonce=crypto.randomBytes(16).toString('hex');
    const state=sign({ids,fragment,nonce,ts:Date.now()});
    const spotify=new URL('https://accounts.spotify.com/authorize');
    for(const [k,v] of Object.entries({client_id:creds.client,response_type:'code',redirect_uri:callbackURL(),scope:SCOPE,state}))spotify.searchParams.set(k,v);
    return redirect(res,spotify.href,{'Set-Cookie':cookie(nonce)});
  }catch(error){return json(res,400,{error:error.message || 'No pudo iniciarse la autorización.'});}
};
