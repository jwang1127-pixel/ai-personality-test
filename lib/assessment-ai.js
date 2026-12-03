'use strict';
async function generateAIAdvice({requested,requestId,scores,namespace,enabled,key,rpc,fetcher,timeoutSignal=()=>AbortSignal.timeout(20000)}){
 const local={mode:'local',text:'',requestId:null};
 if(!requested||!enabled||!key)return local;
 const model='claude-haiku-4-5-20251001',names=['visionForce','judgmentForce','creativityForce'],type=scores.thinkingType;
 if(!names.every(k=>Number.isInteger(scores[k])&&scores[k]>=0&&scores[k]<=100)||!['executorType','creatorType','judgeType','composite'].includes(type))return local;
 let reserved=false;
 const finalize=async(outcome,usage=null,id=null)=>rpc('finalize_assessment_ai',{p_namespace:namespace,p_request_id:requestId,p_outcome:outcome,p_input_tokens:usage?.input_tokens??null,p_output_tokens:usage?.output_tokens??null,p_provider_message_id:id});
 try{
  if(await rpc('reserve_assessment_ai',{p_namespace:namespace,p_request_id:requestId})!=='allowed')return local;
  reserved=true;
  const input=Object.fromEntries(names.map(k=>[k,scores[k]]));input.thinkingType=type;
  const result=await fetcher('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'},body:JSON.stringify({model,max_tokens:800,system:'你是成人自我发展辅助工具。根据三项探索性自评分数，提供具体、可自主选择的目标设定和人生规划练习。不得推断真实能力、心理健康、职业适合度或其他敏感属性，不得声称科学验证，不作录取或成功承诺。不改分数，不复述个人信息。输出中文纯文本，三段：未来30天可选目标；两个可选行动路径及选择依据；每周反馈与调整方法。每段约80至120字，尊重用户自主判断，不使用Markdown。',messages:[{role:'user',content:JSON.stringify(input)}]}),signal:timeoutSignal()});
  if(!result.ok)throw Error('provider rejected');
  const data=await result.json(),usage=data.usage;
  const content=Array.isArray(data.content)?data.content.filter(x=>x.type==='text').map(x=>x.text).join('\n').trim():'';
  if(data.model!==model||data.stop_reason!=='end_turn'||typeof data.id!=='string'||!data.id.startsWith('msg_')||data.id.length>200||!Number.isInteger(usage?.input_tokens)||usage.input_tokens<0||usage.input_tokens>100000||!Number.isInteger(usage?.output_tokens)||usage.output_tokens<1||usage.output_tokens>800||content.length<80||content.length>2500)throw Error('invalid provider result');
  if(!await finalize('generated',usage,data.id))throw Error('unconfirmed provider record');
  return {mode:'ai',text:content,requestId};
 }catch{
  if(reserved){try{await finalize('fallback')}catch{}}
  return local;
 }
}
module.exports={generateAIAdvice};
