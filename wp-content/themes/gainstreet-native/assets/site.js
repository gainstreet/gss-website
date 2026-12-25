(() => {
  'use strict';
  // Preserve the native Navigation block and provide a small progressive fallback when
  // a host delays its Interactivity module. The editor still owns links and menu content.
  document.querySelectorAll('.gss-nav').forEach(nav=>{
    const open=nav.querySelector('.wp-block-navigation__responsive-container-open');
    const close=nav.querySelector('.wp-block-navigation__responsive-container-close');
    const panel=nav.querySelector('.wp-block-navigation__responsive-container');
    if(!open||!close||!panel)return;
    let fallback=false;
    function shut(){if(!fallback)return;fallback=false;panel.classList.remove('is-menu-open','has-modal-open');document.documentElement.classList.remove('has-modal-open');document.body.classList.remove('has-modal-open');open.setAttribute('aria-expanded','false');panel.removeAttribute('aria-modal');panel.removeAttribute('role');open.focus();}
    open.addEventListener('click',()=>requestAnimationFrame(()=>{
      if(panel.classList.contains('is-menu-open'))return;
      fallback=true;panel.classList.add('is-menu-open','has-modal-open');document.documentElement.classList.add('has-modal-open');open.setAttribute('aria-expanded','true');panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Menu');close.focus();
    }));
    close.addEventListener('click',shut);
    panel.addEventListener('keydown',event=>{
      if(!fallback)return;if(event.key==='Escape'){event.preventDefault();shut();return;}
      if(event.key!=='Tab')return;
      const items=[...panel.querySelectorAll('a[href],button:not([disabled])')].filter(x=>x.getClientRects().length);
      const first=items[0],last=items[items.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    });
  });
  const video=document.getElementById('gss-hero-video');
  const button=document.querySelector('.hero-video-toggle');
  if(!video || !button) return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection=navigator.connection;
  let userPaused=false, failed=false;
  const allowed=()=>!motion.matches && !connection?.saveData;
  const label=()=>{button.textContent=video.paused?'Play background video':'Pause background video';};
  function play(){if(!allowed()||userPaused||failed||document.hidden)return;video.muted=true;const attempt=video.play();if(attempt?.catch)attempt.catch(label);}
  function preference(){
    if(!allowed()) {video.pause();video.classList.remove('is-visible');button.hidden=true;if(video.hasAttribute('src')){video.removeAttribute('src');video.load();}return;}
    if(failed)return;
    if(!video.hasAttribute('src')){video.src=video.dataset.src;video.load();}
    button.hidden=false;play();
  }
  video.addEventListener('playing',()=>{if(allowed())video.classList.add('is-visible');label();});
  video.addEventListener('pause',label);
  video.addEventListener('error',()=>{failed=true;video.classList.remove('is-visible');button.hidden=true;});
  button.addEventListener('click',()=>{if(video.paused){userPaused=false;play();}else{userPaused=true;video.pause();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();else play();});
  if(motion.addEventListener)motion.addEventListener('change',preference);else motion.addListener(preference);
  connection?.addEventListener?.('change',preference);
  preference();
})();
