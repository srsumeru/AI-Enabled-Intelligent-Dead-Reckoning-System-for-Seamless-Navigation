/* Decorative effects are bounded and respect reduced-motion preferences. */
(function(){
 'use strict';
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const timers=new WeakMap();
 document.addEventListener('click',event=>{
  const button=event.target.closest('button,.link-button,.maps-link');
  if(!button||button.disabled)return;
  button.classList.add('is-pressed');
  clearTimeout(timers.get(button));
  timers.set(button,setTimeout(()=>button.classList.remove('is-pressed'),450));
  if(reduced.matches||typeof button.animate!=='function')return;
  const rect=button.getBoundingClientRect(),ripple=document.createElement('span');
  ripple.className='click-ripple';ripple.setAttribute('aria-hidden','true');
  ripple.style.left=(event.detail?event.clientX-rect.left:rect.width/2)+'px';
  ripple.style.top=(event.detail?event.clientY-rect.top:rect.height/2)+'px';
  button.appendChild(ripple);
  ripple.animate([{transform:'translate(-50%,-50%) scale(0)',opacity:.5},{transform:'translate(-50%,-50%) scale(18)',opacity:0}],{duration:550,easing:'ease-out'}).finished.then(()=>ripple.remove(),()=>ripple.remove());
 });
 if(!reduced.matches){
  const layer=document.createElement('div');layer.className='ambient-layer';layer.setAttribute('aria-hidden','true');
  for(let i=0;i<4;i++){
   const dot=document.createElement('span');dot.className='ambient-spark';
   dot.style.left=(20+Math.random()*75)+'%';dot.style.top=(10+Math.random()*75)+'%';
   dot.style.animationDelay=(-Math.random()*20)+'s';dot.style.animationDuration=(22+Math.random()*16)+'s';layer.appendChild(dot);
  }
  document.body.appendChild(layer);
 }
})();
