
const atlas=/*SHIPAI:atlas*/null;
const publicChunks=/*SHIPAI:publicChunks*/null;
let doneBytes=0;
const fetchChunks=Promise.all(publicChunks.map(async ([url,expected])=>{
 for(let attempt=0;attempt<3;attempt++){
  try{
   const response=await fetch(url,{cache:attempt?'reload':'default'});
   if(!response.ok)throw Error('HTTP '+response.status);
   const chunk=await response.blob();
   if(chunk.size!==expected)throw Error('模型文件不完整');
   doneBytes+=chunk.size;
   const hint=document.getElementById('loadmsg');
   if(hint)hint.textContent=doneBytes>=24760044?'正在布置校园…':'正在下载校园模型　'+Math.round(100*doneBytes/24760044)+'%';
   return chunk;
  }catch(e){
   if(attempt===2)throw Error('网络中断，请刷新重试');
   await new Promise(resolve=>setTimeout(resolve,550*(attempt+1)));
  }
 }
}));
fetchChunks.catch(()=>{});

