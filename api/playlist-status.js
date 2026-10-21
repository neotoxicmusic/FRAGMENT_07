'use strict';
const {credentials,json}=require('./_lib');
module.exports=(req,res)=>{
  if(req.method!=='GET')return json(res,405,{error:'Método no permitido'});
  return json(res,200,{spotify:!!credentials()});
};
