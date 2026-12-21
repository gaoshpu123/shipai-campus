
window.addEventListener('error',e=>{
 const hint=document.getElementById('loadmsg');
 if(hint)hint.textContent='载入失败，请用支持 WebGL 2 的新版 Edge 或 Chrome 打开。'+(e.message||'');
});

// Ask for landscape only in a phone tap handler. Unsupported browsers keep ordinary rotation.
(() => {
  const touch=matchMedia('(pointer:coarse)');
  const portrait=matchMedia('(orientation:portrait)');
  const byId=id=>document.getElementById(id);
  const start=byId('wideStart'), menu=byId('wideMenu'), hint=byId('turnHint');
  const screenMode=window.screen?.orientation;
  const root=document.documentElement;
  const canFull=!!(document.fullscreenEnabled && root.requestFullscreen);
  const canLock=typeof screenMode?.lock==='function';
  let preferWide=true, requesting=false, locked=false, requestedFull=false;
  const isPhone=()=>touch.matches && Math.min(innerWidth,innerHeight)<=650;
  const full=()=>document.fullscreenElement===root;
  function update(){
    start.hidden=!canFull || !isPhone();
    start.textContent=full()?'退出全屏':'全屏';
    menu.textContent=full()?'退出全屏':canFull?'横屏全屏':'横屏提示';
    hint.setAttribute('aria-pressed',String(preferWide));
    byId('turnText').textContent=!preferWide?'已保留竖屏，点此恢复横屏优先':
      canLock?'进入时优先横屏，点此保留竖屏':'把手机横过来，校园视野更宽';
  }
  function unlock(){
    if(locked){
      try{ screenMode.unlock(); }catch{}
      locked=false;
    }
  }
  function advise(){
    if(portrait.matches && typeof toast==='function'){
      toast('请开启系统自动旋转，将手机横过来');
    }else if(!canFull && typeof toast==='function'){
      toast('已横屏，浏览器会跟随手机方向');
    }
  }
  async function landscape(explicit){
    if(requesting || !touch.matches)return;
    requesting=true;
    try{
      if(canFull && !document.fullscreenElement){
        await root.requestFullscreen({navigationUI:'hide'});
        requestedFull=full();
      }
      if(canLock && !locked){
        await screenMode.lock('landscape');
        locked=true;
        if(!preferWide || (requestedFull && !full()))unlock();
      }else if(!canLock && (explicit || portrait.matches))advise();
    }catch{
      if(portrait.matches || explicit)advise();
    }finally{
      requesting=false;
      update();
    }
  }
  function toggle(){
    if(full()){
      preferWide=false;
      unlock();
      document.exitFullscreen().catch(()=>{});
    }else{
      preferWide=true;
      landscape(true);
    }
    update();
  }
  hint.addEventListener('click',()=>{
    preferWide=!preferWide;
    if(!preferWide)unlock();
    update();
  });
  for(const button of [start,menu])button.addEventListener('click',toggle);
  byId('start').addEventListener('click',event=>{
    if(!isPhone() || !preferWide || !event.isTrusted)return;
    if(!event.target.closest('#begin,#tryCar,#tourStart'))return;
    if(canLock || !portrait.matches)landscape(false);
    else setTimeout(advise,600);
  },true);
  document.addEventListener('fullscreenchange',()=>{
    if(requestedFull && !full()){
      requestedFull=false;
      preferWide=false;
      unlock();
    }
    update();
  });
  portrait.addEventListener?.('change',()=>{
    if(touch.matches && typeof releaseMotion==='function' && !byId('play').hidden)releaseMotion();
    update();
  });
  touch.addEventListener?.('change',update);
  window.addEventListener('pagehide',unlock);
  update();
})();
