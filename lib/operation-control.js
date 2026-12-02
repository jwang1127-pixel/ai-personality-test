const {createHmac}=require('node:crypto');
const {isIP}=require('node:net');
const namespace=()=>process.env.VERCEL_ENV==='production'?'production':'preview';
function hash(value,kind){
 const secret=process.env.OPERATION_HASH_SECRET;
 if(!secret||secret.length<32)throw Error('control unavailable');
 return createHmac('sha256',secret).update(kind+'\0'+value).digest('hex');
}
function ipHash(req){
 // Vercel supplies x-vercel-forwarded-for; do not trust arbitrary client X-Forwarded-For.
 const ip=req.headers['x-vercel-forwarded-for'];
 if(typeof ip!=='string'||!isIP(ip.trim()))throw Error('trusted IP unavailable');
 return hash(ip.trim().toLowerCase(),'ip');
}
async function rpc(name,args){
 const key=process.env.SUPABASE_CONTROL_SERVICE_ROLE_KEY;
 if(!key)throw Error('control unavailable');
 const response=await fetch('https://kqjvyzousekhjdaihmnl.supabase.co/rest/v1/rpc/'+name,{
 method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(7000)});
 if(!response.ok)throw Error('control unavailable');
 return response.json();
}
async function reserve(req,operation,requestId,email,type){
 return rpc('reserve_assessment_operation',{p_namespace:namespace(),p_operation:operation,p_request_id:requestId,p_ip_hash:ipHash(req),p_email_hash:email?hash(email,'email'):null,p_test_type:type});
}
module.exports={reserve,rpc,hash,namespace};
